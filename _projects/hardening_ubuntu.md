---
layout: project
title: "Ubuntu Server CIS Hardening"
description: "CIS hardening for Ubuntu 24.04 LTS: 33 Bash controls, idempotent Ansible role, nftables, auditd, Vault GRUB. Lynis: 62 → 84."
excerpt: "Dual-path Ubuntu Server 24.04 LTS hardening workflow implementing CIS Benchmark controls across 33 audit/remediate Bash scripts, an idempotent Ansible role (19 task files, 15 Jinja2 templates), nftables SSH rate limiting, auditd immutability gates, and before/after Lynis telemetry (62 → 84)."
technologies: "Bash, Ansible, Ansible Vault, Lynis, auditd, AppArmor, AIDE, nftables, Fail2Ban, OpenSSH, PAM, rkhunter, chkrootkit, debsums"
status: "Completed"
tags:
  - Security
  - Defensive
  - Linux
  - Automation
github_url: "https://github.com/xoelrdgz/hardening-project"
date: 2025-12-20
---

## Overview

If you simply run some (presumably) opaque one-shot script to "harden" a Linux box, you won't be able to tell what it changed, whether your system has gone out of compliance, and you won't know how to return SSH (or `sudo`, or whatever) to a working state. The **Ubuntu Server CIS Hardening** (docs in the `v1.0.0` repo; `v2.0.0` actually ships the main orchestrators) project takes a different approach for applying the CIS Benchmark to **Ubuntu Server 24.04 LTS (Noble Numbat)**. It's split into six phases, all evidence-based:

1. Gather up the initial state of your system and do a Lynis audit (`initial_logs/`).
2. Install various defensive, integrity-checking and auditing tools.
3. Apply CIS Benchmark Section 1-6 fixes.
4. Apply some additional fixes discovered by Lynis - kernel settings, protocols used, permissions and banners.
5. Enforce a default-deny `nftables` firewall with some rate limiting on SSH per IP.
6. Gather up the results and produce a compliance report (`hardening_logs/`).

Each of these steps is provided as a modular Bash script to run in your lab and verify with `--audit` or `--remediate` and as an idempotent Ansible role (`roles/cis_hardening`), complete with Level 1/Level 2 profiles, native modules, reboot handling and use of Ansible Vault for secrets.

## Measured Baseline vs. Hardened Host

