import { readFile, realpath } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { env } from 'node:process';
import { validateBrandPack } from '@opensf/qshield-engine/brand/validate';
import { DEFAULT_REPORT_TITLE, type BrandPackFile, type ResolvedBrand } from '@opensf/qshield-engine/brand/types';

export const BRAND_ENV = 'QSHIELD_BRAND';

/** Thrown for any problem with a brand pack; `details` lists every error. */
export class BrandPackError extends Error {
  constructor(
    message: string,
    readonly details: string[] = [],
  ) {
    super(message);
    this.name = 'BrandPackError';
  }
}

export interface LoadedBrand {
  /** Absolute path of the pack folder. */
  dir: string;
  pack: BrandPackFile;
  brand: ResolvedBrand;
}

/** `--brand` wins over `QSHIELD_BRAND`; neither means no branding. */
export function brandDirFrom(flag: string | undefined): string | undefined {
  const raw = flag ?? env[BRAND_ENV];
  return raw && raw.trim() !== '' ? raw.trim() : undefined;
}

function expandHome(p: string): string {
  return p === '~' || p.startsWith('~/') ? path.join(os.homedir(), p.slice(1)) : p;
}

/** Reads a pack file, refusing anything that resolves outside the pack. */
async function readInside(root: string, rel: string, label: string): Promise<Uint8Array> {
  let real: string;
  try {
    real = await realpath(path.join(root, rel));
  } catch {
    throw new BrandPackError(`${label}: file not found: ${rel}`);
  }
  if (real !== root && !real.startsWith(root + path.sep)) {
    throw new BrandPackError(`${label}: ${rel} points outside the brand pack`);
  }
  return new Uint8Array(await readFile(real));
}

function sniffImage(bytes: Uint8Array): 'png' | 'jpg' | undefined {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  return undefined;
}

function sniffFont(bytes: Uint8Array): boolean {
  const tag = String.fromCharCode(...bytes.slice(0, 4));
  return tag === 'OTTO' || tag === 'true' || (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0);
}

/**
 * Loads and validates a brand pack folder. Throws BrandPackError listing
 * every problem found, so `qshield brand check` can report them in one go.
 */
export async function loadBrandPack(dirInput: string): Promise<LoadedBrand> {
  let dir: string;
  try {
    dir = await realpath(path.resolve(expandHome(dirInput)));
  } catch {
    throw new BrandPackError(`brand pack folder not found: ${dirInput}`);
  }

  let raw: string;
  try {
    raw = await readFile(path.join(dir, 'brand.json'), 'utf8');
  } catch {
    throw new BrandPackError(`no brand.json in ${dir}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new BrandPackError(`brand.json is not valid JSON: ${(err as Error).message}`);
  }
  const validation = validateBrandPack(parsed);
  if (!validation.ok || !validation.pack) {
    throw new BrandPackError(`brand.json has ${validation.errors.length} error(s)`, validation.errors);
  }
  const pack = validation.pack;

  const errors: string[] = [];
  const attempt = async <T>(fn: () => Promise<T>): Promise<T | undefined> => {
    try {
      return await fn();
    } catch (err) {
      errors.push((err as Error).message);
      return undefined;
    }
  };

  let logo: ResolvedBrand['logo'];
  if (pack.logo) {
    const bytes = await attempt(() => readInside(dir, pack.logo as string, 'logo'));
    if (bytes) {
      const type = sniffImage(bytes);
      if (type) logo = { bytes, type };
      else errors.push(`logo: ${pack.logo} is not a PNG or JPEG image`);
    }
  }

  let fonts: ResolvedBrand['fonts'];
  if (pack.fonts?.regular && pack.fonts.bold) {
    const regular = await attempt(() => readInside(dir, pack.fonts!.regular as string, 'fonts.regular'));
    const bold = await attempt(() => readInside(dir, pack.fonts!.bold as string, 'fonts.bold'));
    for (const [key, bytes] of [['regular', regular], ['bold', bold]] as const) {
      if (bytes && !sniffFont(bytes)) errors.push(`fonts.${key}: not a TrueType or OpenType font`);
    }
    if (regular && bold && errors.length === 0) fonts = { regular, bold };
  }

  if (errors.length > 0) throw new BrandPackError(`brand pack has ${errors.length} error(s)`, errors);

  return {
    dir,
    pack,
    brand: {
      displayName: pack.displayName,
      reportTitle: pack.reportTitle ?? DEFAULT_REPORT_TITLE,
      homepage: pack.homepage,
      colors: pack.colors ?? {},
      fonts,
      logo,
      coverNote: pack.coverNote,
      footer: pack.footer,
      agent: pack.agent,
    },
  };
}

/** Expands `~`, `{orgAlias}` and `{date}` in a pack's agent.outputDir. */
export function expandOutputDir(template: string, vars: { orgAlias: string; date: string }): string {
  const safe = (v: string) => v.replace(/[^A-Za-z0-9_.-]/g, '_');
  return expandHome(template.replace(/\{orgAlias\}/g, safe(vars.orgAlias)).replace(/\{date\}/g, safe(vars.date)));
}
