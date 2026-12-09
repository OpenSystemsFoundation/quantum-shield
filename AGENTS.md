# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project Overview

QuantumShield is a post-quantum readiness scanner for Salesforce orgs. It ships
with two user-facing paths:

- Local `qshield` CLI for real operational scans.
- Static Astro/Svelte browser app for setup, browser-mode scans, report review,
  and demos.

Both paths share the TypeScript scan engine, rule catalog, PDF renderer, CBOM
builder, and OpenVEX/report output code under `packages/engine/src/`.

## Agent Operating Rules

- Preserve the CLI-first product positioning unless the user explicitly changes
  direction.
- Treat browser mode as optional and user-owned: no shared QuantumShield
  Connected App, no backend proxy, and no write access to Salesforce orgs.
- Do not edit generated files directly unless the generator is also updated.
  Generated files include:
  - `packages/engine/src/rules/rule-catalog.generated.ts`
  - `packages/engine/src/rules/regulations.generated.ts`
  - `packages/engine/src/scan/fixtures/liveOrgSnapshot.generated.ts`
- Treat `DESIGN.md` as the design-system contract for visual work. If changing
  colors, typography, spacing, corner radius, component styling, or UI tone,
  update `DESIGN.md` and run `npm run design:lint`.
- Before broad copy or UX changes, check the relevant pages/components:
  - Landing: `apps/web/src/pages/index.astro`
  - Install guide: `apps/web/src/pages/install.astro`
  - Security page: `apps/web/src/pages/security.astro`
  - Browser setup wizard: `apps/web/src/components/ConnectWizard.svelte`
  - App overview: `apps/web/src/components/AppShell.svelte`
  - Scan flow: `apps/web/src/components/ScanView.svelte`
  - Report flow: `apps/web/src/components/ReportView.svelte`
- Keep public claims aligned across `README.md`, `ARCHITECTURE.md`, app copy,
  and generated regulation/rule content.
- Do not weaken the privacy/security posture for convenience. Any feature that
  uploads org data, stores tenant data remotely, requests broader Salesforce
  scopes, or writes back to Salesforce must be called out as a product decision.
- Keep edits scoped. Avoid unrelated refactors during release-prep work.
- This is a public open-source repository. Do not commit internal planning
  notes, review logs, trackers, credentials, or local tool settings
  (`.claude/settings.local.json` is gitignored). Track work in GitHub issues.
- Keep GitHub Actions cheap and org-free: no Salesforce org, browser, or secrets
  in CI. Pin third-party actions by full commit SHA with a version comment;
  Dependabot updates them.

## Repo Layout Notes

- `sfdx-project.json` exists **twice on purpose**: the root copy points repo-level
  `sf` tooling at `salesforce/force-app` so `sf` commands work from the repo
  root, while `salesforce/sfdx-project.json` serves the self-contained scratch-org
  workspace under `salesforce/`. Keep both; keep their `packageDirectories`
  consistent.
- `apps/web/public/fonts/` holds the self-hosted woff2 fonts and `fonts.css`; pages load
  fonts only from there (no font CDNs — see `DESIGN.md`).
- `apps/web/public/_headers` is the Cloudflare static-assets security-header config (CSP etc.).
  `script-src` has no `'unsafe-inline'`: the `csp-inline-hashes` integration
  (last in `astro.config.mjs`, logic in `apps/web/scripts/csp-inline-hashes.mjs`) hashes
  every inline `<script>` in the built HTML and writes the `'sha256-…'` sources
  into `dist/_headers`. Never add inline event handlers (`onclick="…"`); the
  build fails on them. The `/security` page describes the policy — change them
  together.
- `.node-version` pins the Node version for the Cloudflare build and CI. Keep
  `engines` in `package.json`, `.node-version` and the workflows in step, and
  leave the Cloudflare `NODE_VERSION` build variable unset (it would override
  the file). Public build values live in the committed `.env.production`; do
  not duplicate them as Cloudflare build variables either.
