// Bundles the CLI and the engine into one dependency-free file, dist/qshield.mjs,
// and copies the files the npm package ships next to it. Run by `npm run build`
// and automatically by `npm pack` / `npm publish` (prepack).
import { build } from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(pkgDir, '..', '..');

await rm(path.join(pkgDir, 'dist'), { recursive: true, force: true });

await build({
  entryPoints: [path.join(pkgDir, 'src', 'index.ts')],
  outfile: path.join(pkgDir, 'dist', 'qshield.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  // Bundled CommonJS dependencies (pdf-lib, fontkit) call require() for
  // Node built-ins; give the ESM bundle one.
  banner: {
    js: "import { createRequire as __qshieldCreateRequire } from 'node:module';\nconst require = __qshieldCreateRequire(import.meta.url);",
  },
  legalComments: 'linked',
  logLevel: 'warning',
});

// Files shipped with the package, copied from their single source in the repo.
const copies = [
  ['LICENSE', 'LICENSE'],
  ['NOTICE', 'NOTICE'],
  ['schemas', 'schemas'],
  ['.agents/skills/quantumshield', 'skills/quantumshield'],
];
for (const [from, to] of copies) {
  await rm(path.join(pkgDir, to), { recursive: true, force: true });
  await mkdir(path.dirname(path.join(pkgDir, to)), { recursive: true });
  await cp(path.join(repoRoot, from), path.join(pkgDir, to), { recursive: true });
}
console.log('built packages/cli/dist/qshield.mjs');
