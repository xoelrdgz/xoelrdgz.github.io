---
layout: project
title: "Hardening Ubuntu Server 24.04 LTS with CIS Benchmarks"
excerpt: "A comprehensive security hardening solution implementing 30+ CIS Benchmark controls, integrated Lynis auditing, automated security tools installation, and enterprise-grade nftables firewall configuration through Bash scripts and an idempotent Ansible role."
technologies: "Bash, Ansible, Lynis, auditd, AppArmor, AIDE, nftables, Fail2Ban, rkhunter, PAM"
status: "Completed"
tags: 
  - Security
  - System Administration
  - Ubuntu
  - CIS Benchmarks
  - Ansible
  - Bash
  - Compliance
  - Lynis
  - Firewall
github_url: "https://github.com/xoelrdgz/hardening-project"
date: "2025-12-25"
terminal_title: xoelrdgz@github:~/projects/hardening_ubuntu
terminal_path: ~/projects/hardening_ubuntu
terminal_command: cat project.md
---

## Executive Summary

This project implements a complete security hardening solution for Ubuntu Server 24.04 LTS, combining CIS Benchmark controls with Lynis security auditing and comprehensive security tooling. The solution provides both standalone Bash scripts for manual execution and a production-ready Ansible role for automated deployment at scale.

Key features include:
- **30+ CIS Controls** across 6 security domains
- **Lynis Integration** with automated scoring and improvement recommendations
- **Security Tools Suite** including AIDE, rkhunter, chkrootkit, and Fail2Ban
- **Enterprise nftables Firewall** with SSH rate limiting and default-deny policy
- **Complete Workflow Automation** from initial analysis to final reporting

The solution achieves Lynis hardening scores of 80-90 (from a baseline of 50-60), demonstrating significant security posture improvement.

---

## Project Scope

### Security Domains Covered

| Domain | Description | Controls |
|--------|-------------|----------|
| Filesystem | USB storage, mount options, unused filesystems | 5 |
| Mandatory Access Control | AppArmor configuration and enforcement | 2 |
| Bootloader | GRUB password protection and permissions | 2 |
| Kernel | ASLR, ptrace scope, core dumps, memory protection | 3 |
| Services | Unnecessary service removal and configuration | 3 |
| Network | IP forwarding, ICMP, SYN cookies, protocol disabling | 8 |
| Firewall | nftables with default deny, rate limiting | 4 |
| SSH | Ciphers, MACs, authentication hardening | 6 |
| Authentication | Password policies, PAM, sudo configuration | 8 |
| Auditing | auditd rules and configuration | 6 |
| File Integrity | AIDE and debsums verification | 2 |

### CIS Controls Implemented

| Section | Control ID | Description | Level |
|---------|------------|-------------|-------|
| Filesystem | 1.1.1.9 | Disable USB storage kernel module | L1 |
| Filesystem | 1.1.1.10 | Disable unused filesystems | L1 |
| Filesystem | 1.1.2.1.1 | Configure /tmp as separate partition | L1 |
| Filesystem | 1.1.2.1.4 | Set noexec option on /tmp | L1 |
| Filesystem | 1.1.2.2.4 | Set noexec option on /dev/shm | L1 |
| AppArmor | 1.3.1.2 | Enable AppArmor in bootloader | L1 |
| AppArmor | 1.3.1.4 | Enforce all AppArmor profiles | L2 |
| Bootloader | 1.4.1 | Set bootloader password | L1 |
| Bootloader | 1.4.2 | Restrict bootloader config permissions | L1 |
| Kernel | 1.5.1 | Enable ASLR | L1 |
| Kernel | 1.5.2 | Restrict ptrace scope | L1 |
| Kernel | 1.5.3 | Restrict core dumps | L1 |
| Services | 2.1.1 | Disable autofs service | L1 |
| Services | 2.1.21 | Configure MTA for local-only mode | L1 |
| Services | 2.2.4 | Remove telnet client | L1 |
| Network | 3.1.2 | Disable wireless interfaces | L1 |
| Network | 3.3.1 | Disable IP forwarding | L1 |
| Network | 3.3.2 | Disable packet redirect sending | L1 |
| Network | 3.3.3 | Reject ICMP redirects | L1 |
| Network | 3.3.4 | Ignore broadcast ICMP | L1 |
| Network | 3.3.5 | Reject secure ICMP redirects | L1 |
| Network | 3.3.9 | Log suspicious packets | L1 |
| Network | 3.3.10 | Enable TCP SYN cookies | L1 |
| Firewall | 3.5.x | Configure nftables firewall | L1 |
| SSH | 5.1.x | SSH server hardening | L1 |
| Sudo | 5.2.x | Sudo configuration | L1 |
| PAM | 5.3.x | PAM password policies | L1 |
| Auth | 5.4.1.4 | Enforce SHA512 password hashing | L1 |
| Auth | 5.4.1.5 | Configure inactive password lock | L1 |
| Auth | 5.4.2.1 | Ensure root is only UID 0 account | L1 |
| Logging | 6.1.3.4 | Configure rsyslog file permissions | L1 |
| Audit | 6.2.1.2 | Enable auditd service | L2 |
| Audit | 6.2.2.3 | Configure disk full action | L2 |
| Audit | 6.2.3.x | Comprehensive audit rules | L2 |
| Audit | 6.2.3.20 | Make audit configuration immutable | L2 |
| Integrity | 6.3.1 | Install and configure AIDE | L1 |

