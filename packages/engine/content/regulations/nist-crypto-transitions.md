---
order: 215
title: Cryptographic Algorithm Transitions
kind: reference
implementationStatus: active
citationKey: NIST_CRYPTO_TRANSITIONS
sourceId: NIST-CRYPTO-TRANSITIONS
jurisdiction: US
documentVersion: '2026-12-30'
retrievalUrl: https://csrc.nist.gov/projects/crypto-transitions/timelines
lastReviewed: '2027-01-02'
updateCadence: monthly
summary: NIST's live schedule of when each algorithm is deprecated and disallowed. It supersedes the transition dates in SP 800-131A and IR 8547.
tags:
  - reference
  - us
  - nist
  - pqc
  - transition
requirements:
  - id: small-curves
    title: Elliptic curves smaller than 384 bits are deprecated now and disallowed after 31 December 2027
    mapping: Replace-now findings and the 2027 deadline for P-256 keys, Apex ECDSA-SHA256 signatures and TLS endpoints on 256-bit curves.
  - id: other-quantum-vulnerable
    title: RSA from 2048 bits, finite-field DH in safe-prime groups and curves of 384 bits or more are deprecated after 31 December 2028 and planned to be disallowed after 31 December 2032
    mapping: The 2028 deadline on the remaining RSA, elliptic-curve and key-exchange findings.
  - id: sha-1
    title: SHA-1 outside signatures is deprecated and disallowed after 31 December 2030
    mapping: The 2030 deadline on SHA-1 digest and HMAC-SHA-1 findings.
---
Published on 30 December 2026 alongside the follow-up joint statement from ODNI, ONCD, NSA, CISA and NIST. NIST says its statuses and dates supersede the transition guidelines in SP 800-131A and IR 8547, and that it will update the page as it assesses new research, so check it at every review. The same data is published as JSON and CSV.

"Deprecated" means the algorithm may still be used but carries some security risk. "Disallowed" ends new signatures and new key establishment; verifying existing signatures and recomputing keys for data that is already protected stays allowed as legacy use. A disallowed classical scheme may still be one input to an approved hybrid, for example P-256 combined with ML-KEM, so hybrid TLS key exchange does not have to be removed at these dates. AES at every key size stays acceptable with no end date. DSA signing and finite-field Diffie-Hellman with FIPS 186-type parameters are already disallowed.

NIST's tables do not list X25519, which was never a NIST-approved curve on its own. Findings about X25519 rest on the joint statement instead, which covers prime-field curves other than P-384 and P-521.

The dates apply to NIST standards and so bind US federal use and FIPS-validated products, not every Salesforce customer. European guidance keeps its own dates.
