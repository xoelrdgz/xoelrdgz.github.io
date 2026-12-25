---
layout: writeup
title: "Complete Guide to Nmap: From Zero to Hero"
description: "From basic host discovery to advanced NSE scripting and firewall evasion."
topics:
  - Security
  - Networking
  - Tools
difficulty: intermediate
featured: false
last_updated: 2025-08-26
published: false
---


Nmap (Network Mapper) is an open source tool that is commonly used for network discovery and security auditing. The following tutorial will get you from knowing nothing about Nmap, to being able to perform some advanced network reconnaissance and enumeration.

As always when using Nmap (or other network scanning tools), you must ensure you are operating in a legal and ethical fashion.

## Introduction

Nmap is widely used by network administrators, security experts and penetration testers. With Nmap you can:

Find hosts on your network
Determine which ports are open on hosts
Discover what services are running on those ports
Guess the versions of those services and even the operating system of the host
In some cases, circumvent firewalls and intrusion detection systems
Automate the above tasks

Among the capabilities of Nmap are:

Finding hosts on your network
Scanning ports on a host
Identifying what services and versions of services are available on the ports
Guessing the operating system of a host
Using scripts to interact with services on the target host
Evading firewalls and intrusion detection systems

## Installation

Nmap is available for most operating systems and is typically pre-installed on many security-focused distributions.

### Ubuntu/Debian

```bash
sudo apt update
sudo apt install nmap
```

### Arch Linux

```bash
sudo pacman -S nmap
```

### Fedora

```bash
sudo dnf install nmap
```

### macOS

```bash
# Using Homebrew
brew install nmap
```

### Windows

