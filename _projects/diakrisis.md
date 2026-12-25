---
layout: project
title: "Diakrisis"
description: "Local-first Rust crash triage workbench with GDB/LLDB/rr/QEMU analysis, SQLite evidence integrity, Ratatui TUI, and HTML forensic dossiers."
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

**Diakrisis** (Greek for "discernment" and "adjudication", or more precisely, "separating signal from noise") is a crash triage workbench written in Rust for doing authorized binary analysis. It accepts as input crash corpora from AFL++, libFuzzer, honggfuzz, sanitizer logs and core files, and from them generates reproducible campaign evidence, conservative primitive classifications, heuristic triage rankings, an interactive terminal workbench, and self-contained HTML forensic dossiers.

This is not a workbench for generating exploits, payloads, shellcode, or ROP chains, or for doing live network actions. Rather, it is strictly for analysis, and every ruling it makes can be checked against exact validated analyzer evidence in SQLite so an operator can audit why a crash ranked high or low in seconds.

<p><a href="/assets/diakrisis/demo-ncompress.html" class="button-secondary" target="_blank" rel="noopener noreferrer">Open interactive HTML Forensic Dossier →</a></p>

![Diakrisis Interactive HTML Forensic Dossier on ncompress 4.2.4](/assets/diakrisis/dossier-ncompress.png)

## What It Does

- **Multi-backend support** - Diakrisis can natively analyze with GDB, LLDB, the `rr` record/replay tool, QEMU user-mode, ELF core dumps, AddressSanitizer/allocator logs, and perform static inspection of mitigations (`NX`, `PIE`, `Canary`, `RELRO`, symbols via `goblin`) on ELF binaries.

- **Differential byte-influence probing** - For a given input, Diakrisis probes byte-level mutations against crash signatures and maps controlled register values (e.g., x86_64 non-canonical `ret` return addresses from `[rsp]`) back to exact input byte offsets.

- **Input minimization** - Crashing inputs can then be shrunk as small as possible without losing the crash signature or protected primitive-signal byte offsets.

- **Evidence-backed rulings** - Diakrisis separates raw validated analyzer facts from primitive decisions (`InstructionPointerControl`, `UseAfterFreeCandidate`, `ControlledOobWriteCandidate`, `OobReadOrLeakCandidate`, etc.). It also caps scores when the evidence cannot be fully trusted (e.g., degraded or sanitizer-only runs, or non-reproducible crashes).

- **TUI Tribunal** - The `diakrisis tui` command uses `ratatui` and `tachyonfx` for an interactive terminal workbench. Along with its 4-tab exhibit autopsy (`Verdict`, `Hexdump Heatmap`, `Machine`, `Testimony`), it includes a "Signal-vs-Noise" scale, a filterable case docket, and one-key HTML dossier export.

- **HTML Forensic Dossier** - The HTML dossier (`--format html`) includes an interactive byte-influence hexdump mapped to controlled registers, a summary of the ELF mitigation analysis, and disassemblies/backtraces.

![Diakrisis Tribunal TUI live walkthrough](/assets/diakrisis/diakrisis-tui.gif)

![Diakrisis Tribunal TUI - Verdict View](/assets/diakrisis/tui-verdict.png)

![Diakrisis Tribunal TUI - Hexdump Byte-Influence Heatmap](/assets/diakrisis/tui-hexdump.png)

## Real Obsolete-Target Demo

Rather than using synthetic toy scripts, `diakrisis demo` takes historic, obsolete, open-source C projects from before the security era and compiles and runs them as-is, applying the full native triage pipeline.

For example, it will compile `vapier/ncompress v4.2.4` (the 1992 Unix `compress` tool, Public Domain) and run it under GDB to find the `CVE-2001-1413` bug. This allows us to see the GDB display of the `RBP` and `[rsp]` return address, and how those map to the hexdump's heatmap at offsets `+0x415` and `+0x41d`.

Another example is compiling `DaveGamble/cJSON v1.7.10` (2019 C JSON parser, MIT license) with AddressSanitizer to expose the `CVE-2019-11835` out-of-bounds read bug, as well as other bugs (which do not trigger a crash).

```bash
cargo run -- demo --target ncompress --tui
cargo run -- demo --target cjson --tui
```

## Architecture & Performance

Diakrisis is implemented as a single binary for Rust, using SQLite (with a strict schema, WAL, foreign keys and so forth) to store the campaign data. Several crash workers can run in parallel, reproducing and analyzing crashes; only the coordinating thread must write to SQLite, and because the workers are run in phases, the same phase won't re-do work that was already completed.

On that 2,048-crash release benchmark (`tests/performance_baseline.rs`), we measure:

| Stage (2,048 crashes) | Time |
| --- | ---: |
| Bulk SQLite store reads | `79 ms` |
| Campaign status | `176 ms` |
| Heuristic ranking | `218 ms` |
| Markdown report generation | `281 ms` |
| JSON report generation | `338 ms` |
| Full end-to-end benchmark (seed + rank + status + reports) | `2.72 s` |
