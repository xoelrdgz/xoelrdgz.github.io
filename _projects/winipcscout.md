---
layout: project
title: "WinIPCScout"
description: "Windows named-pipe IPC triage CLI in C++20: AccessCheck ACLs, zero-payload probes, Authenticode/SCM context, schema-backed JSON."
excerpt: "A native Windows named-pipe IPC triage CLI built in C++20 with AccessCheck effective-access analysis, single-open zero-payload probing, SCM and Authenticode enrichment, explainable scoring, and JSON Schema Draft 2020-12 reporting."
technologies: "C++20, CMake, Windows API, MSVC, Ninja, nlohmann/json, PowerShell, CTest"
status: "Completed"
featured: true
homepage_rank: 3
tags:
  - Security
  - Offensive
  - Windows
  - C++
github_url: "https://github.com/xoelrdgz/winipcscout"
date: 2026-05-14
---

## Overview

On most Windows 10 or 11 machines you'll find somewhere between a few dozen and hundreds of named pipes under `\\.\pipe\`, created by the OS itself, as well as privileged services and other components, including updaters, VPN clients, RMM agents and endpoint security software.

In the context of an authorized red team or blue team assessment, identifying the named pipes would be no problem - the real issue is trying to determine **which** (if any) are worth a closer look. Given the partial nature of Windows security information (access denied entries, ephemeral pipes, etc.) and shared svchost.exe processes, this can be quite error prone.

