---
layout: post
title: "When Hospitals Go Dark: Ransomware and the Price of Underfunded Infrastructure"
date: 2026-01-19
---

## 6:32 AM

At 6:32 in the morning on January 13, 2026, the attack was detected. IT staff at AZ Monica hospital in Belgium observed anomalous activity propagating across their network. Within minutes, they shut down all servers across both campuses in Antwerp and Deurne. This was the correct decision. The alternative was worse.

The consequences followed immediately. Seventy scheduled surgeries were cancelled. The emergency department began operating at reduced capacity. Mobile Urgency Groups and Paramedical Intervention Teams became unavailable. Staff could not access patient records and reverted to paper registration. Seven critical patients were transferred to other hospitals. Ambulances were diverted.

A modern medical facility went dark.

Local media reported unverified claims of a ransom demand. Hospital officials have not confirmed the nature of the attack. What they confirmed is this: a twenty-first century hospital was forced to operate as if it were still the twentieth, with the critical difference that every workflow, every protocol, every trained reflex assumes infrastructure that was suddenly gone.

## The Body Count

We do not often speak of ransomware in terms of mortality. We should.

In September 2020, a woman in Germany suffered an aortic aneurysm. The nearest hospital, the University Clinic in Düsseldorf, had been hit by ransomware hours earlier. Its emergency department was closed. She was redirected to a facility 32 kilometers away. By the time she arrived, it was too late. German prosecutors opened a negligent homicide investigation against the unknown attackers.

Her death is often cited as the first directly attributable to ransomware. It will not be the last.

Research from the Ponemon Institute found that over 20% of healthcare organizations experiencing cyberattacks report increased patient mortality following the incident. A study of Medicare data estimated that ransomware attacks contributed to between 42 and 67 patient deaths between 2016 and 2021. This is likely an undercount. A Vanderbilt University researcher suggested that healthcare data breaches may cause as many as 2,100 deaths annually in the United States, particularly among heart attack patients who experience delays in electrocardiograms.

The mechanisms are straightforward. When hospital systems go offline, procedures are delayed. Tests cannot be ordered. Results cannot be retrieved. Patients requiring urgent care are diverted to facilities that may be farther away or already at capacity. Staff must rely on memory and incomplete paper records. Neighboring hospitals absorb redirected patients, creating cascading degradation across entire regions.

AZ Monica is one incident among many. Ransomware attacks against healthcare institutions surged 36% in 2025 compared to the previous year. The healthcare sector now accounts for over one third of all reported incidents. By some projections, 60% of health systems will experience disrupted care delivery due to ransomware by the end of 2026.

These are recurring events with documented impacts on patient survival. Every cancelled surgery, every diverted ambulance, every inaccessible medical record is a roll of the dice with someone's life.

## The Perfect Victim

Hospitals are ideal ransomware targets. Consider the calculation from the attacker's perspective.

Healthcare institutions hold highly sensitive data: medical histories, diagnoses, prescriptions, insurance information. This data has value on the black market, but more importantly, it creates leverage. Unlike a retail breach, where customers may never notice their data was stolen, a hospital knows immediately when it loses access to patient records. The impact is visible, urgent, and potentially lethal.

Hospitals also have minimal tolerance for downtime. A manufacturing plant might absorb days of disruption. A hospital cannot. When systems controlling patient records, medication dispensing, and diagnostic imaging become unavailable, pressure to restore operations becomes overwhelming. This urgency translates directly into willingness to pay.

The data confirms this logic. Average ransom payments in healthcare reach $4.4 million. Even as overall payment rates decline, hospitals remain profitable targets at scale.

But the vulnerability runs deeper than incentive structures. Healthcare infrastructure is genuinely fragile in ways that reflect decades of underinvestment.

The average hospital dedicates less than six percent of its IT budget to cybersecurity, which translates to a fraction of overall revenue. Many operate on margins so thin that security competes directly with patient care for resources. Public hospitals serving underserved communities face the starkest version of this tradeoff.

The consequences are predictable: systems running unsupported software because replacement is unaffordable. Patches deferred because downtime for maintenance is operationally impossible. Staff untrained in security basics because training budgets were cut. Backups inadequate because storage is expensive.

The attack vectors reflect this neglect. Remote Desktop Protocol exposed to the internet without multi-factor authentication. Phishing emails to staff who receive dozens of legitimate external messages daily. Vulnerabilities in VPN appliances that sit unpatched for months because taking them offline would disrupt operations. The Change Healthcare breach in 2024, which exposed 190 million Americans, began with stolen credentials and a Citrix portal lacking basic access controls. The technical failures are rarely sophisticated. They are the predictable consequences of chronic underinvestment.

Medical devices compound the problem. Infusion pumps, imaging equipment, and monitoring systems are increasingly networked. Many run legacy operating systems that cannot be patched without voiding regulatory approvals or manufacturer warranties. These devices may be inherently vulnerable with no practical remediation path. They sit on the same networks as patient data, creating attack surfaces that security teams cannot fully control.

## A Pattern That Does Not Break

In May 2017, WannaCry ransomware struck the UK National Health Service. Over one third of NHS trusts were affected. An estimated 19,000 appointments and operations were cancelled. Staff reverted to pen and paper. The financial cost exceeded £92 million.

The NHS was not the intended target. WannaCry spread indiscriminately, exploiting a Windows vulnerability for which Microsoft had released a patch two months earlier. Many NHS systems had not applied it. Prior to the attack, none of the 88 NHS trusts inspected for cybersecurity had passed their assessments.

The lessons were clear. Reports were written. Recommendations were issued. Investment increased. The government allocated funds for infrastructure upgrades. A Cyber Handbook was developed.