- The repo is an npm workspace with three parts:
  - `packages/engine` (`@opensf/qshield-engine`, private): scanners, rules,
    prioritisation, brand packs and the report builders, plus the rule and
    regulation Markdown under `packages/engine/content/`. Pure TypeScript, no
    browser or Node-only code. Import it as `@opensf/qshield-engine/<path>`.
  - `packages/cli` (`@opensf/qshield`, published to npm): the `qshield` CLI.
    `npm run build:cli` bundles CLI and engine into one dependency-free
    `dist/qshield.mjs`; in a clone, `bin/qshield.mjs` falls back to running the
    TypeScript sources through tsx.
  - `apps/web` (`@opensf/qshield-web`, private): the Astro/Svelte site, with
    browser-only modules (OAuth, IndexedDB, scan worker) under
    `apps/web/src/lib/`, imported as `@lib/...`.
  Root scripts (`npm run build`, `npm test`, `npm run qshield`, …) delegate to
  the right workspace. `wrangler.jsonc` serves `apps/web/dist`.
- `packages/engine/src/version.ts` is the single source of truth for the tool
  version; `scripts/check-versions.mjs` (CI) fails if any `package.json`
  disagrees with it.
- Typecheck each part on its own: `npx tsc --noEmit -p packages/engine`,
  `npx tsc --noEmit -p packages/cli`, `npm run check` (web).
- Brand packs (`docs/brand-packs.md`, `schemas/brand.v1.schema.json`,
  `examples/brand-pack/`) white-label the PDF only. Keep severity colours,
  machine-readable outputs and the QuantumShield provenance unbranded.
- `.agents/skills/quantumshield/SKILL.md` is the user-facing agent skill for
  running `qshield` and a full engagement with it (`.claude/skills/quantumshield`
  is a symlink to it). The npm package ships a copy, installed with
  `qshield skill install`; edit only the `.agents` original. Keep
  it in step with CLI flags, exit codes (`packages/cli/src/exitCodes.ts`) and the
  `qshield.scan-result/v1` / `qshield.error/v1` JSON shapes: add fields, never
  rename or remove them.

## Common Commands

Run these from the repo root.

```sh
npm install
npm run sync:regulations
npm run design:lint
npm run check
npx tsc --noEmit -p packages/engine
npx tsc --noEmit -p packages/cli
npm test
npm run build:cli
npm run build
npm run test:e2e
npm run qshield -- help
npm run qshield -- orgs
npm run qshield -- scan --target-org <alias>
```

## Verification Expectations

- For docs/copy-only changes, run at least `npm run check` when dependencies are
  installed.
- For rule or scanner changes, run `npm test` and any focused tests that cover
  the touched area.
- For browser UX changes, run `npm run build` and relevant Playwright tests.
- For CLI changes, run the relevant `npm run qshield -- ...` command and unit
  tests for `packages/cli/src/` or shared scanner code.
- If verification cannot run, say so and why in the pull request description.

## Releases

- Record user-visible changes under `## [Unreleased]` in `CHANGELOG.md`.
- To release: bump `version` in all four `package.json` files (root,
  `packages/engine`, `packages/cli`, `apps/web`) and `QSHIELD_VERSION` in
  `packages/engine/src/version.ts` together (`npm version <x.y.z>
  --workspaces --include-workspace-root --no-git-tag-version` does the
  package.json files) and move the changelog entries under the new version,
  in one PR. Merging it is the release: `.github/workflows/publish-npm.yml`
  runs on every push to `main`, and when the CLI version is not on npm yet it
  publishes `@opensf/qshield` with trusted publishing (no token), creates the
  `vX.Y.Z` tag and calls `.github/workflows/release.yml`, which builds the
  site, generates a CycloneDX SBOM, attests build provenance, and publishes a
  GitHub Release. Do not push release tags by hand.
- Security issues follow `SECURITY.md`; never discuss an unfixed vulnerability
  in a public issue or pull request.
