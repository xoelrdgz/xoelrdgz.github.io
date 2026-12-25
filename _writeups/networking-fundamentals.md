---
layout: writeup
title: "Networking Fundamentals: Core Concepts"
description: "OSI model, TCP/IP stack, subnetting, routing, and DNS fundamentals."
topics:
  - Networking
difficulty: beginner
last_updated: 2025-09-20
featured: false
published: false
---


Networking forms the basis for most things that computers do today. If you write software, or administer computers, or keep them secure, then you'll be interested in knowing how networks work.

This article discusses the basic theory of networking.

## Network Models

### The OSI Model

The OSI model, or Open Systems Interconnection model, describes how different layers of communication work together to enable data to be sent across networks. There are seven layers in the model, and each layer is responsible for a specific function when communicating with the layers above and below.

| Layer | Name | Function | Examples |
|-------|------|----------|----------|
| 7 | Application | User interface and application services | HTTP, FTP, SMTP, DNS |
| 6 | Presentation | Data formatting, encryption, compression | SSL/TLS, JPEG, ASCII |
| 5 | Session | Session management, authentication | NetBIOS, RPC |
| 4 | Transport | End-to-end delivery, flow control | TCP, UDP |
| 3 | Network | Logical addressing, routing | IP, ICMP, ARP |
| 2 | Data Link | Physical addressing, frame delivery | Ethernet, Wi-Fi, MAC |
| 1 | Physical | Bit transmission over physical medium | Cables, signals, voltages |

Data flows down through the layers when sending (encapsulation) and up through the layers when receiving (decapsulation).

### Encapsulation

As data goes down through the layers of the OSI model, each layer adds (and sometimes removes) its own header (and/or trailer) information:

1. The data is created at the Application layer.

