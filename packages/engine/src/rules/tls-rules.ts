import { cite } from './citations.js';
import type { Rule } from './types.js';

/**
 * Inline rules that fire against `tls-endpoint` assets produced by the live
 * TLS prober. These rules are code-defined rather than Markdown-defined
 * because they describe runtime handshake observations, not policy text; the
 * MD → rule-catalog sync pipeline is reserved for regulatory sources.
 *
 * Every probe runs from the machine executing `qshield`, not from Salesforce.
 * A result therefore describes what the *endpoint* supports. It does not say
 * what Salesforce's own outbound callout stack negotiates with that endpoint.
 */

/**
 * Sentence appended to TLS findings so readers do not mistake the probe's
 * view for the Salesforce callout's view.
 */
const PROBE_VANTAGE_NOTE =
  'This result comes from a handshake made by the machine running the scan, not by Salesforce. Salesforce has not announced NIST post-quantum algorithms in its core services, so Salesforce callouts to this endpoint should still be assumed to use classical key establishment.';

/**
 * OpenSSL-style TLS 1.2 cipher names encode the key exchange as a prefix
 * (ECDHE-…, DHE-…). Names without one, such as `AES256-GCM-SHA384` or
 * `DES-CBC3-SHA`, use static RSA key transport: no forward secrecy.
 * TLS 1.3 names (`TLS_AES_…`) never use RSA key exchange.
 */
export function isStaticRsaKeyExchange(cipher: string | undefined): boolean {
  if (!cipher) return false;
  if (/^TLS_/i.test(cipher)) return false;
  if (/^(ECDHE|DHE|EDH|ECDH|DH|ADH|AECDH)-/i.test(cipher)) return false;
  if (/PSK|SRP|anon/i.test(cipher)) return false;
  return true;
}

/**
 * Classical 256-bit elliptic-curve key-exchange groups. The joint statement of
 * 30 December 2026 asks to move off prime-field curves other than P-384 and
 * P-521 quickly, and NIST disallows P-256 key establishment after 2027. NIST's
 * tables do not list X25519, so the note below does not claim that they do.
 */
const CLASSICAL_256_BIT_GROUPS = /^(x25519|p-?256|secp256r1|prime256v1)$/i;

export function isClassical256BitGroup(group: string | undefined): boolean {
  return !!group && CLASSICAL_256_BIT_GROUPS.test(group.trim());
}

const SMALL_CURVE_NOTE =
  'The endpoint agreed its keys on a 256-bit elliptic curve. On 30 December 2026 five US agencies, including the NSA, CISA and NIST, named prime-field curves other than P-384 and P-521 among the algorithms to move off quickly, after discoveries by frontier AI labs; they have not published the attack or its cost. NIST disallows new key establishment on curves below 384 bits, such as P-256, after 31 December 2027. A hybrid that combines such a curve with ML-KEM stays allowed.';

/** Last day NIST allows new key establishment on curves below 384 bits. */
const SMALL_CURVE_DEADLINE = '2027-12-31';
/** NIST deprecates RSA, safe-prime DH and larger curves after this day. */
const CLASSICAL_KEX_DEADLINE = '2028-12-31';

/** TLS 1.2 suites with finite-field Diffie-Hellman; the probe cannot see the group. */
const FINITE_FIELD_DH = /^(DHE|EDH)-/i;
const FINITE_FIELD_DH_NOTE =
  'The endpoint chose finite-field Diffie-Hellman and the scan cannot see which group. The same statement puts deprecated Diffie-Hellman groups among the most vulnerable algorithms, to be mitigated immediately, so check the group or disable DHE cipher suites now.';

function staticRsaKexRule(): Rule {
  return {
    id: 'R-TLS-RSA-KEX',
    description: 'Endpoint negotiated static RSA key exchange — no forward secrecy.',
    matches(asset) {
      if (asset.kind !== 'tls-endpoint') return null;
      if (!asset.tlsVersion || asset.tlsVersion === 'TLSv1.3') return null;
      if (!isStaticRsaKeyExchange(asset.algorithm)) return null;
      return {
        title: `Static RSA key exchange (${asset.algorithm}) — no forward secrecy`,
        severity: 'critical',
        regulatoryStatus: 'already-non-compliant',
        migrationPosture: 'replace-now',
        effort: 'medium',
        hndlExposure: true,
        currentCrypto: `${asset.tlsVersion} · ${asset.algorithm} (RSA key transport)`,
        recommendedReplacement:
          'Disable non-ECDHE cipher suites on the endpoint and require TLS 1.3. Salesforce explicitly recommends moving integrations off RSA key exchange.',
        rationale:
          `With static RSA key exchange every session key is encrypted to the server's long-term RSA key. Anyone who records the traffic today can decrypt all of it once that one key is recovered, whether by theft today or by Shor's algorithm later. That makes it the worst case for store-now-decrypt-later. NIST already disallows this kind of RSA key transport for new connections. ${PROBE_VANTAGE_NOTE}`,
        citations: cite('SALESFORCE_PQC_2026', 'NIST_SP_800_52', 'NIST_CRYPTO_TRANSITIONS', 'BSI_TR_02102_1', 'NIS_CG_PQC_ROADMAP'),
      };
    },
  };
}

