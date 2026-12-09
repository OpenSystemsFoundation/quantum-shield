import { mkdtemp, mkdir, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BrandPackError, expandOutputDir, loadBrandPack } from './load.js';
import { renderReportPdf } from '@opensf/qshield-engine/pdf/renderer';
import { demoReport } from '@opensf/qshield-engine/pdf/fixtures/demo-report';

const examplePack = path.resolve(import.meta.dirname, '../../../../examples/brand-pack');

async function tempPack(brand: unknown, files: Record<string, string | Uint8Array> = {}): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'qshield-brand-'));
  await writeFile(path.join(dir, 'brand.json'), JSON.stringify(brand));
  for (const [name, body] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await writeFile(path.join(dir, name), body);
  }
  return dir;
}

async function errorsOf(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (err) {
    expect(err).toBeInstanceOf(BrandPackError);
    const e = err as BrandPackError;
    return [e.message, ...e.details].join('\n');
  }
  throw new Error('expected a BrandPackError');
}

describe('loadBrandPack', () => {
  it('loads the example pack with its logo and fonts', async () => {
    const { brand } = await loadBrandPack(examplePack);
    expect(brand.displayName).toBe('Example Co');
    expect(brand.logo?.type).toBe('png');
    expect(brand.fonts?.regular.byteLength).toBeGreaterThan(1000);
    expect(brand.agent?.defaultOverlays).toEqual(['gdpr', 'nis2']);
  });

  it('renders a branded PDF with brand metadata and honest provenance', async () => {
    const { brand } = await loadBrandPack(examplePack);
    const bytes = await renderReportPdf(demoReport, { brand });
    const { PDFDocument } = await import('pdf-lib');
    const doc = await PDFDocument.load(bytes);
    expect(doc.getAuthor()).toBe('Example Co');
    expect(doc.getCreator()).toMatch(/^QuantumShield v\d+\.\d+\.\d+/);
    expect(doc.getTitle()).toContain(demoReport.org.orgName);
  });

  it('defaults to the standard title when the pack has none', async () => {
    const dir = await tempPack({ schema: 'qshield.brand/v1', displayName: 'Plain' });
    const { brand } = await loadBrandPack(dir);
    expect(brand.reportTitle).toBe('Post-Quantum Readiness Report');
    const bytes = await renderReportPdf(demoReport, { brand });
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });

  it('fails on a missing folder, missing brand.json and bad JSON', async () => {
    expect(await errorsOf(loadBrandPack('/nonexistent/qshield-pack'))).toContain('folder not found');
    const empty = await mkdtemp(path.join(os.tmpdir(), 'qshield-brand-'));
    expect(await errorsOf(loadBrandPack(empty))).toContain('no brand.json');
    await writeFile(path.join(empty, 'brand.json'), '{ nope');
    expect(await errorsOf(loadBrandPack(empty))).toContain('not valid JSON');
  });

  it('checks that the named files exist and are what they claim', async () => {
    const dir = await tempPack(
      {
        schema: 'qshield.brand/v1',
        displayName: 'X',
        logo: 'logo.png',
        fonts: { regular: 'fonts/r.ttf', bold: 'fonts/missing.ttf' },
      },
      { 'logo.png': '<svg/>', 'fonts/r.ttf': 'not a font' },
    );
    const text = await errorsOf(loadBrandPack(dir));
    expect(text).toContain('logo: logo.png is not a PNG or JPEG image');
    expect(text).toContain('fonts.bold: file not found');
    expect(text).toContain('fonts.regular: not a TrueType or OpenType font');
  });

  it('refuses a symlink that points outside the pack', async () => {
    const outside = await mkdtemp(path.join(os.tmpdir(), 'qshield-outside-'));
    await writeFile(path.join(outside, 'secret.png'), new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
    const dir = await tempPack({ schema: 'qshield.brand/v1', displayName: 'X', logo: 'logo.png' });
    await symlink(path.join(outside, 'secret.png'), path.join(dir, 'logo.png'));
    expect(await errorsOf(loadBrandPack(dir))).toContain('points outside the brand pack');
  });
});

describe('expandOutputDir', () => {
  it('fills placeholders and expands ~', () => {
    expect(expandOutputDir('~/out/{orgAlias}-{date}', { orgAlias: 'acme/../prod', date: '2026-12-09' })).toBe(
      path.join(os.homedir(), 'out/acme_.._prod-2026-12-09'),
    );
  });
});
