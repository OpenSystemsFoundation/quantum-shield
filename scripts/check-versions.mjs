// Every package.json in the repo and QSHIELD_VERSION in the engine must
// carry the same version. Optionally pass a tag (vX.Y.Z) that must match too.
import { readFileSync } from 'node:fs';

const files = ['package.json', 'packages/engine/package.json', 'packages/cli/package.json', 'apps/web/package.json'];
const versions = Object.fromEntries(files.map((f) => [f, JSON.parse(readFileSync(f, 'utf8')).version]));
const ts = /QSHIELD_VERSION = '([^']+)'/.exec(readFileSync('packages/engine/src/version.ts', 'utf8'))?.[1];
versions['packages/engine/src/version.ts'] = ts;
const tag = process.argv[2];
if (tag) versions[`tag ${tag}`] = tag.replace(/^v/, '');

for (const [where, v] of Object.entries(versions)) console.log(`${where}: ${v}`);
if (new Set(Object.values(versions)).size !== 1) {
  console.log('::error::Versions disagree. Bump them together (see AGENTS.md, Releases).');
  process.exit(1);
}
