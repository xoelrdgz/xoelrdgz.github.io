---
layout: project
title: "Diakrisis"
description: "Local-first Rust crash triage workbench with GDB/LLDB/rr/QEMU analysis, SQLite evidence integrity, a Ratatui + Tachyonfx Tribunal TUI, and interactive HTML forensic dossiers."
excerpt: "A Rust crash triage workbench that turns raw fuzzing crashes into reproducible SQLite evidence, conservative primitive rulings, an interactive Ratatui TUI, and zero-dependency HTML forensic dossiers."
technologies: "Rust, SQLite, GDB, LLDB, rr, QEMU, Ratatui, Tachyonfx, Goblin (ELF), Clap"
status: "Completed"
featured: true
homepage_rank: 2
tags:
  - Security
  - Rust
  - Offensive
  - TUI
  - Linux
github_url: "https://github.com/xoelrdgz/diakrisis"
date: 2026-12-24
---

## Overview

**Diakrisis** (*διάκρισις* — discernment, adjudication, separating signal from noise) is a local-first crash triage workbench written in Rust for authorized binary analysis. It takes raw crash corpora from AFL++, libFuzzer, honggfuzz, sanitizer logs, or core files and turns them into reproducible campaign evidence, conservative primitive classifications, heuristic triage rankings, an interactive terminal workbench, and self-contained HTML forensic dossiers.

It is strictly an analysis workbench: it does not generate exploits, payloads, shellcode, ROP chains, or perform live network actions. Every ruling cites exact validated analyzer evidence in SQLite so an operator can audit *why* a crash ranked high or low in seconds.

<p><a href="/assets/diakrisis/demo-ncompress.html" class="button-secondary" target="_blank" rel="noopener noreferrer">Open interactive HTML Forensic Dossier →</a></p>

![Diakrisis Interactive HTML Forensic Dossier on ncompress 4.2.4](/assets/diakrisis/dossier-ncompress.png)

## What It Does

- **Multi-backend native analysis:** Drives GDB, LLDB, `rr` (record/replay), QEMU user-mode, ELF core dumps, AddressSanitizer/allocator logs, and static ELF mitigation inspection (`NX`, `PIE`, `Canary`, `RELRO`, symbols via `goblin`).
- **Differential byte-influence & register control:** Probes input byte mutations against crash signatures and maps controlled registers—including x86_64 non-canonical `ret` return addresses at `[rsp]`—back to exact input byte offsets.
- **Offset-preserving minimization:** Shrinks crashing inputs while preserving crash signatures and protected primitive-signal byte offsets.
- **Evidence-backed rulings:** Separates raw validated analyzer facts from primitive decisions (`InstructionPointerControl`, `UseAfterFreeCandidate`, `ControlledOobWriteCandidate`, `OobReadOrLeakCandidate`, etc.) with exact evidence citations and score caps for degraded, sanitizer-only, or non-reproducible findings.
- **Tribunal TUI (`diakrisis tui`):** Keyboard-driven `ratatui` + `tachyonfx` terminal workbench with a Signal-vs-Noise scales bar, filterable docket, 4-tab exhibit autopsy (`Verdict`, `Hexdump Heatmap`, `Machine`, `Testimony`), and one-key HTML dossier export.
- **Self-contained HTML Forensic Dossier (`--format html`):** Single offline HTML file with zero external CDNs, interactive byte-influence hexdump linked to controlled registers, ELF mitigation matrix, disassembly/backtrace viewer, and copyable replay/GDB commands.

![Diakrisis Tribunal TUI live walkthrough](/assets/diakrisis/diakrisis-tui.gif)

![Diakrisis Tribunal TUI — Verdict View](/assets/diakrisis/tui-verdict.png)

![Diakrisis Tribunal TUI — Hexdump Byte-Influence Heatmap](/assets/diakrisis/tui-hexdump.png)

## Real Obsolete-Target Demo

Instead of synthetic toy scripts, `diakrisis demo` compiles unmodified, historic obsolete open-source C targets locally and runs the full native triage pipeline end-to-end:

- **`vapier/ncompress v4.2.4`** (1992 Unix `compress`, Public Domain) — exercises historical `CVE-2001-1413` under GDB, capturing `RBP` and `[rsp]` return-address control mapped directly to offsets `+0x415` and `+0x41d` in the hexdump heatmap.
- **`DaveGamble/cJSON v1.7.10`** (2019 C JSON parser, MIT) — compiled with AddressSanitizer to exercise historical `CVE-2019-11835` out-of-bounds read findings alongside non-crashing baselines.

```bash
cargo run -- demo --target ncompress --tui
cargo run -- demo --target cjson --tui
```

## Architecture & Performance

Diakrisis is a single Rust binary backed by a strict SQLite campaign store (`WAL`, foreign keys, value/JSON checks, and campaign-wide integrity verification). Parallel crash workers execute reproduction and analysis concurrently while SQLite writes stay deterministic on the coordinating thread, with per-phase fingerprinting so unchanged crashes skip completed work.

Measured on a 2,048-crash release benchmark (`tests/performance_baseline.rs`):

| Stage (2,048 crashes) | Time |
| --- | ---: |
| Bulk SQLite store reads | `79 ms` |
| Campaign status | `176 ms` |
| Heuristic ranking | `218 ms` |
| Markdown report generation | `281 ms` |
| JSON report generation | `338 ms` |
| Full end-to-end benchmark (seed + rank + status + reports) | `2.72 s` |
