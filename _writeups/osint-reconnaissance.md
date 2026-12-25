---
layout: writeup
title: "OSINT Reconnaissance: Information Gathering Techniques"
description: "Passive and active recon using public sources, DNS, metadata, and social engineering."
topics:
  - Security
  - Offensive
difficulty: intermediate
featured: false
last_updated: 2025-10-14
published: false
---


The term OSINT (Open Source Intelligence) describes the act of gathering and analyzing information from sources that are publicly accessible. Within the context of security assessments and penetration tests, OSINT usually represents the first step in gathering information about a target.

In this guide I'll be covering some of the most useful and commonly used OSINT techniques and tools, to help you gather information in an ethical and (where necessary) legal manner.

## Legal and Ethical Considerations

Before you start any OSINT (Open Source Intelligence) research, there are some points to consider:

1. If you are looking at an organization, you should make sure you're allowed to.

2. Respect laws and privacy, and terms of service.

3. Record what you find, and how you found it.

4. Never access systems or data that are not open to you.

5. Be aware of regulations in your jurisdiction.

OSINT should only gather publicly available information. Anything else is illegal.

## Domain and DNS Intelligence

### WHOIS Lookups

WHOIS provides registration information for domains:

```bash
whois example.com
```

Information typically includes:

- Registrar details
- Registration and expiration dates
- Name servers
- Contact information (if not privacy-protected)

### DNS Enumeration

Gather DNS records to understand the target's infrastructure:

```bash
# All DNS records
dig example.com ANY

# Specific record types
dig example.com MX
dig example.com TXT
dig example.com NS

# Zone transfer attempt (rarely works)
dig axfr @ns1.example.com example.com
```

### Subdomain Discovery

Finding subdomains reveals additional attack surface:

```bash
# Using amass
amass enum -d example.com

# Using subfinder
subfinder -d example.com

# Using dnsenum
dnsenum example.com
```

Manual methods:

- Certificate Transparency logs (crt.sh)
- Search engines with `site:*.example.com`
- Brute forcing with wordlists

### Certificate Transparency

Search certificate logs for issued certificates:

```bash
curl -s "https://crt.sh/?q=%.example.com&output=json" | jq '.[] | .name_value' | sort -u
```

This often reveals subdomains, internal hostnames, and related domains.

## Search Engine Intelligence

### Google Dorking

Advanced search operators help find specific information:

| Operator | Purpose | Example |
|----------|---------|---------|
| site: | Limit to domain | site:example.com |
| filetype: | Specific file types | filetype:pdf |
| intitle: | Text in page title | intitle:"index of" |
| inurl: | Text in URL | inurl:admin |
| intext: | Text in page body | intext:password |
| ext: | File extension | ext:sql |

Useful combinations:

```
site:example.com filetype:pdf
site:example.com inurl:admin
site:example.com ext:sql OR ext:bak
site:example.com intitle:"index of"
```

Finding exposed files:

```
site:example.com filetype:log
site:example.com filetype:conf
site:example.com filetype:env
```

### Other Search Engines

Each search engine's index contains some content that the others do not:

Bing - may have some stuff that Google doesn't

DuckDuckGo - uses Bing, but ranks it differently

Yandex - has better coverage of Russian/Eastern European sites

Baidu - has Chinese content

## Email Intelligence

### Email Format Discovery

Common patterns:

- first.last@company.com
- flast@company.com
- firstl@company.com
- first@company.com

Tools for verification:

```bash
# Using theHarvester
theHarvester -d example.com -b all
```

### Email Header Analysis

Email headers reveal:

- Originating IP addresses
- Mail servers used
- Authentication results (SPF, DKIM, DMARC)
- Routing path

Analyze headers at online tools or manually:

```
Received: from mail.sender.com (192.168.1.1)
X-Originating-IP: [10.0.0.5]
```

## Social Media Intelligence

### LinkedIn

Useful for finding:

The names and positions of employees.

The technologies used (from job descriptions).

The structure of the company.

How big the company is and whether it's growing.

Ways to search:

Current employees of the company.

Former employees who might have information.

Job descriptions that indicate what technologies they use.

### GitHub and Code Repositories

Developers often accidentally expose sensitive information:

```bash
# Search for company repositories
# Look for:
# - API keys and tokens
# - Configuration files
# - Internal documentation
# - Employee usernames
```

