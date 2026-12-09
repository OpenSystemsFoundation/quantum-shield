/**
 * Brand packs: white-label QuantumShield's human-facing report.
 *
 * A brand pack is a folder holding a `brand.json` (schema `qshield.brand/v1`)
 * plus the logo and font files it names. The CLI loads it with `--brand <dir>`
 * or `QSHIELD_BRAND`. Without a pack every output looks exactly as it does
 * unbranded. See docs/brand-packs.md.
 *
 * This module is browser-safe (no node: imports): the file loader lives in
 * the CLI.
 */

export const BRAND_SCHEMA = 'qshield.brand/v1';

/** Colour tokens a pack may override. Severity colours are never brandable. */
export const BRAND_COLOR_KEYS = ['accent', 'ink', 'panel', 'callout', 'hairline'] as const;
export type BrandColorKey = (typeof BRAND_COLOR_KEYS)[number];

/** Settings an agent (the quantumshield skill) reads from the active pack. */
export interface BrandAgentSettings {
  /** Default --region values, e.g. ["NL", "EU"]. Also used by `qshield scan`. */
  defaultRegions?: string[];
  /** Default --overlay values, e.g. ["nis2", "dora"]. Also used by `qshield scan`. */
  defaultOverlays?: string[];
  /**
   * Default output directory. May use `~`, `{orgAlias}` and `{date}`.
   * Also used by `qshield scan` when --out is not given.
   */
  outputDir?: string;
  /** Who the customer contacts about the report. Short plain text. */
  contact?: string;
  /** Short fixed rules the agent must respect on site. Not prompt text. */
  onSiteRules?: string[];
  /** Name of an optional skill the agent may offer for an editable report. */
  reportSkill?: string;
}

/** The parsed `brand.json`, as written by the pack author. */
export interface BrandPackFile {
  schema: typeof BRAND_SCHEMA;
  displayName: string;
  reportTitle?: string;
  homepage?: string;
  colors?: Partial<Record<BrandColorKey, string>>;
  fonts?: { regular?: string; bold?: string };
  logo?: string;
  coverNote?: string;
  footer?: string;
  agent?: BrandAgentSettings;
}

/** A pack with its files read into memory, ready for the PDF renderer. */
export interface ResolvedBrand {
  displayName: string;
  reportTitle: string;
  homepage?: string;
  colors: Partial<Record<BrandColorKey, string>>;
  fonts?: { regular: Uint8Array; bold: Uint8Array };
  logo?: { bytes: Uint8Array; type: 'png' | 'jpg' };
  coverNote?: string;
  footer?: string;
  agent?: BrandAgentSettings;
}

export const DEFAULT_REPORT_TITLE = 'Post-Quantum Readiness Report';

/** Replaces `{orgName}` in a pack text with the scanned org's name. */
export function fillBrandText(template: string, vars: { orgName: string }): string {
  return template.replace(/\{orgName\}/g, vars.orgName);
}
