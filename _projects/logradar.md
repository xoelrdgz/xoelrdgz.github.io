---
layout: project
title: "LogRadar"
description: "Go HTTP access-log threat detector with Aho-Corasick signatures, sharded behavioral windows, Bubble Tea TUI, and Prometheus."
excerpt: "A hexagonal-architecture HTTP access-log threat detector in Go combining Aho-Corasick/regex signatures, 16-shard behavioral tracking, Bloom-filtered local threat intel, bounded backpressure, a decoupled Bubble Tea TUI, and Prometheus/OpenMetrics observability."
technologies: "Go, Bubble Tea, Lipgloss, Prometheus, Cobra, Viper, zerolog, Docker"
status: "Completed"
featured: true
homepage_rank: 4
tags:
  - Security
  - Go
  - Defensive
  - TUI
github_url: "https://github.com/xoelrdgz/logradar"
date: 2025-12-31
---

## Overview

**LogRadar** is a tool to detect threats in HTTP access logs. It is written in Go, and it uses version `go 1.26.3` and is licensed under `GPL-3.0-only`. It can read logs from live tailed files, `stdin`, finite batch replays, and even synthetic demo traffic. It can output alerts in the form of a Bubble Tea TUI, redacted JSON Lines, and Prometheus metrics.

Using `grep` or other one-off regex scripts to hunt through HTTP logs is error-prone - such approaches miss URL-encoded or Unicode encoded payloads, cannot keep track of behavior over time for an IP address to detect brute force or burst attacks, may not keep up with reading logs if the terminal is slow, and may include sensitive query parameters or tokens in the alert output. LogRadar can avoid these problems by using bounded channels, `sync.Pool` backed entries, multi-pass normalization, an Aho-Corasick prefilter, sharded behavioral windows, local Bloom filtered threat intel, startup config validation, and deterministic batch exit codes (`0` for clean, `1` for some runtime error, `2` for threats detected, via the `threatsDetectedError` exit error).

![LogRadar live Bubble Tea TUI alerts feed in demo mode showing throughput sparkline, CRITICAL/WARNING detections, and status bar at 61.6K/s](/assets/logradar/ss1.png)

## Architecture & Concurrency Pipeline

LogRadar follows a ports-and-adapters (hexagonal) layout that isolates domain types and orchestration from input sources, detectors, alert sinks, and the terminal UI:

| Package | Responsibility |
| --- | --- |
| `cmd/logradar` | Cobra CLI (`analyze`, `version`), Viper YAML + `LOGRADAR_*` env binding, signal/shutdown coordination, batch exit code `2` handling |
| `internal/domain` | `LogEntry` (`sync.Pool` via `AcquireLogEntry`/`ReleaseLogEntry`, field caps), `Alert` (`schema_version: "1.0"`), `DetectionResult`, atomic `AnalysisMetrics` |
| `internal/ports` | `LogReader`, `LogParser`, `ThreatDetector`, `ThreatIntelligence`, `BehavioralTracker`, `Alerter`, `AlertSubscriber`, `MetricsCollector`, `ProcessingObserver`, `DetailedProcessingObserver` |
| `internal/app` | `Analyzer`, `WorkerPool` (backpressure, overflow, quarantine/DLQ), `Allowlist`, `DefaultAlertScorer`, `RuntimeConfig.Validate()` |
| `internal/adapters/input` | `CombinedLogParser`, `JSONParser`, `AutoDetectParser`, `FileTailer` (`nxadm/tail` + atomic JSON checkpointing), `StreamReader`, `DemoGenerator` |
| `internal/adapters/detection` | `SignatureDetector`, YAML `LoadSignatureRulesFile`, 16-shard `BehavioralDetector`, Bloom-backed `ThreatIntelligence` / `ThreatIntelDetector` |
| `internal/adapters/output` | `JSONAlerter` (redaction, byte cap, periodic flush), `DeduplicatingAlerter`, `MemoryAlerter`, `PrometheusMetrics`, `HealthChecker` |
| `internal/tui` & `views` | Decoupled Bubble Tea `App`, max-heap `Model`, `alertfeed.go`, `topips.go`, `inspector.go`, `sparkline.go`, `statusbar.go` |
| `pkg/*` | Standalone `ahocorasick.Matcher`, `bloomfilter.BloomFilter`, generic sticky `lru.Cache[K, V]`, and `sanitize` (ANSI/CSI stripping + secret redaction) |

