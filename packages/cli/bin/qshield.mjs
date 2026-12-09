#!/usr/bin/env node
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.resolve(here, '..', 'dist', 'qshield.mjs');

// The npm package ships a prebuilt bundle. In a clone without a build, run
// the TypeScript sources through tsx instead.
if (existsSync(bundle) && process.env.QSHIELD_FROM_SOURCE !== '1') {
  await import(pathToFileURL(bundle).href);
} else {
  const entry = path.resolve(here, '..', 'src', 'index.ts');
  try {
    const { tsImport } = await import('tsx/esm/api');
    await tsImport(pathToFileURL(entry).href, import.meta.url);
  } catch (err) {
    const detail =
      process.env.QSHIELD_DEBUG === '1'
        ? err?.stack ?? err?.message ?? String(err)
        : err?.message ?? String(err);
    process.stderr.write(
      `qshield: failed to launch the TypeScript entrypoint.\n` +
        `Run \`npm install\` in the repository root and try again, or install the\n` +
        `published package: npm install -g @opensf/qshield\n\n` +
        `Underlying error: ${detail}\n` +
        (process.env.QSHIELD_DEBUG === '1' ? '' : `(set QSHIELD_DEBUG=1 for a stack trace)\n`),
    );
    process.exit(1);
  }
}
