---
layout: project
title: "Pulsecure"
description: "Privacy-preserving cardiovascular risk platform over encrypted patient features using tfhe-rs and Rust."
excerpt: "A privacy-preserving cardiovascular screening platform with a Rust/Axum API, React UI, signed ML model, and FHE-compatible inference."
technologies: "Rust, Axum, React, TypeScript, tfhe-rs, Python, SQLite, Argon2id, AES-256-GCM, Ed25519"
status: "Completed"
featured: true
homepage_rank: 1
tags:
  - Security
  - Rust
  - Machine Learning
  - Cryptography
  - Web
github_url: "https://github.com/xoelrdgz/pulsecure"
date: 2026-01-08
---

## Overview

Pulsecure is a privacy-preserving cardiovascular screening platform. It combines a Rust/Axum API, a React workstation UI, SQLite persistence, and a signed FHE-compatible ML model.

The server computes on encrypted patient features using tfhe-rs. Clinical outputs are persisted encrypted at rest, and patient references are pseudonymized before storage.

> **Medical disclaimer**: This project is not clinically validated and must not be used for medical decisions.

## Current Capabilities

- Local web app served by the Rust binary
- Single Docker Compose deployment path
- One active ML contract: 15-feature model
- Signed model loading with Ed25519 verification
- Encrypted SQLite storage for clinical results
- API endpoints for health, model metadata, screenings, and audit history

## Model

The bundled model uses 15 NHANES-derived features:

```text
age, sex, race, bmi, waist, sbp, hypertension, total_chol, hdl, hba1c, serum_glucose, diabetes, egfr, urine_albumin, ever_smoker
```

Validation metrics for the bundled quantized artifact:

| Metric | Value |
|--------|-------|
| Calibrated ROC-AUC | 0.9185 |
| Quantized ROC-AUC | 0.9186 |
| Recall at threshold | 95.56% |
| Precision at threshold | 13.58% |
| Clinical threshold | 0.0728 |

## Security Design

| Area | Implementation |
|------|----------------|
| FHE | tfhe-rs encrypted feature computation |
| Key protection | Argon2id + AES-256-GCM |
| Model integrity | Ed25519-signed manifest and hash binding |
| Storage | SQLite with encrypted clinical result payloads |
| Audit | PHI-safe screening audit events |
| Web hardening | Local binding, security headers, input validation |

## Deployment

The deployment was reduced to one path:

```bash
make run
```

Equivalent explicit commands:

```bash
make secret
docker compose up --build pulsecure
```

The container publishes `127.0.0.1:8080`, mounts runtime data into `app-data`, runs with `no-new-privileges`, and keeps the filesystem read-only except for the data volume and `/tmp`.

## Lessons Learned

FHE forces tight engineering tradeoffs: fixed-point quantization, explicit feature contracts, and careful concurrency around server-key state. The final architecture is deliberately focused: one model, one interface, one deployment path. That makes the system easier to evaluate and much closer to something a reviewer can actually run.