### Pipeline Flow & Backpressure

1. For live files, `FileTailer` will follow them as they grow, provided `ReOpen` is true. And if atomic checkpointing is enabled (via `CreateTemp`, `Sync`, and `Rename`), then `FileTailer` will checkpoint on the log file's `log_path`, `offset`, `size`, `device`, and `inode`. That way, even if the file is rotated or truncated, we can resume. For the `--stdin` and `--batch` cases, `StreamReader` will read from stdin, and when it sees that `ExpectedEOF() == true`, it won't consider that an unexpected-stop error.

2. The `Analyzer` is responsible for feeding entries to `WorkerPool.inputChan` and listening for alerts on `outputChan`. Both channels are bounded in size (to `workers.buffer_size`, which defaults to 50,000 and is validated to be at most 1,000,000). By default (CLI or default YAML config), 16 workers are started up, but you can change that (e.g. in `config.production.yaml`, it's set to 32).

3. When a worker calls `Submit` or `sendAlert`, there is a fast path that doesn't block, but if it doesn't succeed quickly (within `workers.submit_timeout_ms`, default 100 ms), then it will write to `OverflowWriter` (which has a buffer of 64 KB and is written to and `fsync`ed every 100 times). Alternatively, the `timeout` or `overflow` counters will be incremented, via `DetailedProcessingObserver`.

4. Each worker will `recover()` any exceptions that occur, write the failing log entry to `QuarantineWriter` (if configured to do so, it will `Flush` and `Sync` immediately), push a copy of the entry onto `dlqChan`, and respawn itself. No need for the whole pool to be stopped.

5. When a `SIGINT`, `SIGTERM`, or TUI exit is received, `Analyzer.Stop()` will cancel the context, stop the reader, and close `stopChan` and `inputChan`. It then waits for the workers to finish (up to `app.shutdown_timeout_seconds`) and flushes and closes alerters in the reverse order they were registered.

All `LogEntry`s have hard upper bounds on their size before detection begins. These include: `MaxLineLength = 8192`, `MaxBodySize = 32768`, `MaxHeaderValueSize = 4096`, `MaxHeaderCount = 50`, and `MaxCookieCount = 30`.

## Detection Engine

Prior to passing traffic through detectors, `Allowlist` will drop (not allow) traffic that matches exact IPs, masked CIDRs, path prefixes (by default, `/health`, `/metrics`), and lowercased User-Agent substrings. The result of this filtering is recorded as `allowlisted`.

### 1. Signature Detection (`internal/adapters/detection/signature.go`)

The `SignatureDetector` comes with **23 default compiled patterns** for signature based detection. There are 7 SQL injection related patterns (including variants for SQLi in path parameters), 4 XSS, 3 path traversal, 2 scanner probes, 3 RCE, 2 LFI and 2 Log4Shell patterns. For each request, the `SignatureDetector` will check the `path`, `user_agent`, `body` and all keys in the `header` and `cookie` dictionaries.

To prepare the strings to be checked, the `normalizeForDetection` method is called. This will remove any null bytes, then decode up to 5 times using percent decoding (ignoring decoded null bytes), convert `+` to space on query strings and replace fullwidth and other homoglyph characters (like `＜`, `＇`, `ｕ`–`ｔ`) using a `unicodeReplacer` function.

The next step is to use the case-insensitive Aho-Corasick rune trie (from `pkg/ahocorasick`) to check against some keywords. These keywords are defined in the static list `attackKeywords` (which covers SQLi, XSS, path traversal, and scanner terms, including `"windows"` - though it does not include dedicated keywords for the default RCE, LFI, or Log4Shell patterns unless another keyword matches or a rule is supplied via YAML) and also in the external YAML file `configs/signature-rules.example.yaml` (which has `version: "1"`). The YAML can add extra keywords and also specify `audit: true` (which counts matches under `audit` without emitting alerts) and/or `requires_query_string: true` (which restricts the regex to match only the `?` suffix).

Finally, any other patterns (defined under `detection.signatures.patterns`) will be added, after `DefaultPatterns()` and any loaded YAML file.

### 2. Behavioral Detection (`internal/adapters/detection/behavioral.go`)

`BehavioralDetector` uses **`16` shards** (indexed with a per-process seeded `hash/maphash`), and for each IP in a shard (up to `maxIPsPerShard = 10,000`, with LRU eviction per shard) maintains a per-IP window containing an `EventRingBuffer(512)`, `120` one-second atomic `TimeBuckets`, and a set of `uint32` User-Agent hashes.

If an IP has more than `threshold` (`10`) attempts for `status_code` (`401` default) within `window_seconds` (`60`), then `behavioral.brute_force` is fired as a `CRITICAL` alert (risk 8, confidence 0.90).

If an IP has more than `UARotationThreshold = 5` different User-Agents in their window, then `behavioral.ua_rotation` is fired as a `WARNING` alert (risk 7, confidence 0.75).

If an IP has more than `threshold` (`100` default, `200` in `config.production.yaml`) attempts within `window_seconds` (`10`), then `behavioral.rate_limit` is fired as a `CRITICAL` alert (risk 9, confidence 0.85). If UA diversity exceeds `2` distinct User-Agents for an IP, the effective threshold for `behavioral.rate_limit` is halved (floor `20`).

### 3. Threat Intelligence (`internal/adapters/detection/threatintel.go`)

The `ThreatIntelligence` type loads files (from `malicious_ips_file` and `feed_files`) that list IP addresses in the format `ip[,source[,confidence[,category_list[,ttl_or_expiry]]]]`. The category lists can be split by `|` or `;`, and the ttl_or_expiry can be specified using a Go duration or an RFC3339 timestamp. Any expired entries are skipped when the files are loaded. Any path with a `..` component is rejected. IP lookups test `pkg/bloomfilter` (double hashing over `maphash`) before checking the exact `map[string]*domain.ThreatInfo` on hits. Updates to the threat intelligence swap an `atomic.Pointer[ThreatIntelData]` so readers never block. (Note: `Load` initializes the replacement Bloom filter with `(10000, 0.01)` rather than using the configured sizing fields.)

### 4. Scoring, Formats & Unwired Components

The `DefaultAlertScorer` function takes a risk score (clamped to 1..10) and assigns a severity based on that unless it has already been set (>=8 => CRITICAL, >=5 => WARNING, else INFO). The default confidence level for alerts is set based on the severity (0.95 for CRITICAL, 0.85 for WARNING, 0.70 for INFO, and 0.55 if there's no severity).

The supported input formats are `combined` (a custom parser for bytes, not regex, that can handle escaped quotes and query params) and `json` (where it extracts the `http_headers`, `http_cookie`, `request_body`, and `protocol`/`server_protocol` fields). There's also an `auto` option that tries to use `json` if a line starts with `{`, but defaults to `combined`.

Some other files in the repository include `SQLTokenizerDetector` (`tokenizer.go`), `UAEntropyDetector` (`ua_entropy.go`), and `HybridThreatStore` (`hybridthreat.go`, backed by `go.etcd.io/bbolt`). None of these are currently wired into the supported CLI runtime, though.

## Operational Surface & Observability

### Interactive Bubble Tea TUI

The TUI is decoupled from the analyzer hot path so rendering never stalls log ingestion:

- `OnAlert` appends into a mutex-protected `alertBuffer` (`maxAlertBuffer = 500`); under saturation, it drops the oldest 10% slice and increments `DROP` in the status bar. A `100 ms` tick drains at most `50` alerts per frame.
- `metricsChan` is buffered at `10` with non-blocking sends.
- Two views switch with `TAB`: **`ALERTS`** (filter by severity with `f`, clear with `c`, pause with `p`, export selected JSON to `output/selected-alert.json` with `e`) and **`TOP IPs`** (max-heap tracking up to `10,000` IPs, rendering top `25`). Pressing `ENTER` opens the **Payload Inspector** modal. All rendered fields pass through `pkg/sanitize.String` to neutralize ANSI/CSI escape sequences and control characters.

![LogRadar Bubble Tea TUI Top IPs view ranking the 25 highest-hit offending source IPs with aggregated threat categories](/assets/logradar/ss2.png)

![LogRadar Payload Inspector modal showing structured alert details, behavioral detector metadata JSON, and the raw HTTP access log line](/assets/logradar/ss3.png)

### JSONL Output, Redaction & Deduplication

Alerts follow schema version `1.0` (`docs/alert-schema.md`): `schema_version`, `id`, `timestamp`, `source_ip`, `threat_type`, `level`, `raw_log`, `risk_score`, `message`, `rule_id`, `rule_version`, `confidence`, `evidence`, and `metadata`.

- `NewAlert` truncates `raw_log` to `8192` bytes and `evidence.fragment` to `256` bytes.
- `JSONAlerter` uses a `64 KB` `bufio.Writer` with `1 s` periodic flush, `0600` file permissions, optional `include_raw_log: false`, and hard payload rejection above `output.json.max_alert_bytes` (`65536` default). Passing `--json` forces pretty-printed stdout output.
- When `output.json.redact_sensitive: true`, `sanitize.RedactSensitive` masks values for `password`/`passwd`/`pwd`/`token`/`access_token`/`refresh_token`/`api_key`/`secret`/`session=`, `Authorization: Bearer|Basic`, and auth-bearing `Cookie:` pairs across `raw_log`, `evidence.fragment`, and `metadata`.
- `DeduplicatingAlerter` groups by `ip|threat_type|level|message` over `output.dedup.window_seconds` (`60 s`), emits the first alert immediately, suppresses duplicates, and emits a summary alert carrying `duplicate_count`, `aggregate_count`, `aggregate_first_seen`, and `aggregate_last_seen` when the window rolls over or on flush/close.

### Prometheus, Health Endpoints & Alerting Rules

If `output.metrics.enabled` is set to `true` (default), then LogRadar will expose these metrics (on port `9090` by default):

- A `/metrics` endpoint that returns all metrics via a `prometheus.Registry`, with OpenMetrics enabled (`MaxRequestsInFlight: 10`). This includes metrics for the Go and process itself, and also the following metrics from LogRadar:

  - Pipeline and backpressure: `logradar_pipeline_lines_processed_total`, `logradar_pipeline_lines_by_result_total{result}`, `logradar_pipeline_bytes_processed_total`, `logradar_pipeline_errors_total{error_type}`, `logradar_pipeline_queue_overflow_total`, `logradar_pipeline_queue_size_current`, `logradar_pipeline_queue_capacity`, `logradar_pipeline_queue_utilization_ratio`, `logradar_pipeline_workers_active`, `logradar_pipeline_throughput_lines_per_second`, `logradar_pipeline_processing_duration_seconds{stage}`, `logradar_pipeline_processing_duration_quantiles{stage}`, `logradar_pipeline_last_successful_parse_timestamp`.

  - Parser and alerter: `logradar_parser_errors_total`, `logradar_parser_errors_by_reason_total{reason}`, `logradar_alerter_errors_total{output}`.

  - Detection and threat intel: `logradar_detection_alerts_total{level}`, `logradar_detection_threats_total{type}`, `logradar_detection_by_type_total{threat_type}`, `logradar_detection_by_severity_total{severity}`, `logradar_detection_risk_score_distribution`, `logradar_threat_intel_entries_loaded`, `logradar_threat_intel_last_reload_timestamp`, `logradar_threat_intel_feed_errors_total`.

  - SLO and runtime: `logradar_slo_latency_bucket_total{bucket}` (where `bucket` can be `fast <1ms`, `normal <10ms`, `slow <100ms`, or `very_slow >=100ms`), `logradar_slo_requests_successful_total`, `logradar_slo_requests_failed_total`, `logradar_runtime_memory_alloc_bytes`, `logradar_runtime_memory_sys_bytes`, `logradar_runtime_heap_objects`, `logradar_runtime_goroutines_count`, and `logradar_runtime_gc_last_pause_seconds`.

- A `/live` and `/ready` endpoint that returns a JSON object indicating the liveness and readiness of LogRadar. The `/ready` endpoint will return `503` if the analyzer has been stopped, or has a fatal error.

In addition, LogRadar ships with two Prometheus config files: `configs/prometheus/recording_rules.yml` (which contains rules for SLI, RED, throughput, resource usage, etc.), and `configs/prometheus/alerting_rules.yml` (which contains alerts for `LogRadarDown`, `LogRadarHighErrorRate`, `LogRadarPipelineStalled`, `LogRadarHighLatency`, `LogRadarHighMemory`, `LogRadarHighGCOverhead`, `LogRadarGoroutineLeak`, `LogRadarSLOAvailabilityBreach`, `LogRadarSLOLatencyBreach`, `LogRadarDetectionSpike`, and `LogRadarHighRiskDetections`).

### Configuration & Deployment

The order in which configs are loaded is: `--config`, then `./configs/config.yaml`, then `./config.yaml`, then `/etc/logradar/config.yaml`. Configs can also be overridden by environment variables by prefixing the environment variable name with `LOGRADAR_` and replacing `.` with `_` (e.g. `LOGRADAR_LOG_FORMAT`, `LOGRADAR_LOG_PATH`, `LOGRADAR_WORKERS_COUNT`, `LOGRADAR_OUTPUT_JSON_ENABLED`, `LOGRADAR_OUTPUT_JSON_PATH`, `LOGRADAR_THREAT_INTEL_ENABLED`). `RuntimeConfig.Validate()` will validate that the number of workers/buffers and size of Bloom filters is acceptable, that the listen address is valid, and that the directories they are written to are actually writeable (using a temporary file as a probe).

The Dockerfile builds a two-stage image: first `golang:1.26-alpine` (`CGO_ENABLED=0 -trimpath -ldflags="-s -w ..."`) and then `gcr.io/distroless/static-debian12:nonroot`. The docker-compose.yml defines profiles: `file` (read only, no new privileges, 4 CPU and 512M memory, port 9190 mapped to 9090), `demo` (185k rate, 12 workers, port 9091 mapped to 9090), `tui`, and `monitoring` (uses `prom/prometheus:v2.48.0` and port 9093 mapped to 9090, 7 day retention). Grafana isn't included intentionally.

In the docs/deployment.md, there's an example hardened systemd unit file with `ProtectSystem=strict`, `ProtectHome=true`, `PrivateTmp=true` and `NoNewPrivileges=true`.

## Benchmarks & Verification

### End-to-End Demo Smoke Test (`docs/benchmarks.md`)

`docs/benchmarks.md` records **`~185k events/s`** with 12 workers under:

```bash
make build-prod
./bin/logradar analyze --demo --demo-rate 185000 --workers 12 --no-tui --json
```

**Limitation:** The number quoted is for synthetic in-memory `DemoGenerator` (15% attack ratio), not for disk tailing or file parsing; and `docs/benchmarks.md` does not capture host CPU/mem/commit SHA for that smoke run.

### Component Microbenchmarks

Measured at commit `101079a` on an **AMD Ryzen 5 5500U (12 logical CPUs)**, `linux/amd64`, `go1.27.5`, with `go test -bench=. -benchmem -benchtime=300ms -run=^$ ./...`:

| Benchmark | ns/op | B/op | allocs/op |
| --- | ---: | ---: | ---: |
| `BenchmarkCombinedLogParser-12` | `1,987` | `595` | `8` |
| `BenchmarkCombinedLogParserParallel-12` | `435.1` | `496` | `8` |
| `BenchmarkBehavioralDetector-12` | `1,152` | `359` | `3` |
| `BenchmarkBehavioralDetectorParallel-12` | `1,326` | `359` | `3` |
| `BenchmarkSignatureDetector-12` | `109,102` | `75` | `1` |
| `BenchmarkSignatureDetector_Attack-12` | `2,477` | `436` | `5` |
| `BenchmarkMatcher_Match-12` | `883.4` | `0` | `0` |
| `BenchmarkMatcher_MatchLongInput-12` | `4,554` | `0` | `0` |
| `BenchmarkBloomFilter_Add-12` | `436.9` | `23` | `1` |
| `BenchmarkBloomFilter_Contains-12` | `397.6` | `15` | `1` |
| `BenchmarkBloomFilter_ContainsNotPresent-12` | `331.1` | `31` | `1` |
| `BenchmarkSanitizeForTerminal-12` | `86.02` | `0` | `0` |
| `BenchmarkSanitizeForTerminal_WithEscape-12` | `363.8` | `64` | `1` |
| `BenchmarkLogEntryPool-12` | `49.05` | `0` | `0` |
| `BenchmarkLogEntryWithoutPool-12` | `1.128` | `0` | `0` |

Two honest observations stand out in those numbers:

- `BenchmarkSignatureDetector-12` is much slower than `BenchmarkSignatureDetector_Attack-12` (`109.1 µs` vs. `2.48 µs`) because the benchmark User-Agent contains `"windows"`, which triggers the Aho-Corasick prefilter and runs all 23 regexes with no match, whereas the attack fixture hits `signature.sqli.union` first and returns immediately.
- `BenchmarkLogEntryWithoutPool-12` runs in `1.13 ns/op` because the struct never escapes the benchmark loop and is stack-allocated by the compiler; `sync.Pool` pays off on the real pipeline where entries cross channels between reader and worker goroutines.

### Testing, Fuzzing & CI

The `go test -race ./...` command, run locally, passes in all 11 packages that contain tests (cmd/logradar, internal/app, internal/domain, internal/tui, internal/adapters/{input,detection,output}, and pkg/{ahocorasick,bloomfilter,lru,sanitize}).

There are also 7 Go fuzz targets that exercise untrusted input paths for parsing and detection: FuzzJSONParser, FuzzCombinedLogParser, FuzzAutoDetectParser, FuzzTokenizer, FuzzSignatureDetector, FuzzBehavioralDetector, and FuzzLogEntryFields.

In the GitHub Actions workflow (`.github/workflows/ci.yml`) we run `gofmt`, `go vet`, `golangci-lint` (govet, ineffassign, staticcheck, unused), `go test -race ./...`, 10 second smoke fuzz runs per target, `govulncheck`, the generation of a CycloneDX SBOM via `cyclonedx-gomod`, Docker Compose validation, image build, and a live `/ready` + `/live` container smoke test.

## Quick Start

```bash
make build

# Interactive TUI with synthetic traffic
./bin/logradar analyze --demo --demo-rate 5000

# Live file tailing (headless) or stdin streaming
./bin/logradar analyze --log /var/log/nginx/access.log --no-tui
journalctl -u nginx -o cat | ./bin/logradar analyze --stdin --no-tui

# Batch forensic/CI scan (exits 2 when active alerts are emitted)
./bin/logradar analyze --log ./access.log --batch --json

# Docker Compose profiles
docker compose --profile demo --profile monitoring up --build
```

Verification targets:

```bash
make test            # go test -v -race -cover ./...
make bench           # go test -bench=. -benchmem -run=^$ ./...
make fuzz            # 5m fuzzing for input and detection adapters
make security-check  # govulncheck + golangci-lint + race tests
```