/**
 * TLS 1.0 and 1.1 are not a migration item: NIST SP 800-52 Rev. 2 requires
 * TLS 1.2 as the minimum and RFC 8996 formally deprecated both versions.
 */
function obsoleteTlsRule(): Rule {
  return {
    id: 'R-TLS-OBSOLETE',
    description: 'Endpoint negotiated TLS 1.0 or 1.1 — obsolete protocol version.',
    matches(asset) {
      if (asset.kind !== 'tls-endpoint') return null;
      if (asset.tlsVersion !== 'TLSv1' && asset.tlsVersion !== 'TLSv1.1') return null;
      return {
        title: `Endpoint negotiated ${asset.tlsVersion} — obsolete TLS version`,
        severity: 'critical',
        regulatoryStatus: 'already-non-compliant',
        migrationPosture: 'replace-now',
        effort: 'medium',
        hndlExposure: true,
        currentCrypto: `${asset.tlsVersion}${asset.algorithm ? ` · ${asset.algorithm}` : ''}`,
        recommendedReplacement:
          'Upgrade the endpoint to TLS 1.3 (TLS 1.2 at the very least) and disable TLS 1.0 and 1.1. Salesforce itself refuses outbound callouts below TLS 1.2, so an integration that depends on this endpoint is either already failing or reaches it another way.',
        rationale:
          `TLS 1.0 and 1.1 rely on SHA-1/MD5 constructions and lack modern cipher suites. NIST SP 800-52 Rev. 2 sets TLS 1.2 as the minimum and BSI TR-02102 excludes both versions. ${PROBE_VANTAGE_NOTE}`,
        citations: cite('NIST_SP_800_52', 'BSI_TR_02102_1'),
      };
    },
  };
}

function tlsVersionRule(): Rule {
  return {
    id: 'R-TLS-1_2-SNDL',
    description: 'Endpoint accepts TLS 1.2 — exposed to store-now-decrypt-later harvesting.',
    matches(asset) {
      if (asset.kind !== 'tls-endpoint') return null;
      if (!asset.tlsVersion) return null;
      if (asset.tlsVersion === 'TLSv1.3') return null;
      // TLS 1.0 / 1.1 are reported by R-TLS-OBSOLETE instead.
      if (asset.tlsVersion !== 'TLSv1.2') return null;
      const weakCurve = isClassical256BitGroup(asset.kexGroup);
      const notes = [
        weakCurve ? SMALL_CURVE_NOTE : '',
        FINITE_FIELD_DH.test(asset.algorithm ?? '') ? FINITE_FIELD_DH_NOTE : '',
        PROBE_VANTAGE_NOTE,
      ].filter(Boolean);
      return {
        title: `Endpoint negotiated ${asset.tlsVersion} — PQC hybrid KEMs unavailable before TLS 1.3`,
        severity: 'high',
        regulatoryStatus: 'deprecated-by-date',
        migrationPosture: weakCurve ? 'replace-now' : 'plan-2030',
        effort: 'medium',
        hndlExposure: true,
        currentCrypto: `${asset.tlsVersion}${asset.kexGroup ? ` · KEX ${asset.kexGroup}` : ''}`,
        recommendedReplacement:
          'Require TLS 1.3 on the endpoint and negotiate a hybrid KEM such as X25519MLKEM768 or SecP256r1MLKEM768. Upgrade the upstream server (or put a TLS 1.3-terminating reverse proxy in front of it) and disable TLS 1.2 for outbound callouts where the partner supports it.',
        rationale:
          `TLS 1.2 key establishment relies on classical ECDHE / RSA which Shor's algorithm breaks outright once a cryptographically relevant quantum computer exists. Salesforce callouts to this endpoint are candidates for store-now-decrypt-later harvesting. ${notes.join(' ')}`,
        citations: cite('ENISA_PQC_2024', 'NCSC_NL_PQC', 'NIST_FIPS_203', 'NIST_SP_800_52', 'NIS_CG_PQC_ROADMAP', 'SALESFORCE_PQC_2026', 'NIST_CRYPTO_TRANSITIONS', 'USG_PQC_STATEMENT_2026'),
        deadline: weakCurve ? SMALL_CURVE_DEADLINE : CLASSICAL_KEX_DEADLINE,
      };
    },
  };
}

