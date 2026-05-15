---
layout: post
title: "The Credential Economy"
description: "How stolen credentials became a tradeable commodity, and why the cost falls hardest on people with the least protection."
date: 2025-08-15
---

## Sixteen Billion Logins, One Old Pattern

In June 2025, [Cybernews reported](https://cybernews.com/security/billions-credentials-exposed-infostealers-data-leak/) a credential corpus with more than 16 billion records, much of it stitched together from infostealer logs and older leaks. [AP](https://apnews.com/article/2a758a40c398b0a68fb2371a522f70ed) was careful about the obvious caveat: the data appeared to come from a pile of exposed datasets, probably full of duplicates, gathered from many compromises over time.

That caveat matters because it makes the story more honest. This was the normal internet doing what it now does very well: pushing risk downward until it lands on workers, households, freelancers, students, small firms, and anyone else whose life has been moved into accounts controlled by platforms, employers, and vendors.

When a corporation gets breached, the coverage usually knows where to look. There is a company name, a regulator, a stock price, maybe a fine. When credentials are pulled from infected laptops one by one, the damage spreads out and becomes harder to see. The theft is scattered across millions of machines, while the money and leverage collect somewhere else. That's the part worth staring at.

## How Infostealers Actually Work

The families behind this have been documented for years. RedLine, Raccoon, Vidar, Lumma, Stealc, the names change, disappear, come back, get copied. The business stays recognizable. These tools go after the boring parts of digital life because the boring parts are where the money is: browser stores, cookies, autofill data, saved passwords, crypto wallets, chat tokens, password manager files where they can reach them.

There is a nasty simplicity to it. A person installs a cracked program, clicks a fake update, lands on a poisoned ad, or opens the wrong attachment after a long shift. The malware runs, grabs what it can, and packages the machine as a product. Passwords matter, and cookies often matter just as much. A live session can let someone walk into an account before the second factor appears, because the website already thinks the user proved themselves.

Security vendors have been publishing technical writeups for years, and Google has been trying to harden Chrome against this exact kind of theft. Then new variants adapt. [SC Media's coverage of Trend Micro's Vidar 2.0 analysis](https://www.scworld.com/news/vidar-stealer-2-0-what-to-know-about-new-infostealer-features) described a version aimed at bypassing Chrome App-Bound Encryption, which is the kind of detail that should kill the fantasy that this is all just careless clicking. The infected endpoint is raw material for a market.

## Malware as a Subscription Business

The economic model is embarrassingly familiar. Some stealers have been sold on subscription terms that look like a crooked version of SaaS: monthly fees, updates, operator support, dashboards, documentation. Entry into the market takes money, basic discipline, and a willingness to treat other people's lives as inventory.

Telegram channels and dark web forums handle a lot of the distribution layer. Buyers search logs by domain, geography, application type, or corporate access level because they are shopping for use value. A verified VPN account is worth more than a dead consumer login. A fresh cloud admin session is worth more than a reused password on a forgotten forum. The price tells you what kind of harm the market expects to extract next.

[Verizon's 2025 DBIR](https://www.verizon.com/business/resources/T110/reports/2025-dbir-data-breach-investigations-report.pdf) puts numbers behind the pattern. Credential abuse remained one of the leading initial attack vectors, and Verizon's infostealer analysis found corporate logins sitting inside compromised devices, including unmanaged machines that mixed personal and business access. That last bit is brutal because it describes a very normal work setup: people using whatever device they have, across whatever boundary the company pretends exists.

## Why MFA Does Not Close the Loop

People should still use multi-factor authentication. Password managers are good. Passkeys are usually better when a service supports them. The public script often stops there, as if an authenticator app turns security into a private morality test.

Once a service authenticates you, it usually stores that state in a session token, often a cookie sitting in the browser. Infostealers grab those too. If an attacker gets a live token, the MFA flow may stay out of sight. This is how people who followed the official advice can still get locked out of accounts they protected properly. Their behavior was ordinary. The threat model sold to them was too narrow.

That gap is political. A lot of security commentary still slides into quiet blame, telling users to do the right things and then treating every compromise as proof of personal failure. It's convenient. It protects vendors whose products default to long-lived sessions, platforms that benefit from constant login persistence, and employers who blur the line between personal devices and business access because it's cheaper than proper equipment and support.

## Security Is Distributed Unequally

Large enterprises have options. They can pay for EDR, shorter-lived sessions, device management, detection teams, threat intel feeds, incident response retainers, and people whose job is to look for the behavior infostealers leave behind. Those defenses are imperfect, sometimes badly configured, sometimes sold with too much confidence. Still, they exist.

Most people live in a different world. They have whatever antivirus came preinstalled, whatever browser defaults survived the last update, and whatever advice they had time to absorb between work, rent, childcare, paperwork, exhaustion, all the ordinary pressure left out of a security awareness slide. Small businesses sit in an especially ugly spot. They hold payroll logins, invoices, tax records, supplier portals, and customer data, while the security function often falls to an overworked generalist or a consultant called in when the problem is already expensive.

So the market that sells digital efficiency keeps reproducing a basic class fact. People with money buy layers of defense. Everyone else gets told to be vigilant. When credential theft becomes a common path into fraud, extortion, and workplace compromise, that difference stops being abstract very quickly.

## A Commodity Market in Human Access

The language of "cybercrime" can make this sound more exotic than it is. Strip away the jargon and the structure is familiar. Access is stolen at scale, sorted, priced, and resold to whoever can squeeze value from it. A verified corporate VPN account, fresh cookies for a cloud admin console, or a mailbox tied to invoicing workflows can all fetch more than an ordinary consumer login because the downstream profit is higher.

The people whose devices are mined for credentials rarely see much upside from the digital systems wrapped around them. They provide the data, bear the insecurity, lose the account, lose the hours, sometimes lose the money, and then get lectured about hygiene after the fact. Meanwhile the strongest actors in the ecosystem, platform companies, security vendors, and employers who require constant digital dependence, keep externalizing the cost of weak defaults and insecure design.

The credential economy is ugly because it is ordinary. It takes daily dependence on networked systems, mixes it with uneven protection, and turns access into merchandise. The mechanism is plain enough, really. It's extraction with updated tooling, and it will keep working as long as responsibility flows downward while profit flows up.