What should you be looking for in a repository?

Commit history - perhaps a previous commit included something that should have been deleted

Issues and pull requests

Contributor information

README files that may contain internal details

### Document Metadata

Documents often contain metadata with usernames, software versions, and internal paths:

```bash
# Extract metadata with exiftool
exiftool document.pdf

# Using metagoofil
metagoofil -d example.com -t pdf,doc,xls -o output/
```

Common metadata fields:

- Author
- Creation software
- Internal file paths
- Revision history

## Infrastructure Mapping

### IP Address Intelligence

Gather information about IP addresses:

```bash
# WHOIS for IP
whois 192.168.1.1

# Reverse DNS
dig -x 192.168.1.1

# ASN lookup
whois -h whois.cymru.com " -v 192.168.1.1"
```

### Shodan

Shodan indexes internet-connected devices:

```bash
# Basic search
shodan search hostname:example.com

# Search by organization
shodan search org:"Example Company"

# Filter by port
shodan search hostname:example.com port:22
```

Shodan reveals:

- Open ports and services
- Banner information
- SSL certificate details
- Potential vulnerabilities

### Censys

Similar to Shodan with different data:

- Focuses on certificates and hosts
- Good for finding assets by certificate attributes
- Historical data available

## Web Application Reconnaissance

### Technology Fingerprinting

Identify technologies used:

```bash
# Using whatweb
whatweb example.com

# Using wappalyzer (browser extension)
# Identifies CMS, frameworks, libraries
```

### Web Archives

The Wayback Machine can be used to:

- Look at what websites used to look like
- Find things that were deleted from websites
- See how things have changed
- Discover old URLs (endpoints)

```bash
# Get archived URLs
curl "http://web.archive.org/cdx/search/cdx?url=example.com/*&output=text&fl=original&collapse=urlkey"
```

### robots.txt and sitemap.xml

These files often reveal hidden paths:

```bash
curl https://example.com/robots.txt
curl https://example.com/sitemap.xml
```

## Data Aggregation Tools

### theHarvester

Comprehensive email and subdomain gathering:

```bash
theHarvester -d example.com -b all -l 500
```

Sources include:

- Search engines
- PGP key servers
- LinkedIn
- DNS brute force

### Maltego

Visual link analysis tool for:

- Mapping relationships
- Discovering connections
- Visualizing infrastructure

### SpiderFoot

Automated OSINT collection:

```bash
# Run scan
spiderfoot -s example.com -t all
```

Collects data from over 100 sources automatically.

## Organizing Findings

### Documentation

Maintain detailed records:

- Source of each piece of information
- Date collected
- Relevance to assessment
- Confidence level

### Data Validation

Cross-reference findings:

- Verify from multiple sources
- Check for outdated information
- Distinguish confirmed from speculative data

### Reporting Structure

Organize findings by category:

1. Domain and DNS information
2. Network infrastructure
3. Personnel and organizational data
4. Technology stack
5. Potential vulnerabilities
6. Social media presence

## Operational Security

When doing OSINT:

Use a VPN or Tor if you want to remain anonymous.

Set up some accounts for your research.

Clear your browser history and cookies.

Be mindful that you are being logged and tracked.

Avoid direct interaction with the target's system.

## Practical Workflow

A typical OSINT workflow:

1. Define scope and objectives
2. Passive reconnaissance (no target interaction)
3. Domain and DNS enumeration
4. Search engine intelligence
5. Social media research
6. Document and metadata collection
7. Technology identification
8. Aggregate and analyze findings
9. Document and report

## Limitations

OSINT is not without its drawbacks:

Some of the data is outdated. Not all of it is reliable. Some is simply not there because it's protected for privacy reasons. You'll have to interpret and analyze the data. And OSINT, of course, cannot replace going out and doing reconnaissance actively.

## Conclusion

The first step in many security assessments is to perform OSINT (Open Source Intelligence) on your target. This allows you to learn about the target's attack surface without setting off any alarms.

Some OSINT best practices include:

1. Don't do anything illegal.

2. Keep good notes.

3. Cross-check your findings with other sources.

4. Organize your data.

5. Be sure to protect your own OSINT activities.

The better job you do with OSINT, the easier the rest of your security assessment will be. If you practice OSINT regularly, you'll also develop an intuition for where useful information tends to be.
