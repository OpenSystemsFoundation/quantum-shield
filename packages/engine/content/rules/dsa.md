---
order: 15
id: R-DSA
title: DSA keys must be replaced now
summary: Immediate failure rule for the classic Digital Signature Algorithm.
description: DSA is disallowed for new signatures by NIST and named by US agencies among the algorithms to mitigate immediately.
implementationStatus: active
appliesTo:
  - certificate
  - saml-sso
  - oidc-provider
overlays:
  - nis2
  - dora
tags:
  - dsa
  - current-failure
cases:
  - when:
      - field: algorithm
        op: equals
        value: DSA
    result:
      title: DSA key in active use — replace it now
      severity: critical
      regulatoryStatus: already-non-compliant
      migrationPosture: replace-now
      effort: medium
      hndlExposure: false
      currentCrypto: DSA{{#if asset.keySize}}-{{asset.keySize}}{{/if}}
      recommendedReplacement: >-
        Ask the owner of the identity provider to issue a new signing certificate with an RSA key of at least 3072 bits or a P-384 key, then update it in Salesforce. Plan ML-DSA (FIPS 204) once both sides support it.
      rationale: >-
        NIST disallows DSA for new signatures. On 30 December 2026 five US agencies, including the NSA, CISA and NIST, listed DSA among the most vulnerable algorithms, to be mitigated immediately, after discoveries by frontier AI labs. They have not published the attack or its cost. Whoever can forge this signature can sign in as any user the identity provider vouches for.
      citations:
        - USG_PQC_STATEMENT_2026
        - NIST_CRYPTO_TRANSITIONS
        - NIST_FIPS_204
---
Salesforce does not generate DSA certificates. The one place the scan can meet a DSA key is the identity provider certificate on a SAML single sign-on configuration, which the customer uploads.

The other algorithms the joint statement calls most vulnerable, deprecated Diffie-Hellman groups and pairing-based cryptography, do not appear in Salesforce metadata. The TLS probe rules mention finite-field Diffie-Hellman where an endpoint negotiates it.
