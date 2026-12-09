# Brand packs

A brand pack white-labels the PDF report, so a partner, consultancy, MSP or
internal security team can hand customers a report in its own house style. It
is data, not code: a folder with a `brand.json` and the files it names.
Without a pack, every output looks exactly as it does unbranded.

```sh
qshield brand check ./my-brand --out sample.pdf   # validate + render a sample
qshield scan --brand ./my-brand                   # or: QSHIELD_BRAND=./my-brand qshield scan
```

`qshield brand check` validates `brand.json`, reads every file it names and
renders the demo report with the pack, so a broken pack fails before you are
at a customer. Run it in the pack's CI.

## Layout

```
my-brand/
  brand.json
  logo.png               PNG or JPEG, 1200 px wide or more
  fonts/
    Brand-Regular.ttf    TrueType or OpenType
    Brand-Bold.ttf
    OFL.txt              the font's licence, if it needs one
```

A working example lives in [`examples/brand-pack/`](../examples/brand-pack).
The JSON schema is [`schemas/brand.v1.schema.json`](../schemas/brand.v1.schema.json);
point `"$schema"` at it for editor completion.

## `brand.json` (`qshield.brand/v1`)

```json
{
  "schema": "qshield.brand/v1",
  "displayName": "Example Co",
  "reportTitle": "Post-Quantum Readiness Report",
  "homepage": "https://example.com",
  "colors": { "accent": "#0F766E", "ink": "#0F2A2E", "panel": "#F4F7F6", "callout": "#E6F2EF", "hairline": "#DCE3E1" },
  "fonts": { "regular": "fonts/Inter-Regular.ttf", "bold": "fonts/Inter-SemiBold.ttf" },
  "logo": "logo.png",
  "coverNote": "Prepared by Example Co for {orgName}",
  "footer": "example.com · Confidential",
  "agent": { "defaultRegions": ["EU"], "defaultOverlays": ["gdpr", "nis2"] }
}
```

| Field | Required | Where it shows |
|---|---|---|
| `schema` | yes | Always `qshield.brand/v1`. |
| `displayName` | yes | Cover wordmark when there is no logo, PDF author, footer when there is no `footer`, colophon. At most 80 characters. |
| `reportTitle` | no | Cover title and PDF subject. Default: *Post-Quantum Readiness Report*. |
| `homepage` | no | Colophon. Must be `https://`. |
| `colors` | no | Hex colours: `accent` (wordmark, HNDL pill, callout border), `ink` (headings and text), `panel` (cover facts box, table stripes), `callout` (callout fill), `hairline` (rules). |
| `fonts` | no | `regular` and `bold`, both `.ttf` or `.otf`. Default: Helvetica. Code stays in Courier. |
| `logo` | no | Cover, scaled into 160 × 48 pt. PNG or JPEG; convert an SVG first (for example `rsvg-convert -w 1200 logo.svg > logo.png`). |
| `coverNote` | no | One line under the cover title. `{orgName}` becomes the scanned org's name. |
| `footer` | no | Left part of every page footer, before the org name and date. |
| `agent` | no | Settings for the agent skill and scan defaults, below. |

Unknown keys are errors, so a typo fails `brand check` instead of being
ignored. Texts are single lines of at most 200 characters. Paths are relative
and must stay inside the pack (symlinks out of it are refused).

### `agent`

Plain settings, read by the `quantumshield` agent skill and by `qshield scan`.
They are short fixed values on purpose, not prompt text, so a brand pack
cannot quietly change what an agent does.

| Field | Used by | Meaning |
|---|---|---|
| `defaultRegions` | skill, `scan` | `--region` when none is given. `US`, `EU`, `NL`, `DE`, `FR`, `UK`, `INTL`. |
| `defaultOverlays` | skill, `scan` | `--overlay` when none is given. |
| `outputDir` | skill, `scan` | `--out` when none is given. `~`, `{orgAlias}` and `{date}` are expanded. |
| `contact` | skill | Who the customer contacts about the report. |
| `onSiteRules` | skill | Up to 10 short rules the agent follows on site, such as "Ask before --probe-tls". |
| `reportSkill` | skill | Name of an optional skill the agent offers for an editable report. |

`qshield brand check --json` prints these settings, which is how the skill
reads them.

## What a pack does not change

- **Severity colours.** Critical, high, medium and low look the same in every
  edition.
- **Machine-readable outputs.** The CBOM, OpenVEX, CSV and JSON report keep
  QuantumShield and its version as the generating tool.
- **Provenance.** The PDF's Creator and Producer name QuantumShield and its
  version, and a branded report ends its methodology with a colophon:
  *Generated with QuantumShield vX.Y.Z (Open Systems Foundation)*. That line is
  also the attribution the Apache License asks for.
- **Findings and wording.** Rules, ranking and report text are the same for
  everyone. Extra report sections or custom rules need their own extension
  point upstream.

## Keeping a pack in its own repository

A pack holds no QuantumShield code, so it can live in a small private
repository that only pins a CLI version:

```
my-qshield-brand/
  brand/                 the pack
  package.json           depends on "@opensf/qshield": "x.y.z"
  bin/my-qshield.mjs     runs qshield with --brand pointing at ./brand
  test/brand.test.mjs    runs `qshield brand check brand --json`
  NOTICE                 brand assets are not Apache-licensed
```

Syncing with upstream is bumping that one version. A wrapper command saves
consultants from remembering the flag:

```js
#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const qshield = require.resolve('@opensf/qshield/bin/qshield.mjs');
const brand = fileURLToPath(new URL('../brand', import.meta.url));
const { status } = spawnSync(process.execPath, [qshield, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, QSHIELD_BRAND: process.env.QSHIELD_BRAND ?? brand },
});
process.exit(status ?? 1);
```
