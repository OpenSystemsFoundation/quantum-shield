---
order: 236
title: "USG Follow-Up Joint Statement on Post-Quantum Cryptography"
kind: reference
implementationStatus: active
citationKey: USG_PQC_STATEMENT_2026
sourceId: USG-PQC-STATEMENT-2026-12-30
jurisdiction: US
documentVersion: '2026-12-30'
retrievalUrl: https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4687735/usg-follow-up-joint-statement-on-post-quantum-cryptography/
lastReviewed: '2027-01-02'
updateCadence: monthly
summary: ODNI, ONCD, NSA, CISA and NIST name the algorithms to move off first - DSA, deprecated Diffie-Hellman groups, pairing-based cryptography, and prime-field elliptic curves other than P-384 and P-521.
tags:
  - reference
  - us
  - nsa
  - nist
  - pqc
  - transition
requirements:
  - id: mitigate-immediately
    title: Mitigate DSA, deprecated Diffie-Hellman groups and pairing-based cryptography immediately
    mapping: Critical finding for identity-provider certificates with a DSA key.
  - id: transition-quickly
    title: Quickly move off prime-field elliptic curves other than P-384 or P-521, such as P-256 and Ed25519
    mapping: Replace-now ranking for 256-bit elliptic-curve keys, Apex ECDSA-SHA256 signatures and TLS key exchange on 256-bit curves.
  - id: interim
    title: Where an interim step is needed, use algorithms that remain approved in NIST's revised guidelines
    mapping: Interim advice to use P-384 or RSA until post-quantum algorithms are available.
---
Published on 30 December 2026 as a follow-up to the joint statement of 2 December, and addressed to the private sector. It says mathematical discoveries by US frontier AI labs "pose a risk to some traditional public key cryptography" and names four groups of algorithms to migrate on an accelerated timeline. DSA, the deprecated Diffie-Hellman groups (such as IKE groups 22, 23 and 24) and pairing-based cryptography are "the most vulnerable and should be mitigated immediately". Elliptic-curve cryptography "should be quickly transitioned".

The statement does not describe the attacks or say how much security is lost, and it does not list RSA, P-384 or P-521. Findings should say the same: these algorithms are officially at risk, the details are not public.

NIST publishes the same text (https://www.nist.gov/news-events/news/2026/12/usg-follow-joint-statement-post-quantum-cryptography).
