---
layout: project
title: "Hardening Ubuntu Server 24.04 LTS with CIS Benchmarks"
excerpt: "A comprehensive implementation of CIS Benchmark controls for Ubuntu Server 24.04 LTS, featuring automated hardening through Bash scripts and an idempotent Ansible role with Vault-encrypted secrets."
technologies: "Bash, Ansible, auditd, AppArmor, AIDE, nftables, PAM"
status: "Completed"
tags: 
  - Security
  - System Administration
  - Ubuntu
  - CIS Benchmarks
  - Ansible
  - Bash
  - Compliance
github_url: "https://github.com/xoelrdgz/hardening-project"
date: "2025-12-17"
terminal_title: xoelrdgz@github:~/projects/hardening_ubuntu
terminal_path: ~/projects/hardening_ubuntu
terminal_command: cat project.md
---

## Executive Summary

This project implements 23 security controls from the CIS Ubuntu Linux 24.04 LTS Benchmark v1.0.0, providing both standalone Bash scripts for manual execution and a production-ready Ansible role for automated deployment. The implementation addresses critical security domains including filesystem hardening, mandatory access control, kernel security, authentication policies, and comprehensive audit logging.

The solution is designed for enterprise environments where compliance, auditability, and operational safety are paramount. Key differentiators include Ansible Vault integration for secret management, handler-based reboot notifications instead of forced reboots, and pre-flight safety validations for dangerous operations like audit immutable mode.

---

## Project Scope

### CIS Controls Implemented

The following 23 controls from the CIS Benchmark are fully implemented:

| Section | Control ID | Description | Level |
|---------|------------|-------------|-------|
| Filesystem | 1.1.1.9 | Disable USB storage kernel module | L1 |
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
| Authentication | 5.4.1.4 | Enforce SHA512 password hashing | L1 |
| Authentication | 5.4.1.5 | Configure inactive password lock | L1 |
| Authentication | 5.4.2.1 | Ensure root is only UID 0 account | L1 |
| Logging | 6.1.3.4 | Configure rsyslog file permissions | L1 |
| Audit | 6.2.1.2 | Enable auditd service | L2 |
| Audit | 6.2.2.3 | Configure disk full action | L2 |
| Audit | 6.2.3.4 | Audit date/time modifications | L2 |
| Audit | 6.2.3.8 | Audit user/group modifications | L2 |
| Audit | 6.2.3.10 | Audit filesystem mounts | L2 |
| Audit | 6.2.3.17 | Audit chacl command usage | L2 |
| Audit | 6.2.3.20 | Make audit configuration immutable | L2 |
| Integrity | 6.3.1 | Install and configure AIDE | L1 |

### Exclusions

The following control categories are intentionally excluded from this implementation:

- **Network controls (Section 3.x)**: Firewall rules are environment-specific and require network architecture review
- **SSH hardening (Section 5.1.x)**: SSH configuration varies by access requirements and should be customized per deployment
- **Service management (Section 2.x)**: Service requirements depend on application workloads

---

## Architecture

### Bash Scripts

The `scripts/` directory contains 24 standalone Bash scripts designed for manual execution or integration into existing deployment pipelines:

```
scripts/
  00-cis-hardening-main.sh      # Orchestrator script
  01-disable-usb-storage.sh     # 1.1.1.9
  02-tmp-partition.sh           # 1.1.2.1.1
  03-tmp-noexec.sh              # 1.1.2.1.4
  04-devshm-noexec.sh           # 1.1.2.2.4
  05-apparmor-bootloader.sh     # 1.3.1.2
  06-apparmor-enforce.sh        # 1.3.1.4
  07-bootloader-password.sh     # 1.4.1
  08-bootloader-access.sh       # 1.4.2
  09-aslr-enabled.sh            # 1.5.1
  10-ptrace-scope.sh            # 1.5.2
  11-core-dumps.sh              # 1.5.3
  12-sha512-passwords.sh        # 5.4.1.4
  13-inactive-password-lock.sh  # 5.4.1.5
  14-root-uid-zero.sh           # 5.4.2.1
  15-rsyslog-permissions.sh     # 6.1.3.4
  16-auditd-enabled.sh          # 6.2.1.2
  17-audit-log-full.sh          # 6.2.2.3
  18-audit-datetime.sh          # 6.2.3.4
  19-audit-identity.sh          # 6.2.3.8
  20-audit-mounts.sh            # 6.2.3.10
  21-audit-chacl.sh             # 6.2.3.17
  22-audit-immutable.sh         # 6.2.3.20
  23-aide-installed.sh          # 6.3.1
```

