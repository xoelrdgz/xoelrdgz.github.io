---
layout: project
title: "Pulsecure"
description: "Zero-trust dual-container ECG arrhythmia classifier running blind TFHE-rs FHE inference over encrypted MIT-BIH heartbeats with 13.1× custom engine optimization and bit-exact parity."
excerpt: "A zero-trust medical AI system demonstrating mutual distrust with TFHE-rs: the hospital never exposes plaintext ECGs, the cloud never ships proprietary weights, and a custom base-4 shortint engine runs a 20→12→5 ReLU MLP blindly in ~7 s with max Δ = 0."
technologies: "Rust, Axum, TFHE-rs, React, TypeScript, PyTorch, Docker, SQLite, Argon2id, AES-256-GCM, Ed25519"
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
date: 2026-12-25
---

## Overview

**Pulsecure** (v2.0) tackles **mutual distrust** in medical AI: a hospital wants to classify sensitive patient ECG waveforms using a third-party cloud model, but neither side trusts the other.

- The **hospital** cannot send plaintext ECG waveforms (PHI) to a remote inference server (GDPR/HIPAA).
- The **AI vendor** will not ship proprietary trained weights to on-prem edge devices.

TLS protects data *in transit* and disk encryption protects it *at rest*, but standard cloud inference still decrypts patient inputs to plaintext *in use*. Pulsecure closes that gap with **Fully Homomorphic Encryption (`tfhe-rs` `FheInt16`)**: the hospital encrypts quantized heartbeat features locally under a secret `ClientKey`, a blind cloud container evaluates the entire `20 → 12 → 5` integer ReLU MLP directly on ciphertexts, and only encrypted logits ever cross back over the wire.

![Pulsecure 2.0 live encrypted PVC inference walkthrough across Hospital Gateway, Wire Boundary, and Blind Cloud](/assets/pulsecure/pulsecure-demo.gif)

Above is a real MIT-BIH Premature Ventricular Contraction (`V`, record 200) encrypted in the trusted gateway, evaluated blindly by the untrusted cloud, and decrypted locally with **`100%` bit-exact parity (`max Δ = 0`)**.

> **Scope:** Pulsecure is a cryptographic and ML systems proof of concept. It is **not** a medical device, is not clinically validated, and must **not** be used for clinical decisions.

## Zero-Trust Dual-Container Architecture

Rather than faking trust boundaries inside a single process, Pulsecure splits into two hardened, non-root (`read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true`) containers with physically separated bind mounts and secrets:

| Zone | Service | Holds | Explicitly Absent |
| --- | --- | --- | --- |
| **Trusted** | `hospital-gateway` (`:8080`) | Raw 187-sample ECGs, SQLite history, `ClientKey` (Argon2id + AES-256-GCM at rest via Docker secret), React/Vite UI | `models/ecg_model.json` (proprietary weights never mounted) |
| **Untrusted** | `pulsecure-cloud` (`:8081` internal) | Ed25519-signed `models/ecg_model.json` (`manifest.json` + `model.sig`), LRU cache of decompressed `ServerKey`s | `ClientKey`, key password secret, SQLite DB, plaintext ECGs, predicted class |