And here we are in 2026, watching hospitals go dark.

The Düsseldorf attackers had not meant to target a hospital. Their ransom note was addressed to the affiliated university. When police informed them that patient safety was at risk, they provided decryption keys without further extortion. This detail is sometimes cited as evidence that ransomware operators have limits. I find it less reassuring. The woman was already dead. The limits came too late.

## The Economics of Neglect

Security requires investment. That investment follows the distribution of resources in the broader economy.

Well-funded private hospital systems can afford enterprise detection tools, dedicated security staff, rapid incident response, and regular infrastructure replacement. Public hospitals serving poor communities often cannot. Rural facilities operating on razor-thin margins sometimes cannot afford full-time IT staff at all, let alone specialized security expertise.

The attackers face no such constraints. Ransomware-as-a-Service platforms democratize sophisticated attack capabilities. A subscription grants access to malware, infrastructure, negotiation support, and customer service. Technical barriers to entry have effectively disappeared. Groups like Qilin now exceed the activity levels of former leaders like LockBit. Analysts predict 2026 will be the first year when new ransomware groups operating outside Russia outnumber those within it.

The globalization and professionalization of ransomware means attacks are not slowing down. They are accelerating.

Meanwhile, healthcare institutions compete for cybersecurity talent against every other industry, with salaries constrained by the same budget pressures that limit all their spending. The global shortage of skilled security professionals hits particularly hard where resources are already insufficient.

The result is a structural asymmetry. Attackers improve continuously. Defenders are trapped under chronic resource constraints. Each successful attack generates funds for developing better attacks. Defensive investments struggle to keep pace or are simply impossible for institutions that cannot afford them.

I am describing a market failure, though the term feels inadequate for a failure measured in human lives.

## Why This Continues

Hospital cybersecurity is underfunded because hospitals are underfunded. Public institutions face chronic constraints that force constant prioritization. When every budget line is contested, security investments compete against hiring nurses, buying medications, maintaining facilities. The benefits of security are probabilistic and invisible when nothing goes wrong. The benefits of an additional nurse are immediate and visible every day.

This is not individual failure. It is systemic. Societies choose how to fund healthcare. They choose what regulatory standards to mandate and whether to provide resources for compliance. They choose whether to hold technology vendors accountable for security of the devices they sell to hospitals.

What actually happens is different from what could happen. Security remains underfunded. Legacy systems remain in production. When attacks occur, there is shock, there are pledges, there is momentary attention. Then the news cycle moves on and the structural conditions remain unchanged.

I do not suggest hospitals are blameless. Many make poor security decisions even within existing constraints. Leadership often fails to prioritize cybersecurity until an incident forces the issue. Internal politics deprioritize IT concerns. These failures are real.

They are also failures that occur within systems designed to produce them. Individual hospitals cannot solve problems that require collective action: adequate public funding, regulatory mandates with resources attached, vendor accountability. Blaming hospitals for systemic underfunding is convenient for those who prefer not to address the system.

## What Would Actually Help

The standard recommendations are correct as far as they go. Patch promptly. Segment networks. Maintain offline backups. Train staff. Plan for incidents. These measures reduce risk. They are necessary conditions for security.

They are not sufficient conditions when the core problem is resource constraint. A hospital that cannot afford to take systems offline for patching cannot patch promptly. A hospital that cannot hire security staff cannot segment networks properly. A hospital that cannot afford redundant storage cannot maintain adequate backups. Telling underfunded institutions to simply do better is not a solution. It is an abdication.

Real solutions require confronting uncomfortable facts. Medical device manufacturers ship products with known vulnerabilities and face no consequences. Software vendors sell systems to hospitals without ongoing security support. Insurance companies profit from healthcare while contributing nothing to its security. The federal government mandates HIPAA compliance but provides no funding to achieve it. Each of these actors could be held accountable. None of them are.

Addressing healthcare cybersecurity requires addressing healthcare funding. This means public investment in infrastructure, including digital infrastructure. It means regulatory requirements with funding attached, so mandates are not unfunded burdens on institutions already stretched beyond capacity. It means holding vendors liable when their negligence contributes to patient harm.

I am not optimistic that these changes will happen quickly. The medical device lobby is well-funded. The software industry resists liability. Healthcare systems lack the political power of industries that receive generous government support. The patients who bear the costs are diffuse and unorganized. They will never connect their delayed treatment to a policy decision made years earlier.

But I want to be clear about the nature of the problem. It is political before it is technical. The solutions exist. The knowledge exists. What does not exist is the will to impose costs on powerful actors who benefit from the current arrangement.

## Conclusion

The attack on AZ Monica will fade from public attention within weeks. Another hospital will be hit. More surgeries will be cancelled. More ambulances will be diverted. Some patients will die who would not have died otherwise.

We have seen this pattern before. WannaCry in 2017. Düsseldorf in 2020. Universal Health Services in 2020. Scripps Health in 2021. CommonSpirit in 2022. Ardent Health in 2023. Change Healthcare in 2024. Kyowon this month. The incidents blur together. The lessons are restated. The funding does not materialize. The pattern continues.

Ransomware attacks on healthcare are no longer exceptional. They are background noise in a healthcare system that has accepted a certain level of preventable harm as the cost of doing business. The harm is not evenly distributed. It falls disproportionately on patients served by underfunded institutions, which means disproportionately on the poor, the rural, and the marginalized.

I do not know what level of harm would be sufficient to change this. The deaths have not been enough. The cancelled surgeries have not been enough. Perhaps nothing will be enough until the harm is visible to those with the power to address it.

Until then, hospitals will continue to go dark. And in the dark, people will die.