---

## Architecture

### Hardening Workflow

The solution implements a six-phase hardening workflow:

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  1. Initial     │────▶│  2. Install     │────▶│  3. Apply CIS   │
│    Analysis     │     │    Tools        │     │    Controls     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                        │
┌─────────────────┐     ┌─────────────────┐     ┌───────▼─────────┐
│  6. Generate    │◀────│  5. Configure   │◀────│  4. Lynis       │
│    Report       │     │    Firewall     │     │  Improvements   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### Bash Scripts

The `scripts/` directory contains 40+ standalone Bash scripts:

```
scripts/
├── 00-cis-hardening-main.sh      # Main orchestrator
├── 01-33-*.sh                    # Individual CIS controls
├── 40-install-security-tools.sh  # Security tools installer
├── 41-lynis-improvements.sh      # Lynis score improvements
├── 42-configure-nftables.sh      # Hardened firewall configuration
└── cis-analyze.sh                # Security analysis with Lynis
```

Each script follows a consistent pattern:
- Pre-flight validation checks
- Backup of modified configuration files
- Idempotent remediation logic
- Verification of applied changes
- Detailed logging to `/var/log/cis-hardening/`

### Ansible Role

The `ansible/` directory contains a production-ready role:

```
ansible/
├── site.yml                      # Main playbook
├── ansible.cfg                   # Configuration
├── requirements.yml              # Collection dependencies
├── group_vars/
│   └── all/
│       ├── main.yml              # Global variables
│       └── vault.yml             # Encrypted secrets
└── roles/
    └── cis_hardening/
        ├── defaults/main.yml     # Default variables
        ├── handlers/main.yml     # Service handlers
        ├── tasks/
        │   ├── section0_security_tools.yml
        │   ├── section0_lynis_improvements.yml
        │   └── section1-6_*.yml  # CIS sections
        ├── templates/
        │   ├── nftables.conf.j2
        │   ├── fail2ban_jail.local.j2
        │   └── sshd_cis.conf.j2
        └── vars/
            ├── level1.yml        # Level 1 profile
            └── level2.yml        # Level 2 profile
```

---

## Design Principles

### True Idempotency

The Ansible role prioritizes native modules over shell commands:

| Operation | Module Used | Alternative Avoided |
|-----------|-------------|---------------------|
| Mount configuration | `ansible.posix.mount` | `shell: echo >> /etc/fstab` |
| Kernel parameters | `ansible.posix.sysctl` | `shell: sysctl -w` |
| PAM limits | `community.general.pam_limits` | `shell: echo >> limits.conf` |
| Service management | `ansible.builtin.systemd` | `shell: systemctl` |
| Package installation | `ansible.builtin.apt` | `shell: apt-get` |

### Secret Management

Control 1.4.1 (GRUB bootloader password) uses Ansible Vault for encryption:

```yaml
# group_vars/all/vault.yml (encrypted)
cis_grub_password_hash: "grub.pbkdf2.sha512.600000.ABC123..."
```

This eliminates interactive password prompts, enabling CI/CD pipeline compatibility.

### Level-Based Profiles

The role supports both CIS Level 1 and Level 2 profiles:

**Level 1** (default): Practical security for most environments
- Audit rules without immutable flag
- AppArmor in complain mode for unconfined processes

**Level 2**: Enhanced security for high-risk environments
- Immutable audit configuration (requires reboot to modify)
- All AppArmor profiles in enforce mode
- Compiler removal option

---

## Security Tools Integration

### Installed Security Tools

| Tool | Purpose | Configuration |
|------|---------|---------------|
| **Lynis** | Security auditing and scoring | Automated scans with report generation |
| **AIDE** | File integrity monitoring | Daily cron checks, database initialization |
| **rkhunter** | Rootkit detection | Daily scans, automatic updates |
| **chkrootkit** | Rootkit verification | Daily verification runs |
| **Fail2Ban** | Intrusion prevention | SSH protection with rate limiting |
| **auditd** | System auditing | Comprehensive audit rules |
| **debsums** | Package verification | Weekly integrity checks |
| **nftables** | Firewall | Default-deny with rate limiting |

### Lynis Score Improvements

The solution implements additional hardening beyond CIS:

| Category | Improvements |
|----------|-------------|
| Kernel | `dmesg_restrict`, `kptr_restrict`, `sysrq` disabled |
| Network | DCCP, SCTP, RDS, TIPC protocols disabled |
| Permissions | Secure cron directories, restrictive UMASK |
| Services | Disable avahi, cups, bluetooth |
| Shell | 15-minute timeout, security banners |

