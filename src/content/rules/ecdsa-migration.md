---
order: 30
id: R-ECDSA
title: ECDSA and ECC signatures require PQC migration planning
summary: Advisory-to-deprecation rule for elliptic-curve signing primitives.
description: ECDSA and related ECC signing primitives are approved today, deprecated after 2030 and disallowed after 2035 under NIST IR 8547.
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
        value: 257
    result:
      title: '{{asset.algorithm}}-{{asset.keySize}} — move off 256-bit elliptic curves now'
      severity: high
      regulatoryStatus: deprecated-by-date
      migrationPosture: replace-now
      effort: medium
      hndlExposure: false
      currentCrypto: '{{asset.algorithm}}-{{asset.keySize}}'
      recommendedReplacement: >-
        Move to ML-DSA (FIPS 204) where the platform and the relying party support it. Until then, replace the key with P-384 or with RSA of at least 3072 bits (Salesforce-generated certificates offer 4096), the interim the December 2026 NSA advisory points to.
      rationale: >-
        In December 2026 the NSA told US national security systems to accelerate the move to post-quantum cryptography after frontier AI companies disclosed discoveries affecting some cryptography in use today. The agencies say this is not an immediate, widespread threat and have not named the algorithms. Public analysis of the advisory reads it as a sign that 256-bit curves (P-256, Ed25519) may be weaker than assumed against classical attack, not only against a future quantum computer. That is an inference, not a confirmed break, but it makes 256-bit curves the first public-key algorithms to replace. NIST IR 8547 still deprecates them after 2030.
      citations:
        - NSA_PQC_ADVISORY_2026
        - NIST_IR_8547
        - NIST_FIPS_204
      deadline: '2030-12-31'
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
        Plan migration to ML-DSA (FIPS 204). Where a hash-based signature profile is a better fit for long-lived verification, evaluate SLH-DSA (FIPS 205) and use hybrid certificate strategies while ecosystem support catches up. If the key is on a 256-bit curve (P-256, Ed25519), replace it with P-384 or RSA-3072 or larger now rather than waiting for the migration.
      rationale: >-
        ECDSA and related ECC signatures remain approved today. NIST IR 8547 deprecates all quantum-vulnerable digital signature algorithms after 2030 and disallows them under NIST standards after 2035; NSA CNSA 2.0 sets earlier dates for US national security systems only, and the December 2026 NSA advisory asks them to move faster still. Signature inventories, certificate chains, and relying-party interoperability should be updated before the 2030 deprecation.
      citations:
        - NIST_IR_8547
        - NSA_CNSA_2_0
        - NSA_PQC_ADVISORY_2026
        - NIST_FIPS_204
        - NIST_FIPS_205
      deadline: '2030-12-31'
---
Keys on curves of 256 bits or less are matched first and ranked for replacement now, following the December 2026 NSA advisory; larger curves and keys whose size is not exposed fall through to the plan-for-2030 case.

Elliptic-curve rules are expressed declaratively here so new transition language or alternate replacement standards can be updated by editing the documentation.

Apex signing calls are covered by R-APEX-CRYPTO and TLS cipher-suite names by the TLS probe rules, so this rule does not apply to those asset kinds — one ECDSA call must not produce two findings.