Each script follows a consistent pattern:
- Pre-flight validation checks
- Backup of modified configuration files
- Idempotent remediation logic
- Verification of applied changes
- Detailed logging to `/var/log/cis-hardening/`

### Ansible Role

The `ansible/` directory contains a production-ready Ansible role with the following structure:

```
ansible/
  ansible.cfg
  requirements.yml
  site.yml
  inventories/
    production
  group_vars/
    all/
      main.yml
      vault.yml          # Encrypted with ansible-vault
    level2_servers.yml
  roles/
    cis_hardening/
      defaults/main.yml
      vars/
        level1.yml
        level2.yml
      tasks/
        main.yml
        section1_filesystem.yml
        section1_apparmor.yml
        section1_bootloader.yml
        section1_kernel.yml
        section5_authentication.yml
        section6_logging.yml
        section6_audit.yml
        section6_aide.yml
      handlers/main.yml
      templates/
        grub_40_custom.j2
        sysctl_hardening.conf.j2
        compliance_report.j2
        audit_rules/
          50-time-change.rules.j2
          50-identity.rules.j2
          50-mounts.rules.j2
          50-perm_chng.rules.j2
          99-finalize.rules.j2
      meta/main.yml
```

---

## Design Principles

### True Idempotency

The Ansible role prioritizes native modules over shell commands to ensure true idempotency:

| Operation | Module Used | Alternative Avoided |
|-----------|-------------|---------------------|
| Mount configuration | `ansible.posix.mount` | `shell: echo >> /etc/fstab` |
| Kernel parameters | `ansible.posix.sysctl` | `shell: sysctl -w` |
| PAM limits | `community.general.pam_limits` | `shell: echo >> limits.conf` |
| Kernel modules | `community.general.modprobe` | `shell: modprobe -r` |
| Service management | `ansible.builtin.systemd` | `shell: systemctl` |

This approach ensures that running the playbook multiple times produces consistent results without unintended side effects.

### Secret Management

Control 1.4.1 (GRUB bootloader password) requires storing a password hash. The implementation uses Ansible Vault to encrypt this sensitive data:

```yaml
# group_vars/all/vault.yml (encrypted)
cis_grub_password_hash: "grub.pbkdf2.sha512.600000.ABC123..."
```

The hash is generated using:
```bash
grub-mkpasswd-pbkdf2 --iteration-count=600000
```

This approach eliminates interactive password prompts, making the solution compatible with CI/CD pipelines and automated deployments.

### Level-Based Profiles

The role supports both CIS Level 1 and Level 2 profiles through separate variable files:

**Level 1** (default): Practical security settings suitable for most environments
- Audit rules without immutable flag
- AppArmor in complain mode for unconfined processes

**Level 2**: Enhanced security for high-risk environments
- Immutable audit configuration (requires reboot to modify)
- All AppArmor profiles in enforce mode
- More restrictive ptrace scope

Profile selection is controlled via inventory groups or command-line variables:
```bash
ansible-playbook site.yml -e "cis_level=2"
```

### Handler-Based Reboot Notifications

The role never forces an automatic reboot. Instead, it uses handlers to:
1. Set a fact indicating reboot is required
2. Create a marker file at `/var/run/reboot-required`
3. Display a notification in the playbook output

This allows operators to schedule reboots during maintenance windows rather than experiencing unexpected downtime.

---

## Critical Safety Measures

### Control 1.4.1: GRUB Password

**Risk**: Interactive password prompts break CI/CD pipelines.

**Mitigation**: Pre-generated password hashes stored in Ansible Vault. The hash is generated once on a secure workstation and deployed without interactive input.

### Control 6.2.3.20: Audit Immutable Mode

**Risk**: Enabling audit immutable mode (`-e 2`) locks the audit configuration until the next reboot. If audit rules generate excessive logging that fills the disk, recovery requires booting from rescue media.

**Mitigation**: The role implements pre-flight safety checks before enabling immutable mode:

1. **Disk space validation**: Ensures `/var/log/audit` has at least 20% free space
2. **Rule count validation**: Verifies sufficient audit rules are loaded before locking
3. **Explicit opt-in**: Immutable mode is disabled by default and only enabled for Level 2 profiles
4. **Clear documentation**: Templates include prominent warnings about operational impact

