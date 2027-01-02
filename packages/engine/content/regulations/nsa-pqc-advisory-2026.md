---
order: 235
title: "Immediate Actions to Push Toward Post-Quantum"
kind: reference
implementationStatus: active
citationKey: NSA_PQC_ADVISORY_2026
sourceId: NSA-PQC-ADVISORY-2026-12
jurisdiction: US
documentVersion: '2026-12'
retrievalUrl: https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF
lastReviewed: '2027-01-02'
updateCadence: monthly
summary: NSA advisory telling owners, operators and vendors of US national security systems to immediately accelerate the move to post-quantum cryptography, after frontier AI companies disclosed discoveries affecting some cryptography in use today.
tags:
  - reference
  - us
  - nsa
  - pqc
  - transition
requirements:
  - id: accelerate-now
    title: Accelerate the transition to post-quantum cryptography immediately instead of waiting for the published deadlines
    mapping: Cited where a finding is ranked or worded more urgently than the published dates alone would suggest.
  - id: inventory
    title: Inventory cryptographic dependencies, including public-key algorithms, digital signatures and firmware validation
    mapping: Supports inventory-oriented findings and CBOM output.
  - id: interim-algorithms
    title: Where post-quantum algorithms are not yet available, use RSA-3072 or larger, or P-384, as an interim
    mapping: Used for the interim replacement advice on RSA-2048 and 256-bit elliptic-curve findings.
---
Published in December 2026 alongside an NSA press release and a joint statement from ONCD, NSA and CISA. The agencies say frontier AI companies disclosed "recent discoveries that impact the security of some cryptographic systems currently in use", and that these "do not present an immediate and widespread threat". No company or attack cost has been published.

The advisory is scoped to US national security systems. Until 30 December 2026 its relevance to 256-bit elliptic curves (P-256, X25519, Ed25519) was an inference from public analysis. The follow-up joint statement (`USG_PQC_STATEMENT_2026`) has since named those curves for quick migration, and NIST has deprecated curves below 384 bits (`NIST_CRYPTO_TRANSITIONS`), so findings cite those sources for the algorithms and the dates.

Related official sources: NSA press release (https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) and the joint ONCD, NSA and CISA statement (https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/).
