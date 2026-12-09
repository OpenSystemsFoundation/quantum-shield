import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRAND_KEYS, validateBrandPack } from './validate.js';
import { GENERATED_OVERLAYS } from '../rules/regulations.generated.js';

const root = path.resolve(import.meta.dirname, '../../../..');
const schema = JSON.parse(readFileSync(path.join(root, 'schemas/brand.v1.schema.json'), 'utf8'));
const example = JSON.parse(readFileSync(path.join(root, 'examples/brand-pack/brand.json'), 'utf8'));

describe('validateBrandPack', () => {
  it('accepts the example pack', () => {
    expect(validateBrandPack(example)).toMatchObject({ ok: true, errors: [] });
  });

  it('accepts a minimal pack', () => {
    expect(validateBrandPack({ schema: 'qshield.brand/v1', displayName: 'Acme' }).ok).toBe(true);
  });

  it('reports every problem at once', () => {
    const result = validateBrandPack({
      schema: 'qshield.brand/v2',
      colours: {},
      colors: { accent: 'blue', severity: '#ffffff' },
      fonts: { regular: 'fonts/a.woff2' },
      logo: 'logo.svg',
      agent: { defaultRegions: ['MARS'], defaultOverlays: ['sox'], reportSkill: 'Bad Name', prompt: 'x' },
    });
    expect(result.ok).toBe(false);
    const text = result.errors.join('\n');
    for (const needle of [
      'schema: must be',
      'displayName: required',
      'unknown key "colours"',
      'colors.accent',
      'colors: unknown key "severity"',
      'give both',
      'fonts.regular: must be a .ttf',
      'logo: must be a .png',
      'agent.defaultRegions',
      'agent.defaultOverlays',
      'agent.reportSkill',
      'agent: unknown key "prompt"',
    ]) {
      expect(text).toContain(needle);
    }
  });

  it('refuses paths that leave the pack', () => {
    for (const logo of ['../logo.png', '/etc/logo.png', 'a/../../logo.png']) {
      const r = validateBrandPack({ schema: 'qshield.brand/v1', displayName: 'X', logo });
      expect(r.errors.join()).toContain('relative path inside the pack');
    }
  });

  it('keeps texts short and single-line', () => {
    const r = validateBrandPack({
      schema: 'qshield.brand/v1',
      displayName: 'X',
      coverNote: 'a'.repeat(201),
      footer: 'two\nlines',
      agent: { onSiteRules: Array(11).fill('rule') },
    });
    expect(r.errors.join('\n')).toMatch(/coverNote: at most 200[\s\S]*footer: must be a single line[\s\S]*at most 10 rules/);
  });
});

describe('schemas/brand.v1.schema.json', () => {
  it('lists the same keys as the validator', () => {
    expect(Object.keys(schema.properties).sort()).toEqual([...BRAND_KEYS.top].sort());
    expect(Object.keys(schema.properties.agent.properties).sort()).toEqual([...BRAND_KEYS.agent].sort());
    expect(Object.keys(schema.properties.colors.properties).sort()).toEqual([...BRAND_KEYS.colors].sort());
  });

  it('lists every overlay the scanner knows', () => {
    expect(schema.properties.agent.properties.defaultOverlays.items.enum).toEqual(GENERATED_OVERLAYS.map((o) => o.id));
  });
});