The purpose of WinIPCScout (v1.0.0) is to take all that noisy information about named pipes and turn it into something you can review and analyze. And since it's written in native C++20 for Windows, you don't have to worry about extra dependencies. The different phases of processing (collecting, enriching, etc.) are also kept nicely separated via the interfaces defined in [`include/winipcscout/interfaces.h`](https://github.com/xoelrdgz/winipcscout/blob/main/include/winipcscout/interfaces.h), making them easy to test and see precisely what the OS does/doesn't allow.

What's included?

- Listing all local named pipes under `\\.\pipe\`
- Inspecting a single pipe
- Using the current token to determine what's allowed
- Evaluating effective access using SDDL and `AccessCheck`
- Making zero-payload checks
- Looking up the server's PID and associated SCM service
- Authenticode checking of services
- Checking if a service's binary can be written to
- Explaining how a pipe got its score
- Reporting results to console/JSON/Markdown

What's not included?

- Exploitation code or token impersonation/coercion code
- Protocol fuzzing or payload sending
- Remote pipe listing
- ALPC/RPC/COM/WCF/ETW/endpoint correlation, etc.

> **Scope:** WinIPCScout is a non-destructive triage tool for authorized red team, penetration testing, and defensive reviews. Scores indicate **review priority**, not confirmed exploitability.

## Pipeline & Windows Internals

In `ScanEngine::scan` ([`src/scan_engine.cpp`](https://github.com/xoelrdgz/winipcscout/blob/main/src/scan_engine.cpp)), the host and token context is captured once, and then the list of pipes is enumerated (and optionally filtered). Then, for each pipe, an endpoint is inspected, and the results are collected in parallel using `std::transform(std::execution::par, ...)`. Each per-pipe pass is wrapped in a `try`/`catch` block so that one failing pipe will not cause the whole scan to fail - instead, it's simply marked with `state: "error"`. It is also possible to cancel the scan cooperatively, by registering a handler via `SetConsoleCtrlHandler` (for `CTRL_C_EVENT` / `CTRL_BREAK_EVENT`), which will then set an `std::atomic<bool>` and cause the remaining pipes to be marked with `state: "skipped"`.

All Win32 handles and heap allocations are wrapped in RAII-style wrappers (e.g. `unique_handle`, `local_ptr<T>` from [`windows_handle.h`](https://github.com/xoelrdgz/winipcscout/blob/main/src/platform/windows/windows_handle.h), `find_handle` from `windows_pipes.cpp`, `service_handle` from `windows_service.cpp`, and the various certificate-store guards from `windows_enrich.cpp`).

| Phase | Module | Windows APIs | Output & Failure Semantics |
| --- | --- | --- | --- |
| **Host & Token** | `scan_engine.cpp`, `windows_token.cpp` | `GetComputerNameExW`, `RtlGetVersion` (`ntdll.dll`), `OpenProcessToken`, `GetTokenInformation`, `ConvertSidToStringSidW`, `LookupAccountSidW`, `LookupPrivilegeNameW` | User SID/name, groups (`enabled`, `deny_only`), privileges, integrity RID level, elevation state, session ID, logon LUID |
| **Enumeration** | `windows_pipes.cpp`, `windows_utils.cpp` | `FindFirstFileW`, `FindNextFileW`, `FindClose` on `\\.\pipe\*` | Deduplicated pipe inventory with `instance_count`; skips directories; canonicalizes paths and rejects remote UNC paths, non-pipe prefixes, and `.`/`..`/empty segments |
| **Security & ACLs** | `windows_security.cpp` | `CreateFileW` (`READ_CONTROL`), `GetSecurityInfo`, `ConvertSecurityDescriptorToStringSecurityDescriptorW`, `DuplicateTokenEx`, `AccessCheck`, `GetSecurityDescriptorDacl`, `GetAce`, `CheckTokenMembership`, `EqualSid` | SDDL (`SDDL_REVISION_1`), `MAXIMUM_ALLOWED` granted mask, capability flags, matched allow/deny trustees; maps errors to `access_denied`, `disappeared`, `unavailable`, or `error` |
| **Safe Probe & PID** | `windows_pipe_inspector.cpp` | `WaitNamedPipeW`, `CreateFileW` (`desiredAccess = 0`), `GetNamedPipeServerProcessId`, `OpenProcess` (`PROCESS_QUERY_LIMITED_INFORMATION`), `QueryFullProcessImageNameW`, `OpenProcessToken` | Probe status (`success`, `access_denied`, `busy`, `timeout`, `disappeared`, `error`, `not_run`), `sent_payload: false`, server PID (`high` confidence), image path, account, integrity, privileges |
| **Service Mapping** | `windows_service.cpp` | `OpenSCManagerW`, `EnumServicesStatusExW` (`SC_ENUM_PROCESS_INFO`), `OpenServiceW`, `QueryServiceConfigW` | Thread-safe `std::call_once` SCM cache; maps PID → service name, account, binary path, start type, state; `high` confidence for unique PID, `medium` for shared host processes (e.g., `svchost.exe`) |
| **Binary & Signer** | `windows_enrich.cpp` | `ExpandEnvironmentStringsW`, `GetFileVersionInfoSizeW`, `GetFileVersionInfoW`, `VerQueryValueW`, `WinVerifyTrust`, `CryptQueryObject`, `CryptMsgGetParam`, `CertFindCertificateInStore`, `CertGetNameStringW`, `GetNamedSecurityInfoW`, `AccessCheck` | `CompanyName`, offline-cached Authenticode status (`WTD_REVOKE_NONE`, `WTD_CACHE_ONLY_URL_RETRIEVAL`, `WTD_UI_NONE`), signer display name, vendor class, binary writability (`FILE_WRITE_DATA \| FILE_APPEND_DATA \| DELETE`) |

### Key Implementation Details

- **Single zero-access open for probe and PID correlation:** `IPipeInspector` calls `CreateFileW(..., 0, ...)` once after `WaitNamedPipeW(timeout_ms)`, combining probing and server PID lookup. No system-wide handle enumeration is needed, which minimizes IPC noise visible to endpoint telemetry. Zero protocol bytes are ever written.

- For determining what access is effectively allowed, rather than trying to parse ACE strings, `windows_security.cpp` duplicates the process token as an impersonation token (`SecurityImpersonation` / `TokenImpersonation`) and calls `AccessCheck`, asking for `MAXIMUM_ALLOWED` with a `GENERIC_MAPPING` for file/pipe access (`FILE_GENERIC_READ`, `FILE_GENERIC_WRITE`, `FILE_GENERIC_EXECUTE`, `FILE_ALL_ACCESS`). If needed, `PRIVILEGE_SET` is resized on `ERROR_INSUFFICIENT_BUFFER`. From the bitmasks returned, we derive `connect`, `read`, `write`, `write_like` (including `FILE_CREATE_PIPE_INSTANCE`, `WRITE_DAC`, `WRITE_OWNER`), `broad_control` (`WRITE_DAC | WRITE_OWNER | DELETE`), `generic_all`, and `can_create_instance`.

- When walking the DACL to find what trustees allow/deny access, we check for `ACCESS_ALLOWED_ACE_TYPE`, `ACCESS_ALLOWED_CALLBACK_ACE_TYPE`, and `ACCESS_DENIED_ACE_TYPE` for the current token using `CheckTokenMembership` and `EqualSid`. Both `matched_trustees` and `matched_deny_trustees` are recorded.

- `classify_binary_vendor` is intentionally not based on the filesystem path (e.g., `System32`). So a third-party signed binary inside `C:\Windows\System32\DriverStore\...` would be classified as `third_party`, but a file in `System32` without any metadata would be classified as `unknown`.

## Explainable Risk Scoring Model

The `RuleBasedScorer` (as implemented in [`src/score/scorer.cpp`](https://github.com/xoelrdgz/winipcscout/blob/main/src/score/scorer.cpp)) returns a deterministic integer score, an ordered list of human-readable reasons, and deduplicated evidence references. You can provide your own rule JSON files using `--rules <path>` to fill in the four lists of rules: `privileged_accounts`, `high_interest_names`, `broad_trustees`, and `edr_vendor_names`.

### Weights & Evidence References

| Signal | Points | Evidence Ref |
| --- | ---: | --- |
| Current token has `write_like` access | `+35` | `effective_access` |
| Descriptor unavailable, safe probe connected | `+30` | `probe_result` |
| Service binary path writable by current token | `+30` | `binary_path_acl` |
| Privileged owner (non-Microsoft / unknown vendor) | `+25` | `service_metadata` / `process_metadata` |
| Broad control (`WRITE_DAC` / `WRITE_OWNER` / `DELETE`) | `+20` | `effective_access` |
| Can create additional pipe instance (`FILE_CREATE_PIPE_INSTANCE`) | `+20` | `effective_access` |
| Current token can `connect` | `+15` | `effective_access` |
| Third-party binary (`vendor_class == third_party`) | `+15` | `binary_metadata` |
| High-interest name (pipe, service, or image name) | `+15` | `name_semantics` |
| Broad trustee matched in DACL | `+15` | `security_descriptor` |
| Privileged owner, Microsoft-signed (lower review priority) | `+10` | `service_metadata` / `process_metadata` |
| Third-party privileged pipe with `write_like` access | `+10` | `binary_metadata` |
| EDR / AV / RMM vendor match (pipe, service, image, or signer) | `+10` | `edr_correlation` |
| Descriptor readable, owner correlation unavailable | `+5` | `process_correlation` |
| Explicit deny ACE matched for current token | `-5` | `security_descriptor` |

### Severity Tiers & Partial-Evidence Guardrails

The scores fall into five levels: **Critical** (`>= 120`), **High** (`>= 90`), **Medium** (`>= 50`), **Low** (`>= 20`), and **Informational** (`< 20`).

As Windows permissions often conceal descriptors or owner metadata, the scorer enforces explicit anti-false-positive and anti-false-negative rules. Any **High** or **Critical** score is clamped down to **Medium** (`clamp_high_severity`) unless **both** effective access evidence is valid (`descriptor.status == available`, empty `effective_access.error`, and at least one capability flag set) **and** a privileged owner is confirmed (`correlation.confidence != none` on either service metadata or fallback process metadata).

If `GetSecurityInfo` returns `access_denied` (or another non-`available` status) while `WaitNamedPipeW` and zero-access `CreateFileW` succeed, the pipe receives `+30` points and is classified as `descriptor_unavailable_but_connectable_pipe` rather than disappearing from review.

If we don't know or are unable to determine the binary ACLs (`path_writability` is `unknown`, `unavailable`, or `error`), it contributes `0` points.

We also avoid exploitability claims: `can_create_instance` emits `"can create additional pipe instance; review for instance-abuse risk"`, and every finding (`ipc-find-0001`, etc.) includes `manual_review_note: "review candidate -- not confirmed exploitability"`.

All Medium/High/Critical findings fall into one of these classes: `service_binary_path_writable`, `low_priv_write_to_privileged_third_party_pipe`, `low_priv_write_to_privileged_pipe`, `descriptor_unavailable_but_connectable_pipe`, `ipc_manual_review_candidate`.

## Output Surfaces & Defensive Boundaries

CLI parsing ([`src/cli/cli.cpp`](https://github.com/xoelrdgz/winipcscout/blob/main/src/cli/cli.cpp)) supports four execution modes plus `--version` / `--help`, validating flags strictly per mode:

```powershell
WinIPCScout.exe scan --safe-probe --json report.json --markdown report.md
WinIPCScout.exe scan --safe-probe --filter vpn --timeout 500
WinIPCScout.exe scan --safe-probe --quiet --json report.json
WinIPCScout.exe pipe "\\.\pipe\<name>" --safe-probe --verbose
WinIPCScout.exe token
WinIPCScout.exe services
```

- **Console (`console_report.cpp`):** Compact 4-line summary header (token, host/OS, pipe/finding counts, scan duration), conditional warnings **only** for enabled high-impact privileges (`SeDebugPrivilege`, `SeImpersonatePrivilege`, `SeAssignPrimaryTokenPrivilege`), prioritized `FINDINGS`, fixed-width `INVENTORY` table, and optional `--verbose` `EVIDENCE` breakdown. Output uses ASCII operator text.
- **JSON (`json_report.cpp`):** Deterministic field ordering via `nlohmann::ordered_json`, conforming strictly to [`schemas/winipcscout-report.schema.json`](https://github.com/xoelrdgz/winipcscout/blob/main/schemas/winipcscout-report.schema.json) (JSON Schema **Draft 2020-12**, `additionalProperties: false` throughout, `schema_version: "1.0.0"`). Top-level keys: `schema_version`, `host`, `scan`, `token`, `summary`, `pipes`, `findings`.
- **Markdown (`markdown_report.cpp`):** Human-handoff report with `Scan Context`, `Findings`, `Pipe Inventory`, and per-pipe `Evidence` (SDDL, hex desired/granted masks, probe status, process/service correlation confidence, signer status, and binary writability detail).
- **Atomic writes:** `--json` and `--markdown` write to `<path>.tmp` before renaming into place (`write_file_atomic` in `src/main.cpp`).

### Explicit Safety Invariants

- Local named pipes only - `normalize_pipe_name` throws on remote UNC paths (`\\SERVER\...`), alternate device namespaces (`\\.\mailslot\...`), empty segments, and traversal segments (`.` / `..`).
- Strict positive integer `--timeout <ms>` (default `250 ms`), rejecting suffixes, zero, negatives, and `uint32_t` overflow.
- Zero protocol payload (`sent_payload` is always `false`); no `WriteFile`, impersonation, coercion, fuzzing, or RPC framing code exists in the repository.

## Build & Verification

WinIPCScout is Windows-native (`CMakeLists.txt` fails configuration on non-Windows hosts), requires **CMake >= 3.24** and **MSVC** (C++20, `/W4 /permissive- /Zc:__cplusplus`), and links `Advapi32`, `Secur32`, `Version`, `Wintrust`, `Crypt32`, plus `nlohmann/json v3.11.3` (SHA-256 pinned via `FetchContent`, with `-DFETCHCONTENT_SOURCE_DIR_JSON=...` for offline builds).

```powershell
# Release build
cmd /d /s /c '"C:\Program Files\Microsoft Visual Studio\18\Community\Common7\Tools\VsDevCmd.bat" -arch=x64 -host_arch=x64 && cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release && cmake --build build'

# Debug build + CTest suite
cmd /d /s /c '"C:\Program Files\Microsoft Visual Studio\18\Community\Common7\Tools\VsDevCmd.bat" -arch=x64 -host_arch=x64 && cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Debug -DWINIPCSCOUT_BUILD_TESTS=ON && cmake --build build && ctest --test-dir build --output-on-failure'

# Validate generated JSON against the Draft 2020-12 schema
pwsh -NoProfile -ExecutionPolicy Bypass -File tests\validate_schema.ps1 schemas\winipcscout-report.schema.json report.json
```

The CTest suite registers **46 C++ unit tests** (`winipcscout_tests`) plus PowerShell schema validation (`winipcscout_schema_fixture` via `Test-Json -Schema` against [`tests/fixtures/sample_report.json`](https://github.com/xoelrdgz/winipcscout/blob/main/tests/fixtures/sample_report.json)):

| Test File | Tests | Coverage |
| --- | ---: | --- |
| `tests/test_scoring.cpp` | `14` | Severity thresholds, `clamp_high_severity` gate, Microsoft vs. third-party delta, opaque connectable finding, binary writability, `can_create_instance` wording, deny ACE penalty, `AccessCheck` error handling, determinism |
| `tests/test_cli.cpp` | `14` | Mode parsing, flag-to-mode guards, `--timeout` bounds/suffix/overflow checks, `--filter`, `--quiet`, `--version`, removal of deprecated `--sanitize` |
| `tests/test_pipe_names.cpp` | `8` | Local/bare/segmented normalization; rejection of remote UNC paths, non-pipe prefixes, `..` traversal, and empty segments |
| `tests/test_reports.cpp` | `7` | JSON schema fields, Markdown/console operator sections, `--verbose` detail, enabled-only privilege warnings, ASCII output |
| `tests/test_windows_enrich.cpp` | `3` | Third-party signed `DriverStore` binary, Microsoft-signed binary, metadata-less `System32` binary staying `unknown` |

End-to-end host checks (standard-user vs. elevated token collection, live transient/busy pipes, `Ctrl+C` partial reports, and Authenticode status on Windows 10/11) are tracked in [`docs/windows-validation-checklist.md`](https://github.com/xoelrdgz/winipcscout/blob/main/docs/windows-validation-checklist.md).