```yaml
# Safety check variables
cis_audit_immutable: false              # Default: disabled
cis_audit_immutable_safety_checks: true # Validate before enabling
cis_audit_min_disk_free_percent: 20     # Minimum free space required
```

---

## Implementation Details

### Filesystem Hardening

The filesystem controls focus on reducing the attack surface through kernel module restrictions and mount options:

**USB Storage Disable (1.1.1.9)**
- Creates `/etc/modprobe.d/usb-storage.conf` with `install usb-storage /bin/false`
- Adds module to blacklist
- Unloads module if currently loaded
- Updates initramfs to persist across reboots

**Partition Hardening (1.1.2.x)**
- Configures `/tmp` as tmpfs with `nosuid,nodev,noexec` options
- Applies `noexec` to `/dev/shm` to prevent execution from shared memory
- Uses `ansible.posix.mount` module for proper fstab management

### Mandatory Access Control

**AppArmor Configuration (1.3.1.x)**
- Ensures `apparmor=1 security=apparmor` parameters in GRUB configuration
- For Level 2, enforces all loaded AppArmor profiles using `aa-enforce`
- Validates no unconfined processes remain after enforcement

### Kernel Hardening

**ASLR (1.5.1)**
- Sets `kernel.randomize_va_space = 2` for full randomization
- Applied via sysctl configuration file for persistence

**ptrace Restriction (1.5.2)**
- Sets `kernel.yama.ptrace_scope = 1` (restricted) for Level 1
- Sets `kernel.yama.ptrace_scope = 2` (admin-only) for Level 2

**Core Dump Prevention (1.5.3)**
- Configures hard limit via `/etc/security/limits.d/`
- Sets `fs.suid_dumpable = 0` to prevent SUID program core dumps

### Audit Framework

The audit configuration implements comprehensive monitoring of security-relevant events:

**Audit Rules**
- Time modification events (adjtimex, settimeofday, clock_settime)
- User/group modification (/etc/passwd, /etc/shadow, /etc/group)
- Filesystem mount operations
- Permission change commands (chacl)

**Audit Daemon Configuration**
- `disk_full_action = halt`: System halts when audit logs fill disk
- `disk_error_action = halt`: System halts on audit write errors

These settings ensure audit trail integrity in high-security environments where unlogged events are unacceptable.

### File Integrity Monitoring

**AIDE Installation (6.3.1)**
- Installs `aide` and `aide-common` packages
- Initializes baseline database
- Configures daily integrity checks via cron

---

## Usage

### Bash Scripts

```bash
# Execute all controls
sudo ./scripts/00-cis-hardening-main.sh

# Execute individual controls
sudo ./scripts/09-aslr-enabled.sh

# Review logs
cat /var/log/cis-hardening/hardening-$(date +%Y%m%d).log
```

### Ansible Playbook

```bash
cd ansible

# Install dependencies
ansible-galaxy collection install -r requirements.yml

# Dry run (audit mode)
ansible-playbook site.yml --check --diff --ask-vault-pass

# Apply Level 1 hardening
ansible-playbook site.yml --ask-vault-pass

# Apply Level 2 hardening
ansible-playbook site.yml -e "cis_level=2" --ask-vault-pass

# Target specific controls
ansible-playbook site.yml --tags "filesystem,kernel" --ask-vault-pass
```

---

## Validation

After applying hardening controls, validate the implementation:

```bash
# Verify ASLR
sysctl kernel.randomize_va_space
# Expected: kernel.randomize_va_space = 2

# Verify auditd
systemctl is-enabled auditd && systemctl is-active auditd
# Expected: enabled, active

# Verify audit rules
auditctl -l | wc -l
# Expected: 15+ rules

# Verify AppArmor
aa-status | grep -E "profiles|processes"
# Expected: All profiles in enforce mode

# Verify mount options
findmnt /tmp -o OPTIONS | grep noexec
# Expected: noexec present in options

# Verify GRUB password
grep "^set superusers" /boot/grub/grub.cfg
# Expected: set superusers="grubadmin"
```

---

## References

- [CIS Ubuntu Linux 24.04 LTS Benchmark v1.0.0](https://www.cisecurity.org/benchmark/ubuntu_linux)
- [Ansible Documentation](https://docs.ansible.com/)
- [Ubuntu Security Guide](https://ubuntu.com/security)
- [NIST SP 800-123: Guide to General Server Security](https://csrc.nist.gov/publications/detail/sp/800-123/final)