The two snapshots described in the files linked here - [`docs/initial_state_report.md`](https://github.com/xoelrdgz/hardening-project/blob/main/docs/initial_state_report.md) (taken at `11:20 UTC`) and [`docs/hardening_results_report.md`](https://github.com/xoelrdgz/hardening-project/blob/main/docs/hardening_results_report.md) (taken at `14:50 UTC`) - were both taken on **December 25, 2025**, on the same VMware VM.

The VM runs:

- OS: Ubuntu 24.04.3 LTS (Noble Numbat)
- Kernel: 6.8.0-90-generic
- Architecture: x86-64

It has:

- 2 vCPUs (AMD Ryzen 5 5500U)
- 1.9 GiB of RAM
- 9.8 GB root filesystem (49% used)

As a baseline, it has the network interface `ens33` (with IP `192.168.x.x/24`, provided via DHCP) and `lo` up. It listens on `22/TCP` (via sshd, on `0.0.0.0` and `[::]`), `25/TCP` (via Postfix, only on loopback), `53/UDP` and `53/TCP` (via systemd-resolved's stub resolver), and `68/UDP` (for DHCP).

Already in place on the baseline VM are:

- nftables (default drop)
- auditd
- rsyslog
- AppArmor (with 112 policies in enforcing mode)
- usb-storage disabled
- tmpfs mounts (noexec,nosuid,nodev) on /tmp (2G) and /dev/shm

### Lynis & Host Posture Delta

| Metric | Initial (`11:20 UTC`) | Post-Hardening (`14:50 UTC`) | Delta |
| --- | ---: | ---: | ---: |
| Lynis Hardening Index | `62 / 100` | `84 / 100` | `+22` |
| Lynis Tests Performed | `265` | `268` | `+3` |
| Lynis Warnings | `2` | `2` | `0` |
| Lynis Suggestions | `35` | `23` | `-12` |
| AppArmor Profiles (Enforce / Complain / Unconfined) | `112 / 0 / 7` | `119 / 0 / 0` | `+7` enforced, `-7` unconfined |
| Newly Installed Security Tools | `0` | `7` | `+7` |
| Session Timeout (`TMOUT`) / `UMASK` (`login.defs`) | `NONE` / Suggestion | `900 s` / `027` | Remediated |
| Legal Banners (`/etc/issue`, `/etc/issue.net`) | `WEAK` | `OK` | Remediated |
| Cron Paths (`/etc/crontab`, `/etc/cron.*`) | Suggestion | `OK` (`0600` / `0700`) | Remediated |

Seven more tools were added during the VM run: `fail2ban` (using `nftables` to ban), `chkrootkit`, `rkhunter`, `libpam-tmpdir`, `apt-listchanges`, `debsums` (set up with weekly cron check), and `AIDE` (with initialized database). The others (`lynis`, `auditd`, `rsyslog`, `AppArmor`, `nftables`) were already in the baseline image. The scores achieved depend on the starting image and what packages are installed, and which profile is used; treat `62 → 84` as the measured result from this VM.

### Kernel `sysctl` Changes Captured on the Target Host

| Parameter | Before | After | CIS Control |
| --- | ---: | ---: | --- |
| `kernel.yama.ptrace_scope` | `1` | `2` | `1.5.2` |
| `net.ipv4.conf.all.log_martians` | `0` | `1` | `3.3.9` |
| `net.ipv4.conf.default.log_martians` | `0` | `1` | `3.3.9` |
| `net.ipv4.conf.all.secure_redirects` | `1` | `0` | `3.3.5` |
| `net.ipv4.conf.default.accept_source_route` | `1` | `0` | `3.3.x` |
| `net.ipv4.tcp_rfc1337` | `0` | `1` | - |
| `kernel.kptr_restrict` | `1` | `2` | - |
| `kernel.sysrq` | `176` | `0` | - |
| `fs.protected_fifos` | `1` | `2` | - |
| `net.ipv6.conf.all.accept_ra` | `1` | `0` | - |
| `net.ipv6.conf.default.accept_ra` | `1` | `0` | - |
| `kernel.unprivileged_bpf_disabled` | `2` | `1` | - |
| `kernel.perf_event_paranoid` | `4` | `3` | - |

The final two lines represent a simple static-template tradeoff. Ubuntu's default kernel boots with `unprivileged_bpf_disabled=2` and `perf_event_paranoid=4` (instead of the generic defaults `1` and `3` from `99-lynis-hardening.conf` described in *Operational Tradeoffs*). Many others are already set to compliant values at boot time, such as `kernel.randomize_va_space=2`, `fs.suid_dumpable=0`, `net.ipv4.ip_forward=0`, `net.ipv4.tcp_syncookies=1`, `net.ipv4.icmp_echo_ignore_broadcasts=1`, and IPv4/IPv6 `send_redirects` and `accept_redirects` all set to `0`.

## Control Surface & Defense-in-Depth Matrix

| Domain | CIS IDs | Concrete Mechanisms in Repo | Key Files / Templates |
| --- | --- | --- | --- |
| **Filesystems & Mounts** | `1.1.1.9`, `1.1.1.10`, `1.1.2.1.1`, `1.1.2.1.4`, `1.1.2.2.4` | Disables/blacklists `usb-storage` (`install … /bin/false`, `blacklist`, `modprobe` unload) and 7 unused filesystems (`cramfs`, `freevxfs`, `hfs`, `hfsplus`, `jffs2`, `squashfs`, `udf`). Unmasks `tmp.mount`; mounts `/tmp` (`size=2G` `tmpfs` fallback when LVM lacks `> 100 MB` free) and `/dev/shm` with `defaults,rw,nosuid,nodev,noexec,relatime`. | `section1_filesystem.yml`, `scripts/01`–`04`, `33-disable-unused-filesystems.sh` |
| **Banners & Shell** | `1.6.1.4`–`1.6.1.6` | Templates `/etc/motd`, `/etc/issue`, and `/etc/issue.net` (`0644 root:root`); removes execute bit (Bash) or sets `0644` (Ansible) on `10-help-text` and `50-motd-news`; sets `readonly TMOUT=900` in `/etc/profile.d/timeout.sh`. | `section1_banners.yml`, `motd.j2`, `issue.j2`, `issue.net.j2` |
| **MAC (AppArmor)** | `1.3.1.2`, `1.3.1.4` (L2) | Ensures `apparmor` + `apparmor-utils` are installed and enabled, injects `apparmor=1 security=apparmor` into `GRUB_CMDLINE_LINUX`, and moves profiles in `/etc/apparmor.d` (excluding `abstractions`, `disable`, `force-complain`, `local`, `tunables`, `lxc`, `*.dpkg-*`) to enforce mode via `aa-enforce`. | `section1_apparmor.yml`, `05-apparmor-bootloader.sh`, `06-apparmor-enforce.sh` |
| **Bootloader (GRUB)** | `1.4.1`, `1.4.2` | Configures `set superusers="grubadmin"` and `password_pbkdf2` (`grub-mkpasswd-pbkdf2 --iteration-count=600000`) in `/etc/grub.d/40_custom` (`0755`), validates hash prefix `^grub\.pbkdf2\.`, and locks `/boot/grub/grub.cfg` to `0600 root:root`. | `section1_bootloader.yml`, `grub_40_custom.j2`, `07-bootloader-password.sh`, `08-bootloader-access.sh` |
| **Kernel & Core Dumps** | `1.5.1`–`1.5.3` | Deploys `/etc/sysctl.d/60-cis-hardening.conf` (`ASLR=2`, `ptrace_scope=1` L1 / `2` L2, `fs.suid_dumpable=0`), sets hard `core 0` in `/etc/security/limits.d/99-cis-core-limits.conf`, and sets `Storage=none` / `ProcessSizeMax=0` in `/etc/systemd/coredump.conf`. Lynis task adds `/etc/sysctl.d/99-lynis-hardening.conf` (`dmesg_restrict`, `kptr_restrict=2`, `sysrq=0`, `protected_hardlinks`/`symlinks`/`fifos`/`regular`, `vm.unprivileged_userfaultfd=0`). | `section1_kernel.yml`, `sysctl_hardening.conf.j2`, `section0_lynis_improvements.yml` |
| **Services & Wireless** | `2.1.1`, `2.1.21`, `2.2.4`, `3.1.2` | Stops, disables, and masks `autofs`, `avahi-daemon`, `cups`, and `bluetooth` (plus blacklists `bluetooth`/`btusb`). Restricts Postfix via `inet_interfaces = loopback-only` and flags non-loopback `:25` listeners. Purges `telnet`, `nis`, and `rsh-client`. Blocks Wi-Fi via `nmcli`, `rfkill`, and blacklists `cfg80211`/`mac80211`. | `section2_services.yml`, `section2_additional_services.yml`, `section3_wireless.yml`, `30-services-config.sh` |
| **Network `sysctl` & Protocols** | `3.3.1`–`3.3.5`, `3.3.9`, `3.3.10` | Deploys `/etc/sysctl.d/60-cis-network.conf`: disables IPv4/IPv6 forwarding, `send_redirects`, `accept_redirects`, `secure_redirects`, and `accept_source_route`; enables `icmp_echo_ignore_broadcasts`, `icmp_ignore_bogus_error_responses`, `log_martians`, and `tcp_syncookies`. Blacklists uncommon protocols: `dccp`, `sctp`, `rds`, `tipc`. | `section3_network.yml`, `sysctl_network.conf.j2`, `41-lynis-improvements.sh` |
| **Firewall (`nftables`)** | `4.3.1`, `4.3.4`–`4.3.10` *(3.5.x in template comments)* | Stateful `table inet filter` with default `drop` on `input`/`forward`, `accept` on `output`, loopback accept + spoofed `127.0.0.0/8` drop, essential ICMP, dynamic `ssh_limit` set (`4/minute burst 8 packets`), rate-limited drop logs (`5/min` input, `1/min` forward), and default `table ip6 filter` drop-all when `nft_enable_ipv6: false`. | `section4_firewall.yml`, `nftables.conf.j2`, `31-nftables-firewall.sh`, `42-configure-nftables.sh` |
| **SSH, PAM, Sudo & Auth** | `5.1.6`, `5.1.7`, `5.1.12`, `5.1.15`, `5.1.20`, `5.2.x`, `5.3.x`, `5.4.x` | Drop-in `/etc/ssh/sshd_config.d/50-cis-hardening.conf` (`0600`) validated with `sshd -t`; host key perms (`0600` private / `0644` pub). Sudoers `/etc/sudoers.d/cis-hardening` (`0440`, `visudo -cf`): `use_pty` + `logfile="/var/log/sudo.log"`, warns on `NOPASSWD`. `pwquality.conf` (`minlen=14`, `minclass=4`, `d/u/l/ocredit=-1`), `login.defs` (`PASS_MAX_DAYS=365`, `MIN=1`, `WARN=7`, `ENCRYPT_METHOD=SHA512`, `UMASK 027`), `useradd -D -f 45` + `chage --inactive 45`, and fails on non-root UID `0` accounts. | `section5_ssh.yml`, `sshd_cis.conf.j2`, `section5_pam_sudo.yml`, `section5_authentication.yml`, `29-ssh-hardening.sh`, `32-pam-sudo-config.sh` |
| **Logging & `auditd`** | `6.1.3.4`, `6.2.1.2`, `6.2.2.3`, `6.2.3.4`/`8`/`10`/`17`/`20` | Sets `$FileCreateMode 0640` in `/etc/rsyslog.d/60-cis-hardening.conf`. Enables `auditd` with `disk_full_action = halt` and `disk_error_action = halt`. Deploys rules for time syscalls (`adjtimex`, `settimeofday`, `clock_settime`, `/etc/localtime`), identity files (`/etc/passwd`, `shadow`, `group`, `gshadow`, `opasswd`, `nsswitch.conf`, `pam.conf`, `pam.d`), `mount` syscalls (`auid>=UID_MIN`), `/usr/bin/chacl`, and optional L2 `-e 2` lock (`99-finalize.rules`). | `section6_logging.yml`, `section6_audit.yml`, `templates/audit_rules/*.j2`, `scripts/15`–`22` |
| **Integrity & IPS** | `6.3.1` + Lynis | Installs `aide`, `aide-common`, `lynis`, `rkhunter`, `chkrootkit`, `fail2ban`, `debsums`, `apt-show-versions`, `needrestart`, `libpam-tmpdir`, `apt-listchanges`, `debsecan` (optional `clamav`). Initializes AIDE DB and schedules checks; enables `rkhunter` daily cron + `APT_AUTOGEN`; configures `fail2ban` (`backend = systemd`, `banaction = nftables-multiport`) with `sshd`, `sshd-ddos`, and `recidive` (`1 week` ban) jails; secures `/etc/cron.*` (`0700`), `/etc/crontab` (`0600`), and `at.allow`/`cron.allow` (`0640`). | `section0_security_tools.yml`, `section6_aide.yml`, `fail2ban_jail.local.j2`, `40-install-security-tools.sh` |

### Hardened SSH Cryptographic & Session Profile (`sshd_cis.conf.j2`)

```text
PermitRootLogin no
MaxAuthTries 3
LoginGraceTime 60
MaxSessions 10
MaxStartups 10:30:60
ClientAliveInterval 300
ClientAliveCountMax 3
PermitEmptyPasswords no
HostbasedAuthentication no
IgnoreRhosts yes
X11Forwarding no
AllowTcpForwarding no
AllowAgentForwarding no
StrictModes yes
LogLevel VERBOSE
Banner /etc/issue.net
Ciphers aes256-gcm@openssh.com,aes128-gcm@openssh.com,aes256-ctr,aes192-ctr,aes128-ctr
MACs hmac-sha2-512-etm@openssh.com,hmac-sha2-256-etm@openssh.com,hmac-sha2-512,hmac-sha2-256
KexAlgorithms curve25519-sha256,curve25519-sha256@libssh.org,ecdh-sha2-nistp521,ecdh-sha2-nistp384,ecdh-sha2-nistp256,diffie-hellman-group-exchange-sha256
```

### `nftables` Rate-Limited Ingress (`nftables.conf.j2`)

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
        iif != "lo" ip daddr 127.0.0.0/8 drop
        # Essential ICMP accepted; tcp dport {{ ssh_port }} limited via @ssh_limit:
        tcp dport 22 ct state new add @ssh_limit { ip saddr limit rate 4/minute burst 8 packets } accept
        tcp dport 22 ct state new drop
        limit rate 5/minute burst 10 packets log prefix "nftables-dropped-input: " level info
        counter drop
    }
}
```

When `nft_enable_ipv6` is `false` (default), a separate `table ip6 filter` sets `policy drop` on `input`, `forward`, and `output`.

### `auditd` Rule Coverage (`templates/audit_rules/`)

- `50-time-change.rules.j2` (`6.2.3.4`): `adjtimex`, `settimeofday`, and `clock_settime` (`-F a0=0x0`) on both `b64` and `b32`, plus `-w /etc/localtime -p wa -k time-change`.
- `50-identity.rules.j2` (`6.2.3.8`): write/attribute watches on `/etc/group`, `/etc/passwd`, `/etc/gshadow`, `/etc/shadow`, `/etc/security/opasswd`, `/etc/nsswitch.conf`, `/etc/pam.conf`, and `/etc/pam.d` (`-k identity`).
- `50-mounts.rules.j2` (`6.2.3.10`): `b32`/`b64` `mount` syscalls scoped to `auid>={{ cis_uid_min }} -F auid!=unset` (dynamically parsed from `/etc/login.defs`).
- `50-perm_chng.rules.j2` (`6.2.3.17`): execution watch on `/usr/bin/chacl` (`perm=x`, `auid>=UID_MIN`).
- `99-finalize.rules.j2` (`6.2.3.20`): emits `-e 2` only when `cis_audit_immutable: true` (Level 2), always sorted last.

## Dual Execution Architecture: Bash vs. Idempotent Ansible

The repository intentionally maintains two parallel execution engines over the same control set:

| Aspect | Bash Suite (`scripts/`) | Ansible Role (`ansible/`) |
| --- | --- | --- |
| **Inventory / Layout** | `38` scripts: `00-cis-hardening-main.sh` orchestrator, `cis-analyze.sh` (`18`-report collector + Lynis), `33` standalone control scripts (`01`–`33`), and `3` add-on scripts (`40`–`42`) | `ansible/site.yml` + `roles/cis_hardening` (`19` task files, `15` Jinja2 templates, `handlers/main.yml`, `vars/level1.yml`, `vars/level2.yml`) |
| **Idempotency & Modules** | Per-control `--audit` and `--remediate` modes with timestamped backups in `/var/backups/cis-hardening-*` and logs in `/var/log/cis-hardening/` | Native modules: `ansible.posix.mount`, `ansible.posix.sysctl`, `community.general.pam_limits`, `community.general.modprobe`, `ansible.builtin.systemd`, `ansible.builtin.apt`, `ansible.builtin.template` |
| **Profiles** | Flag-driven subcommands (`full`, `analyze`, `tools`, `harden`, `lynis-improve`, `firewall`, `report`) | `cis_level: 1` (default) vs `cis_level: 2` (`inventories/production` + `group_vars/level2_servers.yml`); L2 enables `cis_apparmor_enforce_all`, `cis_audit_immutable`, and `ptrace_scope: 2` |
| **GRUB Secrets (`1.4.1`)** | 3-tier priority: `GRUB_PASSWORD_HASH` env var, `GRUB_PASSWORD` (hashed via `grub-mkpasswd-pbkdf2 --iteration-count=600000` and `unset`), or interactive TTY prompt | Encrypted `cis_grub_password_hash` in `group_vars/all/vault.yml` (template at `vault.yml.example`), validated via `ansible.builtin.assert` matching `^grub\.pbkdf2\.` |
| **Reboot Handling** | Operator prompted to reboot manually after run | Handler `notify reboot required` sets `cis_reboot_required: true` and updates `/var/run/reboot-required.pkgs`; **never forces a reboot** |
| **Check / Dry-Run** | `--dry-run` on `harden`, `40`, `41`, `42` | `ansible-playbook site.yml --check --diff --ask-vault-pass` (`[diff] always = True` in `ansible.cfg`) |

### Safety Guardrails Built into the Automation

- Neither the firewall nor SSH is silently disabled or locked out. `section4_firewall.yml` uses `validate: 'nft -c -f %s'` to check `/etc/nftables.conf` before telling `reload nftables`, and `42-configure-nftables.sh` makes a backup of the current configuration and disables (for a single firewall rule) the `ufw`/`iptables` units before running `nft -c -f` on the new config. Before restarting `ssh`/`sshd`, SSH's drop-ins are validated by `sshd -t`.

- Edits to `sudoers` made by `section5_pam_sudo.yml` (`validate: 'visudo -cf %s'`) and `32-pam-sudo-config.sh` will not be attempted if they are malformed and could lock us out of privilege escalation.

- Ansible will not accidentally lock out PAM due to its default behavior (as it would for many other settings). For example, the default values for `cis_pam_faillock_enabled` and `cis_password_history_enabled` are both `false`, and when enabled they target `/etc/security/faillock.conf` and `/etc/security/pwhistory.conf` rather than editing in place `/etc/pam.d/common-*`.

- Because `auditd -e 2` will lock down (i.e., freeze) the audit rules until reboot, `section6_audit.yml` takes some steps before calling it: first, it calls `meta: flush_handlers` so that we're not in the middle of some other change, second, it checks to be sure there is at least `20%` (L1) or `25%` (L2) free space on `/var/log/audit`, and third, it confirms at least `5` audit rules are defined (`auditctl -l`). The standalone script `22-audit-immutable.sh` adds the requirement `max_log_file_action == rotate` and `>= 24h` uptime to those already mentioned, and also supports the options `AUDIT_IMMUTABLE_SAFE_MODE=1` (audit only) and `AUDIT_IMMUTABLE_FORCE=1`.

- The OS (and our privilege) is also guarded. For example, `site.yml` insists on `Ubuntu >= 24.04` in `pre_tasks` (`tags: always`) and writes out a compliance report (based on `compliance_report.j2`) with the current timestamp. `00-cis-hardening-main.sh` confirms `EUID == 0` and other properties of `/etc/os-release`, and writes logs under `0700` directories.

## Operational Tradeoffs & Verification

### Running the Workflows

```bash
# Bash full 6-phase workflow (custom ports supported)
sudo ./scripts/00-cis-hardening-main.sh full --ssh-port 22 --tcp-ports 80,443

