---
layout: project
title: "Pulsecure"
description: "Zero-trust dual-container ECG classifier running blind TFHE-rs FHE inference over encrypted MIT-BIH heartbeats (13.1× speedup, bit-exact parity)."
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

Pulsecure (v2.0) aims to address **mutual lack of trust** in a medical AI use case. One hospital wants a third-party AI in the cloud to classify their patients' ECG waveforms, but neither party trusts the other.

Since sending plaintext ECG waveforms (patient health information) over TLS to a remote inference server raises GDPR/HIPAA exposure concerns, the hospital doesn't want to do that. And since the AI vendor is loath to ship proprietary trained weights onto an on-premises edge device, the vendor won't expose them either.

TLS keeps data secure while it's in transit, and disk encryption keeps it secure at rest, but in the typical cloud inference scenario the plaintext patient inputs get decrypted "in use". With Pulsecure, using **Fully Homomorphic Encryption** (via `tfhe-rs` `FheInt16`), the hospital encrypts their quantized ECG heartbeat data using a secret `ClientKey`. The blind cloud container is then able to evaluate their `20 → 12 → 5` integer ReLU MLP on this encrypted data, without ever decrypting the inputs, only sending encrypted logits across the wire.

![Pulsecure 2.0 live encrypted PVC inference walkthrough across Hospital Gateway, Wire Boundary, and Blind Cloud](/assets/pulsecure/pulsecure-demo.gif)

The example above shows that we can indeed send such data across the trusted gateway to an untrusted cloud, have it processed and returned, and then locally decrypt it, with **`100%` bit-exact parity (max Δ = 0)**.

The example data is a real MIT-BIH Premature Ventricular Contraction (`V`, record 200).

> **Scope:** Pulsecure is a cryptographic and ML systems proof of concept. It is **not** a medical device, is not clinically validated, and must **not** be used for clinical decisions.

## Zero-Trust Dual-Container Architecture

Instead of creating fake trust boundaries within a single process, Pulsecure is split into two such hardened (non-root, `read_only: true`, `cap_drop: [ALL]`, `no_new_privileges: true`) containers, with physically separate bind mounts and secrets.

| Zone | Service | Holds | Explicitly Absent |
| --- | --- | --- | --- |
| **Trusted** | `hospital-gateway` (`:8080`) | Raw 187-sample ECGs, SQLite history, `ClientKey` (Argon2id + AES-256-GCM at rest via Docker secret), React/Vite UI | `models/ecg_model.json` (proprietary weights never mounted) |
| **Untrusted** | `pulsecure-cloud` (`:8081` internal) | Ed25519-signed `models/ecg_model.json` (`manifest.json` + `model.sig`), LRU cache of decompressed `ServerKey`s | `ClientKey`, key password secret, SQLite DB, plaintext ECGs, predicted class |

