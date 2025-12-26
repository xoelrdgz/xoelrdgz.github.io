---
layout: project
title: "Zlatoust C2 Framework"
excerpt: "A long-term project aimed at building a custom Command & Control framework for Red Team operations. The goal is to explore advanced EDR evasion techniques, memory safety with Rust, and high-performance networking with Go."
technologies: "Rust, Go, Protocol Buffers, Docker, Nginx, X25519, AES-256-GCM"
status: "In Development"
featured: true
tags: 
  - Security
  - Offensive Security
  - Red Team
  - Rust
  - Go
  - Malware Development
  - C2 Framework
github_url: "https://github.com/xoelrdgz/zlatoust"
date: 2025-12-25
terminal_title: xoelrdgz@github:~/projects/zlatoust
terminal_path: ~/projects/zlatoust
terminal_command: cat README.md
---

## Project Overview

Zlatoust is a project focused on learning the architecture and implementation of Command & Control (C2) frameworks. Named after one of the codenames for "The Thing" (the Soviet espionage device), the ultimate goal is to build a system that operates covertly and securely.

This project serves as a roadmap for mastering full-stack offensive security engineering: low-level Windows internals, high-performance concurrent servers, and secure protocol design.

## Architecture

The planned framework consists of three main components:

| Component | Codename | Technology | Purpose |
|-----------|----------|------------|---------|
| **Implant** | Resonator | Rust | Memory-safe agent with EDR evasion capabilities |
| **Team Server** | Theremin | Go | High-concurrency C2 server managing sessions |
| **Protocol** | Membrane | Protobuf | Compact binary serialization with end-to-end encryption |

## Current Development Phase

I am currently in the research and learning phase. My focus is on:

- Mastering Rust for low-level systems programming.
- Understanding Windows Internals and how EDRs detect malicious activity.
- Learning Go for building scalable backend services.
- Studying cryptographic protocols for secure communication.

## Legal Disclaimer

> **WARNING**: This project is developed exclusively for educational purposes and authorized security research. The author does not condone, promote, or authorize the use of this code on systems without explicit written permission from the owner. Misuse of this software may violate local, national, and international laws regarding unauthorized access to computer systems. The user assumes all legal responsibility for any use of this code.
