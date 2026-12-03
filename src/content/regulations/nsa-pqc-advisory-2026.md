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
lastReviewed: '2026-12-03'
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
    mapping: Cited where a finding is ranked or worded more urgently than the NIST IR 8547 dates alone would suggest.
  - id: inventory
    title: Inventory cryptographic dependencies, including public-key algorithms, digital signatures and firmware validation
    mapping: Supports inventory-oriented findings and CBOM output.
  - id: interim-algorithms
    title: Where post-quantum algorithms are not yet available, use RSA-3072 or larger, or P-384, as an interim
    mapping: Used for the interim replacement advice on RSA-2048 and 256-bit elliptic-curve findings.
---
Published in December 2026 alongside an NSA press release and a joint statement from ONCD, NSA and CISA. The agencies say frontier AI companies disclosed "recent discoveries that impact the security of some cryptographic systems currently in use", and that these "do not present an immediate and widespread threat". No algorithm, company or attack cost has been published.

The advisory is scoped to US national security systems and does not change the CNSA 2.0 or NIST IR 8547 dates. Public analysis (Filippo Valsorda, "What to Make of the NSA Advisory", December 2026) reads it as a sign that 256-bit elliptic curves (P-256, X25519, Ed25519) may be weaker than assumed against classical attack, while RSA is not singled out and ML-KEM and ML-DSA remain the migration target. That reading is an inference, not a confirmed break, so findings that rely on it say so.

Related official sources: NSA press release (https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) and the joint ONCD, NSA and CISA statement (https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/).
