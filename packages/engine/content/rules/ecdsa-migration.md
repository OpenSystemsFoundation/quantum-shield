---
order: 30
id: R-ECDSA
title: ECDSA and ECC signatures require PQC migration planning
summary: Advisory-to-deprecation rule for elliptic-curve signing primitives.
description: Elliptic curves below 384 bits are deprecated now and disallowed after 2027 under the NIST transition schedule; larger curves are deprecated after 2028.
implementationStatus: active
appliesTo:
  - certificate
  - connected-app
  - named-credential
  - external-credential
  - external-data-source
  - saml-sso
  - oidc-provider
  - shield-key
overlays:
  - nis2
  - dora
  - cmmc
tags:
  - ecdsa
  - ecc
  - pqc
cases:
  - when:
      - field: algorithm
        op: contains-any
        values:
          - ECDSA
          - ECC
      - field: keySize
        op: lt
        value: 384
    result:
      title: '{{asset.algorithm}}-{{asset.keySize}} — move off this elliptic curve now'
      severity: high
      regulatoryStatus: deprecated-by-date
      migrationPosture: replace-now
      effort: medium
      hndlExposure: false
      currentCrypto: '{{asset.algorithm}}-{{asset.keySize}}'
      recommendedReplacement: >-
        Move to ML-DSA (FIPS 204) where the platform and the relying party support it. Until then, replace the key with P-384 or with RSA of at least 3072 bits (Salesforce-generated certificates offer 4096). NIST still accepts both as an interim, but deprecates them after 2028.
      rationale: >-
        NIST deprecated elliptic curves smaller than 384 bits, including P-256 and Ed25519, on 30 December 2026 and disallows them for new signatures after 31 December 2027 (curves below 224 bits already are). On the same day five US agencies, including the NSA, CISA and NIST, said that discoveries by frontier AI labs put some public-key cryptography at risk and named these curves among the algorithms to move off quickly. They have not published the attack or its cost. Verifying signatures made before the cut-off stays allowed.
      citations:
        - NIST_CRYPTO_TRANSITIONS
        - USG_PQC_STATEMENT_2026
        - NSA_PQC_ADVISORY_2026
        - NIST_FIPS_204
      deadline: '2027-12-31'
  - when:
      - field: algorithm
        op: contains-any
        values:
          - ECDSA
          - ECC
    result:
      title: '{{asset.algorithm}} — plan PQC migration'
      severity: medium
      regulatoryStatus: deprecated-by-date
      migrationPosture: plan-2030
      effort: medium
      hndlExposure: false
      currentCrypto: '{{asset.algorithm}}{{#if asset.keySize}}-{{asset.keySize}}{{/if}}'
      recommendedReplacement: >-
        Plan migration to ML-DSA (FIPS 204). Where a hash-based signature profile is a better fit for long-lived verification, evaluate SLH-DSA (FIPS 205) and use hybrid certificate strategies while ecosystem support catches up. If the key is on a curve below 384 bits (P-256, Ed25519), replace it with P-384 or RSA-3072 or larger now: NIST disallows those curves for new signatures after 2027.
      rationale: >-
        ECDSA on P-384 and larger curves remains acceptable today. NIST's transition schedule of 30 December 2026 deprecates it after 2028 and plans to disallow it after 2032, earlier than the 2030 and 2035 dates in IR 8547 that it replaces. Signature inventories, certificate chains, and relying-party interoperability should be updated before the 2028 deprecation.
      citations:
        - NIST_CRYPTO_TRANSITIONS
        - NSA_CNSA_2_0
        - NIST_FIPS_204
        - NIST_FIPS_205
      deadline: '2028-12-31'
---
Keys on curves below 384 bits are matched first and ranked for replacement now, following the NIST schedule and the joint statement of 30 December 2026; larger curves and keys whose size is not exposed fall through to the planning case.

Elliptic-curve rules are expressed declaratively here so new transition language or alternate replacement standards can be updated by editing the documentation.

Apex signing calls are covered by R-APEX-CRYPTO and TLS cipher-suite names by the TLS probe rules, so this rule does not apply to those asset kinds — one ECDSA call must not produce two findings.
