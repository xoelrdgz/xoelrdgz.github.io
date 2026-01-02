---
layout: post
title: "The Credential Economy: Infostealers and the Industrialization of Access"
date: 2025-08-15
---

## Sixteen Billion Reasons to Care

In June 2025, researchers confirmed the existence of a credential mega-leak containing over 16 billion login credentials. The data included usernames and passwords for Google, Apple, Facebook, GitHub, Telegram, VPN services, and government platforms. Unlike previous mega-breaches that recycled old data from historic incidents, this collection was fresh. The credentials came from millions of individual devices infected with infostealer malware, harvested in real time and aggregated into a dataset of unprecedented scale.

This leak represents something different from a traditional breach. No single company was compromised. No database was exfiltrated. Instead, millions of users had their devices infected by malware designed specifically to steal credentials. The data was compiled from these individual thefts and circulated on underground forums. By the time researchers discovered the aggregate dataset, the damage had already been done: billions of credentials in the hands of whoever could afford to buy them.

## How Infostealers Work

The major infostealer families operating in 2025 include Redline, Raccoon, and Vidar. These threats are well-established. They have evolved over years into sophisticated, reliable tools for credential extraction.

Redline aggressively targets browser data, extracting saved passwords, credit card information, and autofill data from Chromium and Firefox-based browsers. It obtains decryption keys from browser database files to access encrypted credentials. Beyond browsers, Redline harvests cryptocurrency wallets, VPN configurations, and session tokens from applications like Discord and Steam. It uses process hollowing to inject malicious code into legitimate Windows processes, evading detection by security software.

Raccoon Stealer performs SQL queries against browser databases to extract saved credentials, credit cards, and browsing history. Version 2.0, rewritten in C/C++, expanded its targeting to include password managers like Bitwarden and 1Password, as well as cryptocurrency wallets. It includes anti-analysis features: checking for debugging environments and refusing to execute on systems with Russian language settings.

Vidar represents the current evolution of this malware category. Written in C with a multithreaded architecture, it achieves faster data exfiltration while evading detection. Recent versions can bypass Chrome's AppBound encryption through direct memory injection, accessing credentials that are supposed to be protected by hardware-backed security. Vidar targets cloud service tokens, gaming platforms, and messaging applications including Discord and Telegram. It also extracts two-factor authentication data, undermining one of the primary defenses against credential theft.

## The Malware-as-a-Service Economy

These infostealers operate under a subscription model. Raccoon costs approximately $200 per month. Vidar is similarly priced. The operators provide customer support, regular updates, and user-friendly control panels for managing stolen data. This is malware as a service: professionally developed, commercially marketed, and accessible to anyone willing to pay.

The accessibility matters. Running an infostealer campaign once required technical skill. Today, the barrier to entry is financial rather than technical. A would-be criminal with a few hundred dollars and basic instructions can deploy campaigns targeting thousands of users. The stolen credentials are then sold on dark web markets and Telegram channels, where buyers purchase access based on their specific interests: banking credentials, crypto wallets, corporate VPN accounts.

This industrialization of credential theft has transformed the threat landscape. In 2025, credential theft became the leading attack vector for cybercriminals, surpassing ransomware and DDoS in frequency. Stolen credentials and session cookies were implicated in 86% of breaches. Over 54% of ransomware victims had their domain credentials appear on infostealer marketplaces before the attack. The infostealers provide initial access; the ransomware operators monetize it.

## Why Multi-Factor Authentication Is Not Enough

Security advice typically emphasizes multi-factor authentication as the solution to credential theft. If attackers have your password, MFA should block unauthorized access. In theory, this is correct. In practice, modern infostealers have adapted.

The key is session tokens. When you authenticate to a web application, the server issues a session token stored as a cookie in your browser. This token proves that you have already authenticated. Infostealers harvest these cookies along with passwords. An attacker who possesses your session token can bypass MFA entirely: they do not need to authenticate because the stolen token proves they already have. They can access your accounts directly, without triggering any additional verification.

MFA itself works as designed. The limitation lies in how session management is deployed in practice. Session management is the actual vulnerability. Yet most security guidance focuses on password strength and MFA adoption, creating a false sense of security for users who have done everything they were told to do.

## The Defense Asymmetry

Defending against infostealers is possible. Enterprise security tools can detect and block known malware families, monitor for suspicious behavior, and require frequent reauthentication to limit session token lifetime. This protection requires significant investment: commercial endpoint detection, threat intelligence subscriptions, security operations staff to monitor alerts.

Individual users rarely have access to equivalent protections. Consumer antivirus provides some defense against known signatures, but sophisticated infostealers update frequently to evade detection. Most users cannot evaluate whether their security software is sufficient against current threats. They depend on whatever protection their operating system or antivirus vendor provides, with limited visibility into their actual risk.

Small businesses face a particularly difficult position. They have assets worth stealing, including customer data, financial accounts, and access to larger partners, but rarely have budget for enterprise security tools or dedicated security staff. They are targets without defenses: easier to compromise than large enterprises, yet connected enough to provide value to attackers.

This asymmetry is structural. Defense requires resources. Those resources are unequally distributed. The result is that security becomes another axis of inequality: those who can afford protection receive it, while those who cannot remain exposed.

## Conclusion

The credential economy operates like any other market. Supply comes from infostealer operators who harvest credentials at industrial scale. Demand comes from attackers seeking initial access for fraud, ransomware, or espionage. Prices fluctuate based on credential quality: corporate VPN access commands higher prices than consumer email accounts.

I find this market structure instructive. We often discuss cybersecurity in technical terms, as a contest between attackers and defenders mediated by software. The credential economy reveals it as something more familiar: an extractive industry in which data is the raw material, and those who cannot protect themselves are the resource to be exploited. The technology is sophisticated. The underlying dynamic is as old as exploitation itself.
