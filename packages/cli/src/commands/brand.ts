import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { stderr, stdout } from 'node:process';
import { describeFlags, getBool, getString, parseFlagsStrict, type FlagSpec, type ParsedArgs } from '../args.js';
import { BRAND_ENV, BrandPackError, brandDirFrom, loadBrandPack } from '../brand/load.js';
import { EXIT } from '../exitCodes.js';
import { writeJson, writeJsonError } from '../output/json.js';
import { renderReportPdf } from '@opensf/qshield-engine/pdf/renderer';
import { demoReport } from '@opensf/qshield-engine/pdf/fixtures/demo-report';
import { helpCommand } from './help.js';

const BRAND_FLAGS: FlagSpec[] = [
  { name: 'brand', takesValue: true },
  { name: 'out', short: 'O', takesValue: true },
  { name: 'json' },
  { name: 'help', short: 'h' },
];

/**
 * `qshield brand check [dir]`: validates a brand pack and renders the demo
 * report with it, so a broken pack fails here and not at a customer. With
 * --out it keeps that sample PDF for a visual check. The JSON result also
 * carries the pack's agent settings, which the quantumshield skill reads.
 */
export async function brandCommand(args: ParsedArgs): Promise<number> {
  const parsed = parseFlagsStrict(args.rest, BRAND_FLAGS);
  if (getBool(parsed.flags, 'help')) return helpCommand('brand');
  const json = getBool(parsed.flags, 'json');
  const [sub, dirArg, ...extra] = parsed.positional;

  const usage = (message: string): number => {
    if (json) {
      return writeJsonError(EXIT.USAGE, 'USAGE', message, {
        hint: `usage: qshield brand check [<dir>] [--out sample.pdf] [--json]. Flags: ${describeFlags(BRAND_FLAGS)}`,
      });
    }
    stderr.write(`error: ${message}\nrun 'qshield help brand' for usage\n`);
    return EXIT.USAGE;
  };
  if (parsed.errors.length > 0) return usage(parsed.errors[0]);
  if (sub !== 'check') return usage(sub ? `unknown brand subcommand: ${sub}` : 'missing subcommand: check');
  if (extra.length > 0) return usage(`unexpected argument: ${extra[0]}`);

  const dir = dirArg ?? brandDirFrom(getString(parsed.flags, 'brand'));
  if (!dir) return usage(`no brand pack given: pass a folder, --brand <dir>, or set ${BRAND_ENV}`);

  try {
    const loaded = await loadBrandPack(dir);
    // A real render catches fonts fontkit cannot parse and images pdf-lib
    // cannot embed.
    const bytes = await renderReportPdf(demoReport, { brand: loaded.brand });
    const out = getString(parsed.flags, 'out');
    if (out) {
      await mkdir(path.dirname(path.resolve(out)), { recursive: true });
      await writeFile(out, bytes);
    }
    if (json) {
      writeJson({
        schema: 'qshield.brand-check/v1',
        ok: true,
        exitCode: EXIT.OK,
        dir: loaded.dir,
        brand: {
          displayName: loaded.brand.displayName,
          reportTitle: loaded.brand.reportTitle,
          homepage: loaded.brand.homepage ?? null,
          logo: Boolean(loaded.brand.logo),
          fonts: Boolean(loaded.brand.fonts),
        },
        agent: loaded.brand.agent ?? null,
        samplePdf: out ?? null,
      });
    } else {
      stdout.write(`brand pack OK: ${loaded.brand.displayName} (${loaded.dir})\n`);
      if (out) stdout.write(`sample report written to ${out}\n`);
    }
    return EXIT.OK;
  } catch (err) {
    const e = err as Error;
    const details = err instanceof BrandPackError ? err.details : [];
    const message = err instanceof BrandPackError ? e.message : `brand pack failed to render: ${e.message}`;
    if (json) {
      return writeJsonError(EXIT.USAGE, 'BRAND_INVALID', message, {
        details: details.length > 0 ? details : undefined,
        hint: 'Fix brand.json or the files it names; docs/brand-packs.md describes the format.',
      });
    }
    stderr.write(`brand pack invalid: ${message}\n`);
    for (const d of details) stderr.write(`  - ${d}\n`);
    return EXIT.USAGE;
  }
}
