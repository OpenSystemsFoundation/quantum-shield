import { describe, expect, it } from 'vitest';
import { DSA_2048_CERT, P256_CERT, RSA_2048_CERT, RSA_3072_CERT } from './fixtures/testCertificates.js';
import { certificatePublicKey } from './x509.js';


describe('certificatePublicKey', () => {
  it('reads RSA modulus sizes', () => {
    expect(certificatePublicKey(RSA_2048_CERT)).toEqual({ algorithm: 'RSA', keySize: 2048 });
    expect(certificatePublicKey(RSA_3072_CERT)).toEqual({ algorithm: 'RSA', keySize: 3072 });
  });

  it('reads EC curves', () => {
    expect(certificatePublicKey(P256_CERT)).toEqual({ algorithm: 'ECDSA', keySize: 256, curve: 'P-256' });
  });

  it('reads DSA prime sizes', () => {
    expect(certificatePublicKey(DSA_2048_CERT)).toEqual({ algorithm: 'DSA', keySize: 2048 });
  });

  it('accepts PEM with line breaks', () => {
    const pem = `-----BEGIN CERTIFICATE-----\n${RSA_2048_CERT.match(/.{1,64}/g)!.join('\n')}\n-----END CERTIFICATE-----\n`;
    expect(certificatePublicKey(pem)?.keySize).toBe(2048);
  });

  it('returns null for anything it cannot read instead of guessing', () => {
    for (const bad of ['', 'not base64!', 'AAAA', RSA_2048_CERT.slice(0, 200)]) {
      expect(certificatePublicKey(bad), bad.slice(0, 20)).toBeNull();
    }
  });
});