Network isolation enforces the same boundary in [`docker-compose.yml`](https://github.com/xoelrdgz/pulsecure/blob/main/docker-compose.yml):

- **`gateway-ui-net`** (`172.28.10.0/24`): exposes the browser UI on `127.0.0.1:8080`, bound specifically to `172.28.10.10:8080` inside `hospital-gateway`.
- **`cloud-net`** (`internal: true`): connects only `hospital-gateway` and `pulsecure-cloud`. No host port is published for the cloud container, and it cannot route to the gateway's UI or history API.

![Pulsecure 2.0 Mutual Distrust Architecture and Asset Visibility Matrix](/assets/pulsecure/architecture-view.png)

On each run, `hospital-gateway` quantizes the 187-sample ECG morphology (16 segment means) plus 4 record-local RR-interval features into `20 × i8` values (`20 B` plaintext), encrypts them into `20 × FheInt16` ciphertexts (**`2.51 MB`**, a `131,688×` ciphertext expansion over the wire), and posts them to `POST /api/v1/infer/stream`. The cloud streams SSE stage progress while computing blindly, then returns `5 × FheInt16` logits (`643.0 KB`). Every inference exposes live SHA-256 digests, wire hex bytes, Shannon entropy (`~7.99 b/B`), and a local parity check comparing decrypted FHE logits against the quantized plaintext reference.

![Pulsecure 2.0 Zero-Trust ECG Lab 3-zone workbench during live blind FHE inference](/assets/pulsecure/workbench-pvc.png)

![Pulsecure 2.0 decrypted PVC diagnosis with 100% bit-exact FHE parity (max Δ = 0) and ground-truth match](/assets/pulsecure/diagnosis-parity.png)

## Honest ML Rigor: The De Chazal DS1/DS2 Story

Most toy ECG demos report `95%+` accuracy from a beat-level random split. My first baseline hit **`95.39%`** that way—and I **rejected it immediately**. MIT-BIH contains ~109k heartbeats from only **47 patients**; randomizing at the beat level puts the same patient's morphology in both train and test, so the model memorizes subjects instead of arrhythmias.

Switching to the strict **De Chazal et al. (2004) inter-patient DS1/DS2 protocol** (AAMI EC57 5-class mapping: `N`, `S`, `V`, `F`, `Q`) kept the evaluation honest:

- **Paced records excluded:** `102`, `104`, `107`, `217` (standard AAMI rule).
- **Record `201` quarantined:** PhysioNet confirms records `201` (DS1) and `202` (DS2) come from the **same patient**, so `201` (`1,963` beats) was excluded from all fitting and validation.
- **Effective split:** `49,037` training beats across 21 DS1 patients; **`49,691` untouched test beats** across 22 unseen DS2 patients.

With morphology-only features on unseen patients, accuracy cratered to **`77.15%`**. Adding **4 record-local RR-interval temporal features** (`pre_rr`, `post_rr`, `local_mean_rr`, `pre_rr_ratio`) and training with exact **integer-emulation QAT** under 4-fold patient-grouped CV inside DS1 recovered real inter-patient generalization without blowing up the FHE circuit budget:

| Iteration | Architecture & Features | DS2 Acc (Quant / FHE) | N-F1 | V-F1 | V Sens / Prec |
| --- | --- | ---: | ---: | ---: | ---: |
| Baseline | `16→12→5` morphology only | `77.15%` | — | `57.48%` | — |
| Pass 1 | `20→12→5` morphology + 4 RR features | `90.53%` | — | `87.87%` | — |
| **Final (QAT)** | **`20→12→5` morph + RR, integer-emulation QAT** | **`93.52%`** | **`96.90%`** | **`89.48%`** | **`93.29% / 85.98%`** |

Key properties of the shipped `pulsecure-ecg-qat-v2` model (`276` nonzero weights):

- **Minimal quantization loss:** `93.53%` FP32 vs. `93.52%` quantized/FHE (**`-0.02 pts`** gap, **`99.24%`** agreement).
- **Proven overflow-free `i16` bounds** across the entire `[-32, 31]^20` input domain: `acc1 ∈ [-4143, 3921]`, `h_max = 122 / 127`, `logit ∈ [-9229, 5841]`.
- **Rare-class limitation (stated plainly):** On strictly unseen patients with a tiny FHE-friendly MLP, `N` (`44,239` beats, `96.90%` F1) and `V` (`3,220` beats, `89.48%` F1) generalize well, while minority/overlapping classes struggle—`S` (`1,837` beats) lands at `18.26%` F1, and `F` (`388`) / `Q` (`7`) sit at `0.00%` (AAMI-4 macro-F1 `51.16%`). Headline accuracy alone never tells the whole story on imbalanced ECG datasets.

## 13.1× Custom FHE Engine Optimization

Using `tfhe-rs`'s high-level `FheInt16` scalar multiply inside a neural network wastes most of its runtime on redundant Programmable Bootstraps (PBS). Replacing it with a custom **base-4 shortint radix engine** (`PARAM_MESSAGE_2_CARRY_2_KS_PBS`, `ConfigBuilder::default()`) in `src/adapters/tfhe_ecg.rs` cut inference latency by **13.08×** while growing the network from 16 to 20 inputs:

Measured on an **AMD Ryzen 5 5500U (6C/12T)**, `--release` (`lto = true`, `codegen-units = 1`):

| Optimization Stage | Network | Total FHE Latency | PBS | Speedup |
| --- | --- | ---: | ---: | ---: |
| Naive `FheInt16` scalar multiply | `16→12→5` | `91,500 ms` | — | `1.00×` |
| NAF + `sum_ciphertexts_parallelized` | `16→12→5` | `22,911 ms` | — | `3.99×` |
| Base-4 shortint radix + Many-LUT | `20→12→5` | `14,471 ms` | `2,245` | `6.32×` |
| 6-bit input offset (`x + 32`) + 14-bit ReLU bound | `20→12→5` | `8,807 ms` | `1,357` | `10.39×` |
| **Pure base-4 unit CSE (2/3/4-way) + tight-degree complement + 7-block L2 `TopExt` + barrier-free ripple-collapse + sign-block-direct ReLU** | **`20→12→5`** | **`6,993–7,059 ms`** | **`984`** | **`13.08×`** |

### Per-Stage Breakdown (Final `20→12→5` Engine, `--release`)

| Stage | PBS | Time |
| --- | ---: | ---: |
| Client encrypt (`20× FheInt16`) | — | `53–54 ms` |
| Cloud Layer 1 linear (`20→12`) | `650` | `4.77 s` (`4,766–4,867 ms`) |
| Cloud `12×` homomorphic ReLU + `>> 5` | `80` | `516 ms` (`516–531 ms`) |
| Cloud Layer 2 linear (`12→5`) | `254` | `1.82 s` (`1,822–1,869 ms`) |
| Client decrypt (`5× FheInt16`) | — | `< 1 ms` |
| **Total FHE Cloud Compute** *(20-beat avg)* | **`984`** | **`6,993–7,059 ms`** *(beat 1: `7,121–7,252 ms`)* |

The final engine achieves **`max_abs_diff = 0`** across all **15 DS2 sample beats + 5 boundary edge-case vectors**—zero numerical drift between blind ciphertext evaluation and plaintext integer arithmetic. (The live UI capture above shows `~10.6 s` because browser screen recording, HTTP serialization, and SSE streaming ran concurrently on the same 6-core laptop CPU.)

What actually moved the needle at the shortint level:

- **Pure base-4 unit decomposition + 2/3/4-way CSE:** Expands signed weights into powers of `4^rot` (skipping `x << 1` precomputation) and factors shared 2-, 3-, and 4-term subexpressions across neurons before accumulation.
- **6-bit input offset (`x + 32`) & tight-degree complement:** Keeps inputs non-negative so upper blocks stay trivial (`degree = 0`), replacing two's-complement negation with `d - ct` while folding constant deltas into the clear bias.
- **7-block Layer 2 `TopExt` & barrier-free ripple-collapse:** Shrinks Layer 2 to 7 active blocks, packs column reductions greedily by `(degree ≤ 15, noise ≤ 5)`, uses 1-PBS Many-LUT chunks (`degree ≤ 7`), and eliminates per-column carry barriers.
- **Sign-block-direct ReLU + `>> 5`:** Feeds each neuron's exact `sign_block` (with 14-bit bound and tight `degree = 1` top blocks) directly into bivariate LUT gating—avoiding a separate `is_neg` PBS and zeroing dead upper blocks before Layer 2.

## Quick Start

```bash
make run
```

`make run` generates the local encryption secret if missing, builds both hardened multi-stage images, and runs `docker compose up --build`:

- **Hospital Gateway UI:** `http://127.0.0.1:8080`
- **Cloud Health (internal network / local dev):** `http://127.0.0.1:8081/api/v1/health`

Verification targets:

```bash
make model-check   # Validate ecg_model.json dimensions, i16 bounds, and sample beats
make fhe-check     # Run release-mode TFHE bit-exact parity test (max_abs_diff = 0)
make check         # Full build, contract tests, model check, and web bundle verification
```
