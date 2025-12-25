---
layout: project
title: "Zlatoust C2 Framework"
excerpt: "Custom Command & Control framework for Red Team operations. Designed to evade modern EDR solutions through advanced techniques including indirect syscalls, API hashing, and TLS impersonation. Built with Rust (implant) and Go (team server) using Protocol Buffers for secure communication."
technologies: "Rust, Go, Protocol Buffers, Docker, Nginx, X25519, AES-256-GCM"
status: "In Development"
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

Zlatoust is a custom Command & Control (C2) framework designed for professional Red Team operations. Named after one of the codenames for "The Thing" (the Soviet espionage device), Zlatoust is built to operate covertly, transmitting critical information without detection.

This project demonstrates full-stack offensive security engineering capabilities: low-level Windows internals, high-performance concurrent servers, and secure protocol design.

## Architecture

The framework consists of three main components:

| Component | Codename | Technology | Purpose |
|-----------|----------|------------|---------|
| **Implant** | Resonator | Rust | Memory-safe agent with EDR evasion capabilities |
| **Team Server** | Theremin | Go | High-concurrency C2 server managing thousands of sessions |
| **Protocol** | Membrane | Protobuf | Compact binary serialization with end-to-end encryption |

## Current Development Phase

### Phase 1: Protocol Design (Current)

Defining the communication protocol between Resonator and Theremin using Protocol Buffers:

```protobuf
syntax = "proto3";
package zlatoust.membrane;

message Beacon {
  string agent_id = 1;
  string hostname = 2;
  string username = 3;
  int64 timestamp = 4;
}

message Task {
  string task_id = 1;
  enum CommandType {
    SLEEP = 0;
    EXEC_SHELL = 1;
    UPLOAD = 2;
  }
  CommandType type = 2;
  bytes payload = 3;
}

message Response {
  string task_id = 1;
  bool success = 2;
  bytes output = 3;
}
```

### Phase 2: Theremin Core (Planned)

- TCP/HTTP listener implementation
- Session management with `sync.RWMutex`
- Cryptographic handshake (X25519 + AES-256-GCM)
- Task queue system

### Phase 3: Resonator Core (Planned)

- Minimal dependencies Rust project
- TLS impersonation (JA3 fingerprint matching)
- Cryptographic layer integration
- Beacon polling with jitter algorithm

### Phase 4: Evasion Techniques (Planned)

- API hashing (DJB2/FNV-1a)
- Indirect syscalls with Hell's Gate
- Call stack spoofing
- Sleep mask techniques

## Technical Approach

### Evasion Strategy

Modern EDR solutions have evolved to detect public C2 frameworks. Zlatoust addresses this through:

| Technique | Purpose |
|-----------|---------|
| **API Hashing** | Avoid suspicious imports in IAT |
| **Indirect Syscalls** | Bypass userland hooks in ntdll.dll |
| **Stack Spoofing** | Pass RIP sanity checks |
| **TLS Impersonation** | Match legitimate browser JA3 fingerprints |
| **Working Hours Evasion** | Beacon only during business hours |

### Cryptographic Design

End-to-end encryption between Resonator and Theremin:

1. **Key Exchange**: X25519 ECDH for Perfect Forward Secrecy
2. **Key Derivation**: HKDF-SHA256 for session keys
3. **Transport**: AES-256-GCM (authenticated encryption)

Using audited libraries only (`ring`, `x25519-dalek`) - no custom crypto implementations.

### Infrastructure

Smart redirector architecture using Nginx:

- User-Agent filtering
- JA3/JA3S fingerprint validation
- Decoy pages for non-matching traffic
- Containerized deployment with Docker

## Project Structure

```
zlatoust/
├── README.md
├── LICENSE
├── docker-compose.yml
│
├── membrane/                    # Protocol definitions
│   └── membrane.proto
│
├── theremin/                    # Team Server (Go)
│   ├── cmd/
│   ├── internal/
│   │   ├── session/
│   │   ├── crypto/
│   │   └── listener/
│   └── go.mod
│
├── resonator/                   # Implant (Rust)
│   ├── src/
│   │   ├── evasion/
│   │   ├── crypto/
│   │   └── transport/
│   └── Cargo.toml
│
└── infrastructure/
    └── nginx/
        └── redirector.conf
```

## Development Roadmap

| Milestone | Status | Target |
|-----------|--------|--------|
| Protocol schema definition | In Progress | Week 1 |
| Theremin basic listener | Pending | Week 2 |
| Resonator HTTP client | Pending | Week 3 |
| Cryptographic layer | Pending | Week 4 |
| API hashing module | Pending | Week 5 |
| Indirect syscalls | Pending | Week 6 |
| Integration testing | Pending | Week 7 |
| Evasion validation | Pending | Week 8 |

## Legal Disclaimer

> **WARNING**: This project is developed exclusively for educational purposes and authorized security research. The author does not condone, promote, or authorize the use of this code on systems without explicit written permission from the owner. Misuse of this software may violate local, national, and international laws regarding unauthorized access to computer systems. The user assumes all legal responsibility for any use of this code.

## References

- CIS Red Canary Threat Detection Report - C2 Frameworks
- Bishop Fox - Rust for Malware Development
- MITRE ATT&CK - Command and Control Techniques
- Antisyphon Training - Building a C2 Framework in Go