Download the installer from [nmap.org](https://nmap.org/download.html) and follow the installation wizard.

## Basic Host Discovery

Before scanning for open ports, we need to identify which hosts are online. This is known as host discovery or ping scanning.

### Basic Network Scan

To discover all live hosts in a network range:

```bash
nmap 10.129.2.0/24 -sn -oG - | awk '/Up$/{print $2}'
```

Windows (PowerShell):

```powershell
nmap 10.129.2.0/24 -sn -oG - |
  Select-String 'Up$' |
  ForEach-Object { ($_ -split '\s+')[1] }
```

The above command does the following:

1. Nmap will scan the 10.129.2.0/24 network.

2. The `-sn` option is used so nmap does not do a port scan, but rather a host discovery.

3. The `-oG -` option will output in a grepable format and send it to stdout.

4. Only the IPs of hosts that are online will be printed.

### Scanning from a List of Hosts

When provided with a list of IP addresses to test:

```bash
# Create a list of hosts
cat > hosts.lst << EOF
10.129.2.4
10.129.2.10
10.129.2.11
10.129.2.18
10.129.2.19
10.129.2.20
10.129.2.28
EOF

# Scan hosts from the list
sudo nmap -sn -oA tnet -iL hosts.lst | grep for | cut -d" " -f5
```

### Scanning Specific IP Addresses

For scanning individual hosts or a range:

```bash
# Multiple specific IPs
sudo nmap -sn -oA tnet 10.129.2.18 10.129.2.19 10.129.2.20

# IP range (inclusive)
sudo nmap -sn -oA tnet 10.129.2.18-20
```

### Single Host Discovery

To check if a specific host is alive:

```bash
sudo nmap 10.129.2.18 -sn -oA host
```

### Understanding Nmap's Default Behavior

Nmap's host discovery works differently based on network configuration:

```bash
# Default behavior (uses ARP for local networks)
sudo nmap 10.129.2.18 -sn -oA host --packet-trace

# Force ICMP echo requests
sudo nmap 10.129.2.18 -sn -oA host -PE --packet-trace --disable-arp-ping
```

## Port Scanning Fundamentals

After identifying live hosts, the next step is to determine which ports are open and what services are running on them.

### Understanding Port States

Nmap defines the following six port states:

1. open - The service is active and accepting connections.

2. closed - The port is reachable, but there is no service listening.

3. filtered - Nmap cannot determine the state of the port, such as when it is blocked by a firewall.

4. unfiltered - The port is reachable, but Nmap cannot determine the state.

5. open|filtered - The port could be open or filtered.

6. closed|filtered - The port could be closed or filtered

### Basic Port Scanning

#### Default Scan Behavior

Nmap's scan type depends on user privileges:

- **Root user**: SYN stealth scan (`-sS`)
- **Non-root user**: TCP connect scan (`-sT`)

```bash
# Scan top 10 ports
sudo nmap 10.129.2.28 --top-ports=10
```

#### TCP Connect Scan

Useful when SYN scan isn't possible or when being "polite":

```bash
sudo nmap 10.129.2.28 -p 443 -sT --reason
```

#### Handling Filtered Ports

Filtered ports indicate firewall interference:

```bash
# No response (likely dropped)
sudo nmap 10.129.2.28 -p 139 -n -Pn --packet-trace

# ICMP error (actively rejected)
sudo nmap 10.129.2.28 -p 445 -n -Pn --packet-trace
```

#### UDP Scanning

UDP scanning is more challenging due to the stateless nature of UDP:

```bash
# Basic UDP scan
sudo nmap 10.129.2.28 -F -sU

# Confirming closed UDP port
sudo nmap 10.129.2.28 -sU -p 100 --packet-trace --reason
```

## Service and Version Detection

Identifying services and their versions is crucial for vulnerability assessment.

### Basic Version Detection

```bash
sudo nmap 10.129.2.28 -p 445 -sV --reason
```

### Comprehensive Service Enumeration

A complete service enumeration approach:

```bash
# Initial quick scan to avoid detection
sudo nmap 10.129.2.28 -p- -sV --stats-every=5s
```

This command:

- Scans all ports (`-p-`)
- Performs version detection (`-sV`)
- Shows progress every 5 seconds

## Saving and Processing Results

Nmap can save scan results in multiple formats for later analysis.

### Output Formats

Nmap supports three primary output formats:

- **Normal** (`-oN`): Human-readable format
- **Grepable** (`-oG`): Machine-parsable format
- **XML** (`-oX`): Structured data format

```bash
# Save in all formats
sudo nmap 10.129.2.28 -p- -oA target
```

### Converting Results

XML output can be converted to HTML for reporting:

```bash
xsltproc target.xml -o target.html
```

## Nmap Scripting Engine (NSE)

The Nmap Scripting Engine extends Nmap's capabilities through Lua scripts.

### Script Categories

NSE scripts are organized into 14 categories:

- **auth**: Authentication credential determination
- **broadcast**: Host discovery through broadcasting
- **brute**: Credential brute-forcing attacks
- **default**: Scripts executed with `-sC` option
- **discovery**: Accessible services evaluation
- **dos**: Denial of service vulnerability checks
- **exploit**: Known vulnerability exploitation
- **external**: Scripts using external services
- **fuzzer**: Vulnerability identification through fuzzing
- **intrusive**: Potentially harmful scripts
- **malware**: Malware infection checks
- **safe**: Non-intrusive defensive scripts
- **version**: Service detection extensions
- **vuln**: Specific vulnerability identification

### Using NSE Scripts

```bash
# Default scripts
sudo nmap <target> -sC

# Specific category
sudo nmap <target> --script <category>

# Defined scripts
sudo nmap <target> --script <script-name>,<script-name>,...

# Practical example
sudo nmap 10.129.2.28 -p 25 --script banner,smtp-commands
```

### Aggressive Scanning

Combining multiple techniques for comprehensive analysis:

```bash
sudo nmap 10.129.2.28 -p 80 -A
```

This includes:

- Service detection (`-sV`)
- OS detection (`-O`)
- Traceroute
- Default scripts (`-sC`)

## Performance Optimization

Scanning performance is crucial for large networks or low-bandwidth environments.

### Timing Templates

Nmap provides six predefined timing templates:

- **Paranoid** (`-T 0`): Extremely slow, stealthy
- **Sneaky** (`-T 1`): Very slow, stealthy
- **Polite** (`-T 2`): Slow, less conspicuous
- **Normal** (`-T 3`): Default balanced speed
- **Aggressive** (`-T 4`): Faster, more detectable
- **Insane** (`-T 5`): Maximum speed, very detectable

### RTT Optimization

Adjusting timeout values for better performance:

```bash
--initial-rtt-timeout 50ms --max-rtt-timeout 100ms
```

### Packet Rate Control

Setting minimum packet rates:

```bash
--min-rate 300
```

### Retry Limitations

Reducing retries for faster scanning:

```bash
--max-retries 0
```

## Firewall and IDS/IPS Evasion

Modern networks often employ firewalls and intrusion detection/prevention systems that can interfere with scanning.

### Understanding Firewalls

A firewall might:

drop a packet (no reply), or

reject a packet (with some ICMP error).

Some examples of possible ICMP errors are:

Net Unreachable

Host Unreachable

Port Unreachable

Proto Unreachable

### ACK Scanning

Mapping firewall rules (does not discover open ports):

```bash
sudo nmap 10.129.2.28 -p 21,22,25 -sA -Pn -n --disable-arp-ping --packet-trace
```

ACK scans help differentiate filtered vs unfiltered paths (stateless filtering), but they do not identify open services.

### Decoy Scanning

Using decoy IP addresses to obscure the real source:

```bash
sudo nmap 10.129.2.28 -p 80 -sS -Pn -n --disable-arp-ping --packet-trace -D RND:5
```

This generates 5 random IP addresses with your real IP randomly placed among them.

### Source IP Spoofing

Testing firewall rules with different source IPs:

```bash
sudo nmap 10.129.2.28 -n -Pn -p 445 -O -S 10.129.2.200 -e tun0
```

### DNS Proxying

Using trusted DNS ports to bypass filtering:

```bash
sudo nmap 10.129.2.28 -p50000 -sS -Pn -n --disable-arp-ping --packet-trace --source-port 53
```

Connecting through trusted ports:

```bash
ncat -nv --source-port 53 10.129.2.28 50000
```

## Important Considerations

When using Nmap, consider these important factors:

- **Legality**: Only scan networks you own or have explicit permission to test
- **Network Impact**: Aggressive scans can affect network performance
- **Detection Risk**: Stealth techniques reduce but don't eliminate detection risk
- **Result Accuracy**: Filtered ports may require manual verification
- **Firewall Rules**: Modern firewalls may block or rate-limit scanning attempts
- **Ethical Use**: Always follow responsible disclosure practices when identifying vulnerabilities

## Conclusion

Nmap is, of course, the first tool you'll want to master for network reconnaissance. It can do as little as finding hosts on a network, and as much as bypassing firewalls. Learning how to use it for different situations and on different networks is key to becoming an Nmap expert.

Some tips:

1. You can't scan ports until you know who the hosts on your network are.

2. You should save all the scans you do. Not only can you refer back to them later, but you can compare the results from different times to see if something has changed.

3. There are many different types of scans you can perform. Which you should do depends on what level of access you have and where you're running the scan from.

4. One of the more advanced Nmap features is the NSE scripts that allow you to gather more information about services you discover.

5. Nmap will work differently depending on your network, and there are ways you can optimize Nmap's performance.

6. Some networks will attempt to stop you from scanning, and you can learn ways to evade them.

7. Don't forget, you must be authorized to scan whatever network you're dealing with.
