import { describe, expect, it } from 'vitest';
import { buildSampleReport } from './sample';

describe('public sample report', () => {
  it('scans the fictional sample org with the real rules', async () => {
    const report = await buildSampleReport();
    const titles = report.findings.map((f) => `${f.asset.name}: ${f.title}`);

    // The findings the landing page describes.
    expect(titles).toContain('SSO_Request_Signing: Certificate expired on 2025-03-14');
    expect(titles).toContain('SmartyStreets_Legacy: SmartyStreets_Legacy uses plaintext HTTP');
    expect(titles.some((t) => t.startsWith('Microsoft Entra ID: RSA-2048'))).toBe(true);
    expect(report.findings.some((f) => f.asset.kind === 'installed-package')).toBe(true);

    // Inactive remote sites are not reported.
    expect(titles.some((t) => t.startsWith('Cicero'))).toBe(false);
    // Every category was read except Shield, which this org does not have.
    const notScanned = report.coverage.filter((c) => c.status !== 'scanned').map((c) => c.id);
    expect(notScanned).toEqual(['shield-encryption']);
  });
});