# Bash step-by-step with separate initial/post snapshots
sudo ./scripts/00-cis-hardening-main.sh analyze --phase initial
sudo ./scripts/00-cis-hardening-main.sh tools
sudo ./scripts/00-cis-hardening-main.sh harden
sudo ./scripts/00-cis-hardening-main.sh lynis-improve
sudo ./scripts/00-cis-hardening-main.sh firewall --ssh-port 22 --tcp-ports 443
sudo ./scripts/00-cis-hardening-main.sh analyze --phase post
sudo ./scripts/00-cis-hardening-main.sh report

# Ansible: install collections (ansible.posix >= 1.5.0, community.general >= 7.0.0)
cd ansible && ansible-galaxy collection install -r requirements.yml

# Dry-run diff, Level 1 apply, and Level 2 apply
ansible-playbook site.yml --check --diff --ask-vault-pass
ansible-playbook site.yml --ask-vault-pass
ansible-playbook site.yml -e "cis_level=2" --ask-vault-pass
```

To make a targeted run, use `--control <id>` with `00-cis-hardening-main.sh harden` or an Ansible tag (e.g. `security_tools`, `filesystem`, `apparmor`, `bootloader`, `kernel`, `services`, `wireless`, `network`, `firewall`, `ssh`, `pam`, `sudo`, `audit`, `aide`, `lynis_improvements`, `report`).

### Post-Hardening Verification

```bash
sudo lynis audit system
sysctl kernel.randomize_va_space kernel.yama.ptrace_scope net.ipv4.ip_forward
systemctl is-enabled auditd fail2ban nftables
nft list ruleset
aa-status
sudo aide --check
sudo rkhunter --check
sudo fail2ban-client status sshd
```

### Real Tradeoffs & Known Gaps Documented in the Code

- **Availability vs. audit integrity (`6.2.2.3` & `6.2.3.20`):** Setting `disk_full_action = halt` and `disk_error_action = halt` prevents unlogged activity on a full disk by halting the host. Combined with `-e 2` immutable rules, a noisy rule requires booting rescue media or rebooting after removing `99-finalize.rules`.

- There are a few Lynis findings that remain unresolved even after all this hardening, such as the two baseline warnings (MAIL-8818 - Postfix SMTP banner, and FIRE-4512 - iptables loaded modules with no active rules; nftables handles filtering). Suggestions include AUTH-9229 (PAM hashing rounds), AUTH-9282 (account expiration dates), FILE-6310 (separate /home and /var), and SSH-7408 (custom SSH port/TCPKeepAlive).

- It is opt-in to remove compilers (`remove_compilers: false` / `--remove-compilers`). This avoids breaking hosts that build their own packages (or kernel modules). But it is documented that you can safely remove gcc/g++/make/build-essential when hardening a runtime server.

- There are some differences in how Bash and Ansible handle various aspects of the hardening:

  - `00-cis-hardening-main.sh` can take `--level` options, but `run_hardening` goes ahead and applies all of `01` through `33`. In contrast, Ansible enforces the separation between Level 1 and Level 2 with `vars/level1.yml` and `vars/level2.yml`.
  - In `scripts/32-pam-sudo-config.sh`, we `sed` `pam_pwhistory.so` into `/etc/pam.d/common-password`, whereas the Ansible role keeps `pwhistory.conf` and `faillock.conf` opt-in (`false` by default).
  - `22-audit-immutable.sh` runs 4 pre-flight checks (disk, rotate, `24h` uptime, `>= 5` rules), while the Ansible version (`section6_audit.yml`) automates 2 of them (disk, `>= 5` rules).
  - Running both `section0_security_tools.yml` and `section6_aide.yml` leaves AIDE scheduling managed in two places (`/etc/cron.daily/aide-check` and a root crontab entry); operators should choose one via tags or variables.
  - `ansible/ansible.cfg` sets `host_key_checking = False` for lab VMs and explicitly comments that production deployments should set it to `True`.
  - Ubuntu `24.04` boots with stricter `unprivileged_bpf_disabled=2` and `perf_event_paranoid=4` than the static values (`1` and `3`) shipped in `99-lynis-hardening.conf`; on newer kernels, it's better to keep the host defaults rather than downgrading.

- On a VM without LVM, or not enough (less than 100MB) of free space in the VG, `section1_filesystem.yml` will warn and fall back to using tmpfs (`2G`) for `/tmp` rather than trying to repartition.