function hybridKemRule(): Rule {
  return {
    id: 'R-TLS-NO-HYBRID-KEM',
    description: 'TLS 1.3 negotiated without a hybrid post-quantum KEM.',
    matches(asset) {
      if (asset.kind !== 'tls-endpoint') return null;
      if (asset.tlsVersion !== 'TLSv1.3') return null;
      // Only fire when we KNOW the endpoint refused hybrid KEMs: the probe
      // offered only hybrid groups and the server refused each one.
      // `undefined` means the probing client could not offer ML-KEM groups
      // itself (OpenSSL < 3.5) or that handshake failed for a network
      // reason, so the endpoint's capability is unknown — reporting a
      // finding would state a fact about the server that is actually a
      // limitation of the client.
      if (asset.hybridKem !== false) return null;
      const weakCurve = isClassical256BitGroup(asset.kexGroup);
      return {
        title: `TLS 1.3 without hybrid KEM — still exposed to harvest-now-decrypt-later`,
        severity: weakCurve ? 'high' : 'medium',
        regulatoryStatus: 'deprecated-by-date',
        migrationPosture: weakCurve ? 'replace-now' : 'plan-2030',
        effort: 'medium',
        hndlExposure: true,
        currentCrypto: `TLS 1.3 · ${asset.kexGroup ?? 'classical ECDHE'}`,
        recommendedReplacement:
          'Enable hybrid key exchange on the endpoint (X25519MLKEM768) now; it stays allowed after the classical curves are retired. For Dutch/EU environments the NCSC-NL factsheet explicitly recommends hybrids (classical + ML-KEM) during the transition period; US CNSA 2.0 aligns on the same target.',
        rationale:
          `Even on TLS 1.3, a purely classical ECDHE handshake is vulnerable to Shor's once a CRQC exists. Negotiating a hybrid KEM such as X25519MLKEM768 adds post-quantum key establishment without breaking interop with classical peers. ${weakCurve ? `${SMALL_CURVE_NOTE} ` : ''}${PROBE_VANTAGE_NOTE}`,
        citations: cite('NCSC_NL_PQC', 'ENISA_PQC_2024', 'NIST_FIPS_203', 'NIS_CG_PQC_ROADMAP', 'NIST_CRYPTO_TRANSITIONS', 'USG_PQC_STATEMENT_2026'),
        deadline: weakCurve ? SMALL_CURVE_DEADLINE : CLASSICAL_KEX_DEADLINE,
      };
    },
  };
}

/**
 * The endpoint negotiated a hybrid KEM with the scanning machine. That is the
 * right server-side posture, but it is not evidence that Salesforce's callouts
 * get the same protection, so record it as advisory rather than staying
 * silent (silence reads as "clean").
 */
function hybridCapableEndpointRule(): Rule {
  return {
    id: 'R-TLS-HYBRID-SF-SIDE',
    description: 'Endpoint supports a hybrid PQC KEM, but Salesforce callouts are likely still classical.',
    matches(asset) {
      if (asset.kind !== 'tls-endpoint') return null;
      if (asset.tlsVersion !== 'TLSv1.3') return null;
      if (asset.hybridKem !== true) return null;
      return {
        title: 'Endpoint supports hybrid PQC key exchange — Salesforce callouts likely still classical',
        severity: 'low',
        regulatoryStatus: 'advisory',
        migrationPosture: 'advisory',
        effort: 'low',
        hndlExposure: false,
        currentCrypto: `TLS 1.3 · ${asset.kexGroup ?? 'hybrid KEM'} (as negotiated with the scanner)`,
        recommendedReplacement:
          'No change needed on the endpoint. Track Salesforce release notes for post-quantum TLS on outbound callouts, and re-scan when it ships.',
        rationale:
          `The endpoint is ready for post-quantum key establishment. ${PROBE_VANTAGE_NOTE}`,
        citations: cite('SALESFORCE_PQC_2026', 'NIST_FIPS_203'),
      };
    },
  };
}

export function tlsProbeRules(): Rule[] {
  return [staticRsaKexRule(), obsoleteTlsRule(), tlsVersionRule(), hybridKemRule(), hybridCapableEndpointRule()];
}