2. The Transport layer adds its TCP/UDP header (or a segment, depending on what you're calling it).

3. The Network layer adds the IP header (and now it's called a packet).

4. The Data Link layer adds its MAC header and trailer (now called a frame).

5. The bits that represent the frame are passed to the Physical layer for transmission.

At the receiving end, the process is reversed.

### The TCP/IP Model

The TCP/IP model is a more practical, implementation-focused model with four layers:

| TCP/IP Layer | OSI Equivalent | Protocols |
|--------------|----------------|-----------|
| Application | 5, 6, 7 | HTTP, DNS, FTP, SSH |
| Transport | 4 | TCP, UDP |
| Internet | 3 | IP, ICMP, ARP |
| Network Access | 1, 2 | Ethernet, Wi-Fi |

The TCP/IP model is what the Internet actually uses, while OSI remains valuable as a teaching and reference model.

## IP Addressing

### IPv4

IPv4 addresses are 32-bit numbers, typically written in dotted decimal notation:

```
192.168.1.100
```

Each octet represents 8 bits, ranging from 0 to 255.

### Address Classes (Historical)

The original classful addressing system divided the IP space:

| Class | First Octet | Default Mask | Networks | Hosts per Network |
|-------|-------------|--------------|----------|-------------------|
| A | 1-126 | 255.0.0.0 | 126 | 16,777,214 |
| B | 128-191 | 255.255.0.0 | 16,384 | 65,534 |
| C | 192-223 | 255.255.255.0 | 2,097,152 | 254 |
| D | 224-239 | Multicast | - | - |
| E | 240-255 | Reserved | - | - |

Note: 127.x.x.x is reserved for loopback (localhost).

### Private Address Ranges

Reserved for internal networks (RFC 1918):

| Class | Range | CIDR |
|-------|-------|------|
| A | 10.0.0.0 - 10.255.255.255 | 10.0.0.0/8 |
| B | 172.16.0.0 - 172.31.255.255 | 172.16.0.0/12 |
| C | 192.168.0.0 - 192.168.255.255 | 192.168.0.0/16 |

These addresses are not routable on the public Internet and require NAT for external communication.

### Special Addresses

| Address | Purpose |
|---------|---------|
| 0.0.0.0 | Default route, unspecified |
| 127.0.0.1 | Loopback (localhost) |
| 255.255.255.255 | Broadcast |
| 169.254.x.x | Link-local (APIPA) |

## Subnetting

Subnetting divides a network into smaller, more manageable segments.

### Subnet Masks

A subnet mask determines which portion of an IP address identifies the network and which identifies the host:

```
IP:     192.168.1.100
Mask:   255.255.255.0
Network: 192.168.1.0
Host:   .100
```

### CIDR Notation

Classless Inter-Domain Routing (CIDR) notation expresses the subnet mask as a prefix length:

| CIDR | Subnet Mask | Hosts |
|------|-------------|-------|
| /8 | 255.0.0.0 | 16,777,214 |
| /16 | 255.255.0.0 | 65,534 |
| /24 | 255.255.255.0 | 254 |
| /25 | 255.255.255.128 | 126 |
| /26 | 255.255.255.192 | 62 |
| /27 | 255.255.255.224 | 30 |
| /28 | 255.255.255.240 | 14 |
| /29 | 255.255.255.248 | 6 |
| /30 | 255.255.255.252 | 2 |

### Calculating Subnets

The process of subnetting a network is as follows:

1. Work out how many subnets (or hosts) you require.
2. Work out how many bits you need to borrow from the host field to get that number of subnets (or hosts).
3. Work out the new subnet mask.
4. Work out the new network addresses for the subnets.

For example, if you were given 192.168.1.0/24 and asked to divide it up into 4 subnets you'd first work out you need 2 bits to get 4 subnets (because 2^2 = 4). You'd then work out your new mask is /26 (255.255.255.192), and the new subnets would be 192.168.1.0/26, 192.168.1.64/26, 192.168.1.128/26 and 192.168.1.192/26. Each of those subnets could have 62 hosts.

### Network and Broadcast Addresses

For any subnet:

- First address: Network address (not usable for hosts)
- Last address: Broadcast address (not usable for hosts)
- Usable hosts: Total addresses - 2

## Transport Layer Protocols

### TCP (Transmission Control Protocol)

TCP provides reliable, ordered, connection-oriented communication.

Characteristics:

- Connection establishment via three-way handshake
- Guaranteed delivery with acknowledgments
- Flow control using sliding window
- Congestion control
- In-order delivery
- Error detection and retransmission

Three-way handshake:

1. Client sends SYN
2. Server responds with SYN-ACK
3. Client sends ACK

Connection termination uses a four-way handshake with FIN and ACK flags.

TCP Header Fields:

| Field | Size | Purpose |
|-------|------|---------|
| Source Port | 16 bits | Sender's port |
| Destination Port | 16 bits | Receiver's port |
| Sequence Number | 32 bits | Byte position in stream |
| Acknowledgment | 32 bits | Next expected byte |
| Flags | 6 bits | SYN, ACK, FIN, RST, PSH, URG |
| Window Size | 16 bits | Flow control |
| Checksum | 16 bits | Error detection |

### UDP (User Datagram Protocol)

UDP offers a quick way of communicating over a network, without the overhead of making a connection and without guaranteeing that the communication goes through. And of course, there's no guarantee on the order of communication either. But the lack of overhead makes UDP a good choice for some real-time applications.

Some UDP header fields are:

| Field | Size | Purpose |
|-------|------|---------|
| Source Port | 16 bits | Sender's port |
| Destination Port | 16 bits | Receiver's port |
| Length | 16 bits | Datagram length |
| Checksum | 16 bits | Error detection (optional in IPv4) |

### TCP vs UDP

| Aspect | TCP | UDP |
|--------|-----|-----|
| Connection | Connection-oriented | Connectionless |
| Reliability | Guaranteed delivery | Best effort |
| Ordering | In-order | No ordering |
| Speed | Slower (overhead) | Faster |
| Use cases | Web, email, file transfer | Streaming, DNS, gaming |

## Network Layer Protocols

### IP (Internet Protocol)

IP provides logical addressing and routing across networks.

IPv4 Header Fields:

| Field | Purpose |
|-------|---------|
| Version | IP version (4 or 6) |
| Header Length | Size of header |
| TTL | Hop limit to prevent loops |
| Protocol | Upper layer protocol (TCP=6, UDP=17) |
| Source IP | Sender's address |
| Destination IP | Receiver's address |
| Checksum | Header integrity |

### ICMP (Internet Control Message Protocol)

ICMP is used for network diagnostics and error reporting.

Common ICMP types:

| Type | Name | Purpose |
|------|------|---------|
| 0 | Echo Reply | Ping response |
| 3 | Destination Unreachable | Routing failure |
| 8 | Echo Request | Ping request |
| 11 | Time Exceeded | TTL expired |

### ARP (Address Resolution Protocol)

ARP maps IP addresses to MAC addresses within a local network.

Process:

1. Host needs MAC address for destination IP
2. Sends ARP broadcast: "Who has 192.168.1.1?"
3. Owner responds with its MAC address
4. Mapping is cached in ARP table

## Routing

### Routing Concepts

Routers pass packets between different networks by referring to a routing table.

Each routing table entry has the following information:

Destination network

Subnet mask

Next hop (i.e. gateway)

Interface

Metric (cost)

### Static vs Dynamic Routing

Static Routing - Routes are manually entered. They are simple and do not change, unless you change them. Static routing is useful for small networks.

Dynamic Routing - The router learns routes. When the topology of the network changes, the routes change too. To support dynamic routing, routing protocols are needed. It's more complex and takes more resources than static routing.

### Routing Protocols

Interior Gateway Protocols (within an AS):

| Protocol | Type | Metric |
|----------|------|--------|
| RIP | Distance Vector | Hop count |
| OSPF | Link State | Cost |
| EIGRP | Hybrid | Composite |

Exterior Gateway Protocols (between ASes):

- BGP (Border Gateway Protocol): The routing protocol of the Internet

### Default Gateway

The default gateway refers to that router through which the host sends packets that it doesn't know how to route to any other network (not included in the routing table). If there is no specific route, the host will send the packet to the default gateway.

## DNS (Domain Name System)

DNS translates human-readable domain names to IP addresses.

### DNS Hierarchy

```
. (root)
|-- com
|   |-- example
|       |-- www
|-- org
|-- net
```

### Record Types

| Type | Purpose | Example |
|------|---------|---------|
| A | IPv4 address | <www.example.com> -> 93.184.216.34 |
| AAAA | IPv6 address | IPv6 equivalent of A |
| CNAME | Alias | www -> example.com |
| MX | Mail server | example.com -> mail.example.com |
| NS | Name server | Authoritative DNS server |
| TXT | Text data | SPF, DKIM, verification |
| PTR | Reverse lookup | IP -> domain |

### DNS Resolution Process

1. The client asks its local resolver.

2. The resolver checks if it already has the answer.

3. If not, the resolver asks a root server.

4. The root server tells it to ask a TLD server.

5. The TLD server tells it to ask an authoritative server.

6. The authoritative server provides the answer.

7. The answer is saved (cached) at each of these steps.

## NAT (Network Address Translation)

NAT allows multiple devices to share a single public IP address.

### Types of NAT

Static NAT - Each private address is mapped to a unique public address.

Dynamic NAT - A group of public addresses is used to provide an address to each internal host as needed.

PAT (Port Address Translation) - A single public address is shared among all internal hosts, with the ports of the public address used to differentiate them. Also known as NAT overload.

### How PAT Works

1. The internal host starts the connection.
2. The router changes the source IP address to its public IP.
3. The router also changes the source port to something unique.
4. The router keeps a table to translate these changes.
5. Traffic coming back is translated back through this table.

## DHCP (Dynamic Host Configuration Protocol)

DHCP automatically assigns IP configuration to hosts.

### DHCP Process (DORA)

1. Discover: Client broadcasts request for IP
2. Offer: Server offers IP configuration
3. Request: Client requests offered IP
4. Acknowledge: Server confirms assignment

### Information Provided

- IP address
- Subnet mask
- Default gateway
- DNS servers
- Lease duration

## Ethernet and Switching

### MAC Addresses

MAC (Media Access Control) addresses are 48-bit hardware addresses:

```
AA:BB:CC:DD:EE:FF
```

First 24 bits: OUI (Organizationally Unique Identifier) - identifies manufacturer.
Last 24 bits: Device identifier.

### Switch Operation

Switches learn MAC addresses and forward frames intelligently:

1. Frame arrives on port
2. Switch learns source MAC and port association
3. Switch looks up destination MAC
4. If known, forward to specific port
5. If unknown, flood to all ports (except source)

### VLANs (Virtual LANs)

VLANs allow you to logically divide up a physical network. Among other advantages, this means you can have separate broadcast domains and improve security, and control traffic better. VLANs are only used on managed switches.

A trunk port carries traffic for more than one VLAN. The 802.1Q standard is used to tag the packets.

## IPv6

IPv6 addresses the exhaustion of IPv4 addresses.

### Address Format

128-bit addresses written in hexadecimal:

```
2001:0db8:85a3:0000:0000:8a2e:0370:7334
```

Shortened:

```
2001:db8:85a3::8a2e:370:7334
```

### Address Types

| Type | Purpose | Prefix |
|------|---------|--------|
| Global Unicast | Public addresses | 2000::/3 |
| Link-Local | Local segment only | fe80::/10 |
| Unique Local | Private (like RFC 1918) | fc00::/7 |
| Multicast | One-to-many | ff00::/8 |
| Loopback | Localhost | ::1/128 |

### Key Differences from IPv4

IPv6 has a larger address space (2^128 addresses instead of IPv4's 2^32). The header of an IPv6 packet is simpler than that of IPv4. IPv6 doesn't use broadcast addresses, only multicast addresses. IPv6 includes IPsec support. IPv6 can do stateless autoconfiguration (SLAAC). IPv6 does not (in theory) need NAT.

## Conclusion

Knowing these basics of networking will get you a long way in any networked environment. The basic ideas about layers of the model, IP addresses and subnets, TCP vs UDP, routing packets between networks, and so forth, apply to whatever actual technologies you are dealing with.

Some things to learn about are:

1. The OSI and TCP/IP models (for example) describe the layers that make up networking.

2. IP addresses and the idea of subnets.

3. The difference between TCP and UDP (TCP being reliable, UDP not).

4. How networks are connected together via routing of packets.

5. Many other supporting protocols such as DNS, DHCP, ARP, etc.
