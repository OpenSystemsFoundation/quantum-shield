import { GENERATED_OVERLAYS } from '../rules/regulations.generated.js';
import { BRAND_COLOR_KEYS, BRAND_SCHEMA, type BrandPackFile } from './types.js';

/** Regions `qshield scan --region` accepts. */
export const BRAND_REGIONS = ['US', 'EU', 'NL', 'DE', 'FR', 'UK', 'INTL'] as const;

const TOP_LEVEL_KEYS = [
  '$schema',
  'schema',
  'displayName',
  'reportTitle',
  'homepage',
  'colors',
  'fonts',
  'logo',
  'coverNote',
  'footer',
  'agent',
] as const;

const AGENT_KEYS = [
  'defaultRegions',
  'defaultOverlays',
  'outputDir',
  'contact',
  'onSiteRules',
  'reportSkill',
] as const;

/** Exposed for the schema-parity test. */
export const BRAND_KEYS = { top: TOP_LEVEL_KEYS, agent: AGENT_KEYS, colors: BRAND_COLOR_KEYS } as const;

const HEX = /^#[0-9A-Fa-f]{6}$/;
/** Relative path inside the pack: no absolute paths, no `..`, no backslashes. */
const REL_PATH = /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[A-Za-z0-9._\-/ ]+$/;
const SKILL_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** Pack texts are short fixed strings, never free-form prompts. */
const MAX_SHORT = 80;
const MAX_TEXT = 200;
const MAX_RULES = 10;

export interface BrandValidation {
  ok: boolean;
  errors: string[];
  pack?: BrandPackFile;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Validates a parsed `brand.json` against `qshield.brand/v1`. Unknown keys are
 * errors, so a typo fails `qshield brand check` instead of being ignored at a
 * customer. Mirrors schemas/brand.v1.schema.json.
 */
export function validateBrandPack(input: unknown): BrandValidation {
  const errors: string[] = [];
  if (!isObject(input)) return { ok: false, errors: ['brand.json must be a JSON object'] };

  const unknown = (obj: Record<string, unknown>, allowed: readonly string[], where: string) => {
    for (const key of Object.keys(obj)) {
      if (!allowed.includes(key)) errors.push(`${where}: unknown key "${key}"`);
    }
  };
  const text = (key: string, value: unknown, max: number, required = false) => {
    if (value === undefined) {
      if (required) errors.push(`${key}: required`);
      return;
    }
    if (typeof value !== 'string' || value.trim() === '') errors.push(`${key}: must be a non-empty string`);
    else if (value.length > max) errors.push(`${key}: at most ${max} characters (got ${value.length})`);
    else if (/[\r\n]/.test(value)) errors.push(`${key}: must be a single line`);
  };
  const relPath = (key: string, value: unknown) => {
    if (value === undefined) return;
    if (typeof value !== 'string' || !REL_PATH.test(value)) {
      errors.push(`${key}: must be a relative path inside the pack (no "..", no leading "/")`);
    }
  };

  unknown(input, TOP_LEVEL_KEYS, 'brand.json');
  if (input.schema !== BRAND_SCHEMA) errors.push(`schema: must be "${BRAND_SCHEMA}"`);
  text('displayName', input.displayName, MAX_SHORT, true);
  text('reportTitle', input.reportTitle, MAX_SHORT);
  text('coverNote', input.coverNote, MAX_TEXT);
  text('footer', input.footer, MAX_SHORT);
  if (input.homepage !== undefined) {
    if (typeof input.homepage !== 'string' || !/^https:\/\/[^\s]+$/.test(input.homepage)) {
      errors.push('homepage: must be an https:// URL');
    }
  }

  if (input.colors !== undefined) {
    if (!isObject(input.colors)) errors.push('colors: must be an object');
    else {
      unknown(input.colors, BRAND_COLOR_KEYS, 'colors');
      for (const [key, value] of Object.entries(input.colors)) {
        if (typeof value !== 'string' || !HEX.test(value)) errors.push(`colors.${key}: must be a hex colour like #00579F`);
      }
    }
  }

  if (input.fonts !== undefined) {
    if (!isObject(input.fonts)) errors.push('fonts: must be an object');
    else {
      unknown(input.fonts, ['regular', 'bold'], 'fonts');
      if (input.fonts.regular === undefined || input.fonts.bold === undefined) {
        errors.push('fonts: give both "regular" and "bold"');
      }
      for (const key of ['regular', 'bold']) {
        const value = input.fonts[key];
        relPath(`fonts.${key}`, value);
        if (typeof value === 'string' && !/\.(ttf|otf)$/i.test(value)) errors.push(`fonts.${key}: must be a .ttf or .otf file`);
      }
    }
  }

  relPath('logo', input.logo);
  if (typeof input.logo === 'string' && !/\.(png|jpe?g)$/i.test(input.logo)) {
    errors.push('logo: must be a .png or .jpg file (convert an SVG logo to PNG at 1200 px wide or more)');
  }

  if (input.agent !== undefined) {
    if (!isObject(input.agent)) errors.push('agent: must be an object');
    else {
      const a = input.agent;
      unknown(a, AGENT_KEYS, 'agent');
      const list = (key: string, value: unknown, allowed: readonly string[]) => {
        if (value === undefined) return;
        if (!Array.isArray(value)) {
          errors.push(`agent.${key}: must be an array`);
          return;
        }
        for (const item of value) {
          if (typeof item !== 'string' || !allowed.includes(item)) {
            errors.push(`agent.${key}: unknown value ${JSON.stringify(item)}. Valid: ${allowed.join(', ')}`);
          }
        }
      };
      list('defaultRegions', a.defaultRegions, BRAND_REGIONS);
      list(
        'defaultOverlays',
        a.defaultOverlays,
        GENERATED_OVERLAYS.map((o) => o.id),
      );
      text('agent.outputDir', a.outputDir, MAX_TEXT);
      text('agent.contact', a.contact, MAX_TEXT);
      if (a.onSiteRules !== undefined) {
        if (!Array.isArray(a.onSiteRules)) errors.push('agent.onSiteRules: must be an array');
        else {
          if (a.onSiteRules.length > MAX_RULES) errors.push(`agent.onSiteRules: at most ${MAX_RULES} rules`);
          a.onSiteRules.forEach((rule, i) => text(`agent.onSiteRules[${i}]`, rule, MAX_TEXT));
        }
      }
      if (a.reportSkill !== undefined && (typeof a.reportSkill !== 'string' || !SKILL_NAME.test(a.reportSkill))) {
        errors.push('agent.reportSkill: must be a skill name (lowercase letters, digits and hyphens)');
      }
    }
  }

  return errors.length === 0 ? { ok: true, errors, pack: input as unknown as BrandPackFile } : { ok: false, errors };
}