The network isolation is also reflected in the [`docker-compose.yml`](https://github.com/xoelrdgz/pulsecure/blob/main/docker-compose.yml) file with:

- **`gateway-ui-net`** (`172.28.10.0/24`) - this is where you'll access the browser based UI at `127.0.0.1:8080`, and it's exposed to `172.28.10.10:8080` in `hospital-gateway`.
- **`cloud-net`** (`internal: true`) - connects `hospital-gateway` and `pulsecure-cloud`. There's no need to expose a host port for the cloud container and it won't be able to route to the gateway's UI or history API.

![Pulsecure 2.0 Mutual Distrust Architecture and Asset Visibility Matrix](/assets/pulsecure/architecture-view.png)

For each run, the data from `hospital-gateway` is the 187 samples in the ECG morphology (16 segment averages) plus 4 RR-interval features from that record, all quantized to `20 × i8` (`20 B` plain), encrypted as `20 × FheInt16` ciphertexts (**`2.51 MB`**, 131,688× larger over the wire), and posted to `POST /api/v1/infer/stream`. The cloud will SSE stream some progress of the inference stages as it is computed blindly, and return the result of `5 × FheInt16` logits (`643.0 KB`). During each inference, we'll log live SHA-256 digests, the wire hex bytes, Shannon entropy of the cipher text (`~7.99 b/B`), and do a local parity check against the decrypted FHE logits and the quantized plain text reference.

![Pulsecure 2.0 Zero-Trust ECG Lab 3-zone workbench during live blind FHE inference](/assets/pulsecure/workbench-pvc.png)

![Pulsecure 2.0 decrypted PVC diagnosis with 100% bit-exact FHE parity (max Δ = 0) and ground-truth match](/assets/pulsecure/diagnosis-parity.png)

## Honest ML Rigor: The De Chazal DS1/DS2 Story

Most demonstrations of toy ECG algorithms claim a beat-wise accuracy of `95%+` on a random split. My initial attempt at a baseline hit `95.39%`, but I **rejected it out of hand**. The problem with MIT-BIH is that there are only ~109k heartbeats from 47 patients, and a random split of beats will include many of the same patient's beats in both the train and test sets, leading the algorithm to learn the patients rather than the arrhythmias.

Instead, we use the strict **De Chazal et al. (2004) inter-patient DS1/DS2 protocol** (AAMI EC57 5-class mapping: `N`, `S`, `V`, `F`, `Q`).

The first step is to exclude the **paced records** (`102`, `104`, `107`, `217`) as per the standard AAMI rule. Next, since PhysioNet notes that records `201` (DS1) and `202` (DS2) come from the **same patient**, we exclude record `201` (with `1,963` beats) from all fitting and validation. This leaves us with **49,037** training beats across 21 DS1 patients, and **49,691** untouched test beats across 22 DS2 patients (unseen).

Using only morphology-based features, we can achieve an accuracy of **77.15%** on the unseen patients. However, we can also compute **4 record-local RR-interval temporal features** (`pre_rr`, `post_rr`, `local_mean_rr`, `pre_rr_ratio`), and using these along with morphology-based features, we can train (with integer-emulating QAT under 4-fold patient-grouped CV inside DS1) to achieve real inter-patient generalization.

| Iteration | Architecture & Features | DS2 Acc (Quant / FHE) | N-F1 | V-F1 | V Sens / Prec |
| --- | --- | ---: | ---: | ---: | ---: |
| Baseline | `16→12→5` morphology only | `77.15%` | - | `57.48%` | - |
| Pass 1 | `20→12→5` morphology + 4 RR features | `90.53%` | - | `87.87%` | - |
| **Final (QAT)** | **`20→12→5` morph + RR, integer-emulation QAT** | **`93.52%`** | **`96.90%`** | **`89.48%`** | **`93.29% / 85.98%`** |

Among the properties of the shipped model `pulsecure-ecg-qat-v2` (with only `276` nonzero weights):

- Quantization has very little impact, since the FP32 and quantized/FHE results differ by only **`-0.02 pts`** (`93.53%` vs. `93.52%`, with **`99.24%`** agreement).

- There's an overflow-free proof for the use of `i16` inputs over the full range of `[-32, 31]^20`. The resulting outputs are constrained to `acc1 ∈ [-4143, 3921]`, `h_max = 122 / 127`, and `logit ∈ [-9229, 5841]`.

- For the special case of strictly unseen patients and a tiny FHE-friendly MLP, `N` (`44,239` beats) and `V` (`3,220` beats) do quite well, with `96.90%` and `89.48%` F1 scores. But `S` (`1,837` beats) only gets `18.26%` F1, and `F` (`388`) and `Q` (`7`) sit at `0.00%`. Overall AAMI-4 macro-F1 is `51.16%`. Headline accuracy alone can be misleading on imbalanced datasets like this.

## 13.1× Custom FHE Engine Optimization

Much of the time taken when using the high-level `FheInt16` scalar multiply provided by `tfhe-rs` in a neural network goes into redundant Programmable Bootstraps (PBS). Replacing this with our custom base-4 shortint radix engine (`PARAM_MESSAGE_2_CARRY_2_KS_PBS`, `ConfigBuilder::default()`) in `src/adapters/tfhe_ecg.rs` reduces inference time by **13.08×**, even as we increase the number of inputs from 16 to 20.

All numbers were measured on an **AMD Ryzen 5 5500U (6C/12T)**, in `--release` mode (`lto = true`, `codegen-units = 1`):

| Optimization Stage | Network | Total FHE Latency | PBS | Speedup |
| --- | --- | ---: | ---: | ---: |
| Naive `FheInt16` scalar multiply | `16→12→5` | `91,500 ms` | - | `1.00×` |
| NAF + `sum_ciphertexts_parallelized` | `16→12→5` | `22,911 ms` | - | `3.99×` |
| Base-4 shortint radix + Many-LUT | `20→12→5` | `14,471 ms` | `2,245` | `6.32×` |
| 6-bit input offset (`x + 32`) + 14-bit ReLU bound | `20→12→5` | `8,807 ms` | `1,357` | `10.39×` |
| **Pure base-4 unit CSE (2/3/4-way) + tight-degree complement + 7-block L2 `TopExt` + barrier-free ripple-collapse + sign-block-direct ReLU** | **`20→12→5`** | **`6,993–7,059 ms`** | **`984`** | **`13.08×`** |

### Per-Stage Breakdown (Final `20→12→5` Engine, `--release`)

| Stage | PBS | Time |
| --- | ---: | ---: |
| Client encrypt (`20× FheInt16`) | - | `53–54 ms` |
| Cloud Layer 1 linear (`20→12`) | `650` | `4.77 s` (`4,766–4,867 ms`) |
| Cloud `12×` homomorphic ReLU + `>> 5` | `80` | `516 ms` (`516–531 ms`) |
| Cloud Layer 2 linear (`12→5`) | `254` | `1.82 s` (`1,822–1,869 ms`) |
| Client decrypt (`5× FheInt16`) | - | `< 1 ms` |
| **Total FHE Cloud Compute** *(20-beat avg)* | **`984`** | **`6,993–7,059 ms`** *(beat 1: `7,121–7,252 ms`)* |

The final engine achieves **`max_abs_diff = 0`** across all **15 DS2 sample beats + 5 boundary edge-case vectors** - zero numerical drift between blind ciphertext evaluation and plaintext integer arithmetic. (The live UI capture above shows `~10.6 s` because browser screen recording, HTTP serialization, and SSE streaming ran concurrently on the same 6-core laptop CPU.)

What actually moved the needle at the shortint level:

- **Pure base-4 unit decomposition + 2/3/4-way CSE:** Expands signed weights into powers of `4^rot` (skipping `x << 1` precomputation) and factors shared 2-, 3-, and 4-term subexpressions across neurons before accumulation.
- **6-bit input offset (`x + 32`) & tight-degree complement:** Keeps inputs non-negative so upper blocks stay trivial (`degree = 0`), replacing two's-complement negation with `d - ct` while folding constant deltas into the clear bias.
- **7-block Layer 2 `TopExt` & barrier-free ripple-collapse:** Shrinks Layer 2 to 7 active blocks, packs column reductions greedily by `(degree ≤ 15, noise ≤ 5)`, uses 1-PBS Many-LUT chunks (`degree ≤ 7`), and eliminates per-column carry barriers.
- **Sign-block-direct ReLU + `>> 5`:** Feeds each neuron's exact `sign_block` (with 14-bit bound and tight `degree = 1` top blocks) directly into bivariate LUT gating, avoiding a separate `is_neg` PBS and zeroing dead upper blocks before Layer 2.

## Quick Start

```bash
make run
```

If there's no local encryption secret when you run `make run`, it will be generated, and then the two hardened, multi-stage images will be built and `docker compose up --build` will be called.

You can then reach:

- Hospital Gateway UI: http://127.0.0.1:8080
- Cloud Health (internal network / local dev): http://127.0.0.1:8081/api/v1/health

```bash
make model-check   # Validate ecg_model.json dimensions, i16 bounds, and sample beats
make fhe-check     # Run release-mode TFHE bit-exact parity test (max_abs_diff = 0)
make check         # Full build, contract tests, model check, and web bundle verification
```
