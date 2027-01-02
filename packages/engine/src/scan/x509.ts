/**
 * Just enough X.509 parsing to read a certificate's public-key algorithm and
 * size. Runs in the browser worker and in Node, so it uses no platform
 * crypto API. Anything it does not understand returns `null` rather than a
 * guess.
 */

export interface PublicKeyInfo {
  algorithm: 'RSA' | 'ECDSA' | 'DSA';
  /** RSA modulus bits, DSA prime bits, or the curve size for EC keys. */
  keySize: number;
  curve?: string;
}

const OID_RSA = '1.2.840.113549.1.1.1';
const OID_DSA = '1.2.840.10040.4.1';
const OID_EC = '1.2.840.10045.2.1';
const EC_CURVES: Record<string, { name: string; bits: number }> = {
  '1.2.840.10045.3.1.7': { name: 'P-256', bits: 256 },
  '1.3.132.0.34': { name: 'P-384', bits: 384 },
  '1.3.132.0.35': { name: 'P-521', bits: 521 },
};

interface Tlv {
  tag: number;
  start: number; // first content byte
  end: number; // one past the last content byte
}

function readTlv(der: Uint8Array, offset: number, limit = der.length): Tlv {
  if (offset + 2 > limit) throw new Error('truncated');
  const tag = der[offset];
  let len = der[offset + 1];
  let start = offset + 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    if (n === 0 || n > 4 || start + n > limit) throw new Error('bad length');
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + der[start + i];
    start += n;
  }
  const end = start + len;
  if (end > limit) throw new Error('truncated');
  return { tag, start, end };
}

/** The TLVs directly inside a constructed TLV. */
function children(der: Uint8Array, parent: Tlv): Tlv[] {
  const out: Tlv[] = [];
  let at = parent.start;
  while (at < parent.end) {
    const t = readTlv(der, at, parent.end);
    out.push(t);
    at = t.end;
  }
  return out;
}

function oid(der: Uint8Array, t: Tlv): string {
  const bytes = der.subarray(t.start, t.end);
  if (bytes.length === 0) return '';
  const parts = [Math.floor(bytes[0] / 40), bytes[0] % 40];
  let value = 0;
  for (let i = 1; i < bytes.length; i++) {
    value = value * 128 + (bytes[i] & 0x7f);
    if (!(bytes[i] & 0x80)) {
      parts.push(value);
      value = 0;
    }
  }
  return parts.join('.');
}

function integerBits(der: Uint8Array, t: Tlv): number {
  let i = t.start;
  while (i < t.end && der[i] === 0) i++;
  if (i === t.end) return 0;
  return (t.end - i - 1) * 8 + (32 - Math.clz32(der[i]));
}

/** PEM or bare base64 (as Salesforce stores it) → DER bytes. */
export function decodeCertificate(text: string): Uint8Array | null {
  const b64 = text
    .replace(/-----(BEGIN|END) CERTIFICATE-----/g, '')
    .replace(/\s+/g, '');
  if (!b64 || !/^[A-Za-z0-9+/]+=*$/.test(b64)) return null;
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

/** Public-key algorithm and size of a PEM / base64 / DER certificate, or null. */
export function certificatePublicKey(input: string | Uint8Array): PublicKeyInfo | null {
  const der = typeof input === 'string' ? decodeCertificate(input) : input;
  if (!der) return null;
  try {
    const cert = readTlv(der, 0);
    const [tbs] = children(der, cert);
    const fields = children(der, tbs);
    // Optional [0] version, then serial, signature, issuer, validity, subject, SPKI.
    const spkiIndex = fields[0]?.tag === 0xa0 ? 6 : 5;
    const spki = fields[spkiIndex];
    if (!spki || spki.tag !== 0x30) return null;
    const [algId, bitString] = children(der, spki);
    const [algOid, params] = children(der, algId);
    const alg = oid(der, algOid);
    if (alg === OID_RSA) {
      // BIT STRING: one "unused bits" byte, then SEQUENCE { modulus, exponent }.
      const keySeq = readTlv(der, bitString.start + 1, bitString.end);
      const [modulus] = children(der, keySeq);
      const bits = integerBits(der, modulus);
      return bits > 0 ? { algorithm: 'RSA', keySize: bits } : null;
    }
    if (alg === OID_DSA && params?.tag === 0x30) {
      // Parameters are SEQUENCE { p, q, g }; the key size is the length of p.
      const [p] = children(der, params);
      const bits = p ? integerBits(der, p) : 0;
      return bits > 0 ? { algorithm: 'DSA', keySize: bits } : null;
    }
    if (alg === OID_EC && params?.tag === 0x06) {
      const curve = EC_CURVES[oid(der, params)];
      return curve ? { algorithm: 'ECDSA', keySize: curve.bits, curve: curve.name } : null;
    }
    return null;
  } catch {
    return null;
  }
}