**Expected Lynis Scores:**

| Phase | Score Range |
|-------|-------------|
| Initial (default Ubuntu) | 50-60 |
| After CIS controls | 70-75 |
| After Lynis improvements | 80-85 |
| With compiler removal | 85-90 |

---

## nftables Firewall Configuration

The firewall implements a hardened configuration:

### Features

- **Default-Deny Policy**: All incoming traffic blocked by default
- **Stateful Filtering**: Established/related connections allowed
- **SSH Rate Limiting**: 4 connections/minute per source IP (anti-brute-force)
- **ICMP Control**: Essential ICMP types only
- **IPv6 Blocking**: Optional IPv6 traffic blocking
- **Logging**: Rate-limited logging of dropped packets

### Configuration Example

```nft
table inet filter {
    set ssh_limit {
        type ipv4_addr
        size 65535
        flags dynamic,timeout
        timeout 1m
    }

    chain input {
        type filter hook input priority 0; policy drop;
        
        ct state established,related accept
        ct state invalid drop
        iif "lo" accept
        
        # SSH with rate limiting
        tcp dport 22 ct state new add @ssh_limit { 
            ip saddr limit rate 4/minute burst 8 packets 
        } accept
        tcp dport 22 ct state new drop
        
        counter drop
    }
}
```

---

## Usage

### Full Automated Workflow

```bash
# Run complete hardening with all features
sudo ./scripts/00-cis-hardening-main.sh full

# With custom firewall ports
sudo ./scripts/00-cis-hardening-main.sh full --ssh-port 22 --tcp-ports 80,443
```

### Step-by-Step Execution

```bash
# Phase 1: Initial analysis with Lynis
sudo ./scripts/00-cis-hardening-main.sh analyze --phase initial

# Phase 2: Install security tools
sudo ./scripts/00-cis-hardening-main.sh tools

# Phase 3: Apply CIS controls
sudo ./scripts/00-cis-hardening-main.sh harden

# Phase 4: Lynis improvements
sudo ./scripts/00-cis-hardening-main.sh lynis-improve

# Phase 5: Configure firewall
sudo ./scripts/00-cis-hardening-main.sh firewall

# Phase 6: Generate report
sudo ./scripts/00-cis-hardening-main.sh analyze --phase post
sudo ./scripts/00-cis-hardening-main.sh report
```

### Ansible Deployment

```bash
cd ansible

# Install dependencies
ansible-galaxy collection install -r requirements.yml

# Dry run (check mode)
ansible-playbook site.yml --check --diff --ask-vault-pass

# Apply Level 1 hardening
ansible-playbook site.yml --ask-vault-pass

# Apply Level 2 hardening
ansible-playbook site.yml -e "cis_level=2" --ask-vault-pass

# Install security tools only
ansible-playbook site.yml --tags "security_tools" --ask-vault-pass
```

---

## Validation

After applying hardening controls:

```bash
# Run Lynis audit
sudo lynis audit system

# Verify sysctl settings
sysctl kernel.randomize_va_space    # Expected: 2
sysctl net.ipv4.ip_forward          # Expected: 0
sysctl net.ipv4.tcp_syncookies      # Expected: 1

# Verify security services
systemctl is-enabled auditd fail2ban nftables

# Verify firewall
nft list ruleset

# Verify file integrity tools
aide --check
rkhunter --check

# Verify AppArmor
aa-status | grep -E "profiles|processes"

# Verify mount options
findmnt /tmp -o OPTIONS | grep noexec
```

---

## Technical Highlights

### Challenges Solved

1. **Interactive Password Prompts**: Eliminated through Ansible Vault integration
2. **Audit Immutable Safety**: Pre-flight validation before enabling
3. **Firewall Lockouts**: SSH rate limiting without blocking legitimate access
4. **Lynis Score Optimization**: Systematic approach to improving scores
5. **Idempotent Operations**: Native Ansible modules for consistent results

### Key Learnings

- Enterprise security hardening requires systematic, auditable approaches
- Automation with proper safeguards prevents operational incidents
- Security tools integration provides defense-in-depth
- Lynis scoring provides measurable security improvement metrics
- Handler-based notifications allow controlled maintenance windows

---

## References

- [CIS Ubuntu Linux 24.04 LTS Benchmark v1.0.0](https://www.cisecurity.org/benchmark/ubuntu_linux)
- [Lynis Security Auditing Tool](https://cisofy.com/lynis/)
- [Ansible Documentation](https://docs.ansible.com/)
- [Ubuntu Security Guide](https://ubuntu.com/security)
- [NIST SP 800-123: Guide to General Server Security](https://csrc.nist.gov/publications/detail/sp/800-123/final)
- [NIST SP 800-53: Security and Privacy Controls](https://csrc.nist.gov/publications/detail/sp/800-53/rev-5/final)
