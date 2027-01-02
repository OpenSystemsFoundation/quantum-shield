# Changelog

All notable changes to QuantumShield are documented here. The format is based
on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.3] — 2027-01-02

### Changed — NIST's new schedule and the US joint statement (30 December 2026)

- **New deadlines.** NIST replaced the dates in IR 8547 and SP 800-131A.
  Findings on elliptic curves below 384 bits (P-256) now carry 31 December
  2027, when NIST disallows them. RSA, larger curves and classical TLS key
  exchange carry 31 December 2028, when NIST deprecates them (was 2030).
  SHA-1 digests and HMACs stay at 2030.
- **256-bit curves are officially at risk.** ODNI, ONCD, NSA, CISA and NIST
  named them among the algorithms to move off quickly, so findings no longer
  call this an inference.
- **TLS endpoints on classical X25519 or P-256** are now *replace now* and
  ranked Act now, for TLS 1.2 and for TLS 1.3 without a hybrid KEM. Hybrids
  such as X25519MLKEM768 stay allowed.
- **TLS 1.2 endpoints that choose DHE** are told to check the
  Diffie-Hellman group, because deprecated groups are on the immediate list.
- **Static RSA key exchange** no longer shows a 2030 deadline: NIST already
  disallows it.
- The `plan-2030` posture is shown as *Plan migration*. Its value in JSON
  and VEX output is unchanged.

### Added

- **DSA identity-provider certificates** are recognised and reported as
  critical (`R-DSA`). Earlier versions could not read the key.
- **Two cited sources**: NIST *Cryptographic Algorithm Transitions* and the
  *USG Follow-Up Joint Statement on Post-Quantum Cryptography*.

## [0.1.2] — 2026-12-21

### Fixed

- **Named Credentials that are not legacy are now checked.** Salesforce leaves
  `NamedCredential.Endpoint` empty for them, so earlier versions listed them
  without a URL, raised no finding and still marked the category `scanned`.
  The URL is now read from `NamedCredentialParameter`; if it cannot be read,
  the category is `partial` and names the credentials. Re-scan orgs that use
  them: new findings may appear.
- **Browser scans that cannot reach the org show the CORS setup steps**
  instead of a raw network error, and *Test again* starts a new scan.
- **The `npx` command on the website** pointed at the GitHub repository, which
  stopped working in 0.1.0. It now uses `@opensf/qshield`.

### Added

- **Scanner permission set.** `salesforce/scanner-permissions/` holds
  `QuantumShield_Scanner`, so a dedicated user on a Minimum Access profile
  can run the scan instead of a System Administrator, with the same results
  (tested finding for finding) except the managed-package list, which needs
  the System Administrator profile. The guide documents every permission,
  installation and usage.

### Changed

- **Apex source falls back to the REST API** when the Tooling API refuses
  `ApexClass` / `ApexTrigger` (users without Author Apex).
- **Field classification is read through the Tooling API first**, which is
  not limited by the scanning user's field-level security. The report only
  calls the data profile a lower bound when the scan had to fall back to REST.
- **Certificates and managed packages are `skipped`, not `failed`,** when the
  user may not see them, and the coverage detail names the permission
  Salesforce requires. Connected App and auth provider gaps name it too.
- **Releases happen on merge.** Merging a version bump to `main` publishes
  `@opensf/qshield` to npm, tags the commit `vX.Y.Z` and creates the GitHub
  Release. Pushing a tag by hand is no longer needed.

## [0.1.1] — 2026-12-09

First release published from CI with npm trusted publishing and provenance.

### Fixed

- **`qshield` command in the npm package.** npm 11 drops a `bin` entry
  written as `./bin/qshield.mjs` when it publishes, so a package published
  from the release workflow would have installed without the `qshield`
  command. The entry is now `bin/qshield.mjs`, and the publish workflow fails
  if npm has to correct `package.json` at publish time.

## [0.1.0] — 2026-12-09

First release, published to npm as `@opensf/qshield`.

### Changed — engagement-ready agent skill

- **The `quantumshield` skill covers a whole engagement**: intake (which org,
  never production by guesswork; regions and overlays; consent before
  `--probe-tls`), readiness, scan, a plain-language explanation with the
  harvest-now-decrypt-later angle and this quarter's actions, delivery of the
  files, and a hand-over summary. It reads an active brand pack's `agent`
  settings through `qshield brand check --json`, as defaults that can only
  make it more careful.
- **`qshield skill install`** copies the skill that ships with the CLI to
  `~/.claude/skills/quantumshield` (`--project`, or `--dir <skills-dir>`), so
  skill and CLI versions always match, also without a clone.
- Fixed the skill's description of `priority.marginYears`: positive means
  exposed, negative is slack.

### Changed — npm workspaces and a published CLI package

- **The CLI is an npm package: `@opensf/qshield`.** esbuild bundles the CLI
  and the engine into one file with no runtime dependencies, so installing
  the CLI no longer pulls in Astro, Svelte or browser libraries. Install with
  `npm install -g @opensf/qshield` or run `npx -y @opensf/qshield`.
  `npx github:OpenSystemsFoundation/quantum-shield` no longer works.
- **Workspace layout.** `packages/engine` (scan engine, rules, report
  builders, rule and regulation Markdown), `packages/cli` (the CLI) and
  `apps/web` (the Astro site). Root scripts keep their names. The site now
  builds to `apps/web/dist`, and `wrangler.jsonc` points there.
- **Publishing.** Pushing a `vX.Y.Z` tag publishes the CLI to npm from
  `.github/workflows/publish-npm.yml` with trusted publishing (GitHub OIDC,
  no npm token) and provenance. CI packs the CLI and smoke-tests it from a
  clean install on every pull request.

### Added — brand packs (white-label PDF reports)

- **`--brand <dir>` / `QSHIELD_BRAND`.** `qshield scan` can white-label the
  PDF with a brand pack: a folder with a `brand.json` (`qshield.brand/v1`),
  a PNG or JPEG logo and optional TrueType/OpenType fonts. The pack sets the
  cover logo or wordmark, report title, a cover note, the page footer, the
  PDF author and five palette colours. Severity colours never change.
  Without a pack, output is unchanged.
- **Honest provenance.** CBOM, OpenVEX, CSV and JSON stay unbranded; the
  PDF's Creator names QuantumShield and its version, and a branded PDF ends
  its methodology with a "Generated with QuantumShield" colophon.
- **`qshield brand check [<dir>]`** validates a pack, reads its files and
  renders a sample report (`--out sample.pdf`), so a broken pack fails before
  a customer visit. `--json` prints `qshield.brand-check/v1`, including the
  pack's `agent` settings. A bad pack exits 2 with error code `BRAND_INVALID`.
- **Agent defaults.** A pack's optional `agent` section sets default regions,
  overlays and output folder for `qshield scan`, plus a contact, on-site
  rules and an optional report skill for the agent skill.
- JSON schema in `schemas/brand.v1.schema.json`, format reference in
  `docs/brand-packs.md`, example in `examples/brand-pack/`. The
  `qshield.scan-result/v1` result gains a `brand` field (null when unbranded).

### Changed — landing page and sample report

- **Plainer landing page.** One line on what it does, a three-step quickstart,
  a screenshot of the sample report, and a "What it reads, and what it doesn't"
  section listing the objects queried, the read-only and no-upload guarantees,
  and what `--probe-tls` does. The NSA advisory hook is gone from the landing
  page.
- **New sample report.** `/demo` now scans a made-up nonprofit org on NPSP
  (`src/lib/demo/sampleOrg.ts`) instead of the test scratch-org snapshot, so it
  shows realistic findings rather than seeded test cases. `runScan` takes an
  optional `client` for this.

### Changed — ranking after a production-org scan

- **Weak-today findings lead.** Within a band, findings that are weak or
  non-compliant today (plain HTTP, expired certificates) now rank ahead of
  harvest-now-decrypt-later exposure, since they can be fixed now.
- **HTTPS callouts are at most Plan.** Only Salesforce can add post-quantum
  key exchange to outbound callouts, so `R-CALLOUT-HNDL` findings carry
  `fixOwner: platform` and are no longer ranked Act now. With a 2030 quantum
  year and four years to fix, every HTTPS callout used to be Act now whatever
  it carried. The margin and the reason still show the exposure.
- **Managed packages are Monitor** (`fixOwner: vendor`), and no longer called
  "third-party", since many are Salesforce's own.
- **SAML SSO key size.** The scan reads `SamlSsoConfig.ValidationCert` (the
  identity provider's certificate) and reports its algorithm and key size
  instead of "RSA with an unknown key size". If the field is rejected, it
  falls back to the previous query.

### Fixed

- **Remote Site Settings scan failed on orgs with more than one remote site**
  (`MALFORMED_QUERY`, category reported as FAILED and exit code 3). The
  Tooling query selected `FullName`, which Salesforce only allows when the
  query returns a single row. It now reads `SiteName` instead, and falls back
  to the endpoint host as the name if `SiteName` is not queryable.
- **Expired certificates are ranked Act now.** They had an *advisory* posture,
  so the report listed them last under Plan while its own deadline summary
  said they need action now. The posture is now *replace now*, which also
  counts them in the "should be remediated now" headline.

### Changed — recommendations after the NSA advisory (December 2026)

- **New source**: NSA *Immediate Actions to Push Toward Post-Quantum*
  (`NSA_PQC_ADVISORY_2026`), cited by the findings below.
- **256-bit elliptic curves are replaced now**: `R-ECDSA` keys of 256 bits or
  less and Apex `ECDSA-SHA256` calls are high severity with a *replace now*
  posture (ranked Act now), with P-384 or RSA-3072+ as the interim and
  ML-DSA as the target. The wording says plainly that a classical weakness
  in these curves is an inference from public analysis of the advisory, not a
  confirmed break.
- **TLS**: TLS 1.3 without a hybrid KEM on classical X25519 or P-256 is now
  high (medium on other groups), and the advice is to enable X25519MLKEM768
  now rather than by 2030.
- **RSA-2048**: rotate to 4096 bits at the next rotation as the interim
  before ML-DSA / ML-KEM. RSA was not singled out, so the posture stays
  *plan for 2030*.
- **Default quantum year is now 2030** (was 2033) in the CLI, the browser
  and reports, so rankings plan against the NIST 2030 deprecation. Use
  `--quantum-year` or the browser presets to compare 2033 or 2035.
  Settings saved in a browser keep the year chosen there.
- **HTTPS callouts**: the rationale notes the advisory.

### Changed — site

- **NSA post-quantum advisory** on the landing page: the "Prioritised for
  your org" section now notes the NSA's December 2026 call to accelerate the
  move to post-quantum cryptography and links its advisory, which starts with
  the cryptographic inventory QuantumShield provides.

### Security — supply-chain hygiene (OpenSSF Scorecard)

- **Dependency advisories cleared**: refreshed the `salesforce/` dev-tooling
  lockfile (38 known advisories down to 2) and added an npm `override`
  for a transitive `zod`. The few advisories with no fix yet are
  documented, with an expiry date, in `osv-scanner.toml`.
- **Fuzz tests**: fast-check property tests for the Apex comment stripper,
  the Apex crypto-call scanner and the findings CSV (round trip and
  formula-injection guard), run as part of `npm test`.
- **Signed release assets**: the release workflow now attaches the Sigstore
  provenance and SBOM attestation bundles to each GitHub Release.
- Dependabot now also watches `salesforce/`.

### Added — AI agent support

- **Agent skill** at `.agents/skills/quantumshield/SKILL.md` (linked from
  `.claude/skills/`): how an agent checks readiness, runs a scan, reads the
  JSON result and exit codes, and reports findings, with guardrails (read-only,
  never print tokens, never call an org clean when coverage is incomplete).
- **`--json` on every command.** stdout carries exactly one JSON document,
  errors included (`qshield.error/v1`); `scan --json` silences progress on
  stderr.
- **`qshield scan` result** is now `qshield.scan-result/v1`: adds `ok`,
  `exitCode`, `org`, `coverage` and the ten most urgent findings in
  `topFindings`. Existing keys are unchanged.
- **`--fail-on <severity>`** exits 4 when a finding is at or above that
  severity, for CI and agent gates.
- **`qshield doctor`** checks Node, the `sf` CLI, authenticated orgs and the
  target org; **`qshield version`** / `--version`; **`qshield help <command>`**
  and `<command> --help` print help for one command.
- `npx -y github:OpenSystemsFoundation/quantum-shield` runs the CLI without a
  clone.
- `npm run --silent qshield -- … --json` now keeps stdout pure JSON (the
  regulation sync prints its status line to stderr).

### Prioritisation

- **Findings ranked by what is at stake.** Every finding is now *Act now*,
  *Plan* or *Monitor*: how long the data behind it must stay secret plus how
  long the fix takes, compared with the year a quantum computer is assumed to
  break today's public-key cryptography (default 2033). Weak-today findings
  stay *Act now*. Severity is unchanged.
- **Data-sensitivity pass** (metadata only): field Data Sensitivity Level and
  Compliance Categorization, Shield-encrypted fields, and best-practice
  defaults for standard and industry objects. Stored as `report.dataProfile`.
- **Browser controls**: change the quantum year (2030 / 2033 / 2035 presets or
  any year), shelf life per data tier, fix time per effort, and what each
  integration carries; saved per org in this browser. Findings, PDF, CSV and
  JSON follow the reader's assumptions.
- **New rule `R-CALLOUT-HNDL`**: HTTPS callouts are harvest-now exposure
  because Salesforce agrees callout keys classically.
- **CLI**: `--quantum-year <YYYY>`. A failed data-sensitivity pass does not
  cause exit code 3.
- **Report fields**: `finding.priority`, `summary.priorityCounts`,
  `dataProfile`, `riskAssumptions`; CSV adds `priorityRank`, `priorityBand`,
  `dataTier`, `marginYears`.
- **Method page** at `/docs/prioritization`.
- **Scratch-org seed** classifies Contact/Lead fields and adds
  `Contact.National_Id__c`; fixtures re-captured.

### Project

- **Open-source repository essentials**: `SECURITY.md` with a private
  disclosure process, `CONTRIBUTING.md`, a Code of Conduct (Contributor
  Covenant 2.1), issue forms and a pull request template.
- **Supply chain**: CI produces a CycloneDX SBOM; CodeQL and OpenSSF Scorecard
  run on `main`; Dependabot updates npm packages and GitHub Actions (pinned by
  commit SHA); tagged releases publish the built site, source and SBOM with
  signed build-provenance attestations.
- The build's CSP inline-script hashing now recognises end tags with
  attributes or whitespace (`</script >`), and blanks out scripts, styles and
  comments before checking for inline event handlers (CodeQL findings).
- Internal review notes and local tool settings removed from the repository;
  `ARCHITECTURE.md`, `AGENTS.md` and the `/security` page updated for the
  current app (Cloudflare Workers hosting, My Domain sign-in, OAuth CORS
  setting, accurate `connect-src`).

### Fixed — browser sign-in (verified end to end against a live scratch org)

- **Sign-in could never complete in the browser.** Two blockers found on the
  first real round-trip: the token endpoint needs the org setting "Enable CORS
  for OAuth endpoints" (never mentioned in setup, and off in the seed org),
  and the identity lookup went to login/test.salesforce.com, which never
  answer CORS. Identity is now read from the org's My Domain (best effort),
  and the setup steps cover the OAuth CORS setting.
- **`/connect` redesigned around My Domain.** The Production/Sandbox options
  pointed at login/test.salesforce.com, where a browser token exchange cannot
  work; the wizard now takes the org's My Domain (Lightning and Setup URLs are
  normalised), shows a single setup checklist shared with `/install`, checks
  the org's CORS settings before redirecting, and explains token errors
  (`invalid_client`, `invalid_client_id`, `redirect_uri_mismatch`, blocked
  users) in plain language. The forced `prompt=login consent` is gone.
- **Token hardening.** `instance_url` and the identity URL must be
  `https://*.salesforce.com` before the bearer token is sent; pending sign-ins
  expire after 10 minutes; Salesforce error text on `/callback` is shown only
  for a sign-in this tab started.
- Query pagination requested `/services/data/vNN/services/data/vNN/...` for
  the second page (`nextRecordsUrl` is instance-relative).
- The app header shows the org name and environment (sandbox/scratch) instead
  of the org id.
- Seed scratch-org metadata now enables OAuth CORS, allows the production
  origin, and lists the production callback URL.

### Security

- **No Cloudflare build variables needed.** Public build values
  (`PUBLIC_SF_API_VERSION`, `PUBLIC_APP_ORIGIN`) live in a committed
  `.env.production`.
- **Build Node version pinned in the repo.** `.node-version` (22.23.4) drives
  both Cloudflare Workers Builds and GitHub CI, so production and preview
  builds cannot drift. A `NODE_VERSION` build variable would override it, so
  none is set.
- **Astro 7 upgrade** (astro 7.4, @astrojs/svelte 9.1, @astrojs/mdx 8.1, vitest
  latest; the Cloudflare build now runs a Node version Astro 7.4 accepts).
  `npm audit --omit=dev` is down from 1 critical and several high to 1 low
  (esbuild's Windows dev server, pulled in by `tsx`; not part of the site).

- **CSP no longer allows inline scripts wholesale.** `script-src 'unsafe-inline'`
  is gone from `public/_headers`. A final build step (`csp-inline-hashes` in
  `astro.config.mjs`) hashes every inline `<script>` in the built pages and
  writes `'sha256-…'` sources into `dist/_headers`, so new inline scripts are
  covered automatically and injected ones do not run. The build fails on inline
  event-handler attributes. `/security` describes the generated policy.
- **Sign out revokes the token.** Signing out now sends a best-effort
  `POST /services/oauth2/revoke` to the org before discarding the session
  (skipped for dev-mock sessions), and asks whether to also delete local scan
  data. `/security` and `/privacy` now state plainly that scan history and
  reports persist in IndexedDB until the user deletes them.
- Citation links in the finding detail only link to `https:` URLs and use
  `rel="noopener noreferrer"`.

### Added (browser app)

- **Public sample report at `/demo`**, linked as "View a sample report" from
  the landing page and `/connect`. It runs the real rule catalog over the
  bundled fixture snapshot under a persistent "Sample data — not your org"
  banner, creates no session, stores nothing, and does not enable the dev-mock
  sign-in. Sample exports are prefixed `SAMPLE-`. The landing page's sample
  card now shows that same report's numbers, computed at build time.

### Fixed (browser app)

- **Phone layout.** No horizontal scrolling at 390px on `/app`, the scan and
  report pages, `/security` and `/callback`; findings render as stacked cards
  on phones and the scan-history table scrolls inside its card.
- **Findings table accessibility.** Rows are no longer `role="button"`; each
  finding has a real button, headers have `scope="col"`, the truncated ID
  column (identical for most rows) is replaced by the rule id, and rows without
  a deadline date say so. The finding detail is a labelled dialog: full-screen
  with a focus trap on phones, and no longer covering the sidebar on desktop.
- Sidebar "Scans" and "Overview" no longer point at the same place, and
  unavailable items are announced as unavailable.

### Fixed — scan engine and rule accuracy

Findings and severities change with this release; re-scan rather than
comparing against older reports.

- **`--region` no longer drops findings.** Region selection used to remove
  whole rules (a UK-scoped scan of the test org returned 10 findings instead
  of 18). Every rule now runs for every region; regions only order and scope
  the citations on each finding. CLI help, the browser region card, README and
  ARCHITECTURE say so.
- **"Not available" is no longer reported as "scanned, 0 assets".** Salesforce
  answers `INVALID_TYPE` both when an object does not exist at the session's
  API version and when the user may not see it. Scanners now record such
  objects as *not available or not permitted* (`skipped` when nothing in the
  category was readable, `partial` otherwise).
  - External Client Apps were invisible to browser scans: at API v66 the
    Tooling API does not expose `ExternalClientApplication` (REST does). It is
    now queried through REST with a Tooling fallback.
  - `ExternalCredential` is queried through the Tooling API (the REST query
    always failed and was ignored).
  - A missing `TenantSecret` no longer claims "Shield is not enabled"; the
    user may simply lack *Manage Encryption Keys*.
- **TLS probe (`--probe-tls`)**
  - Hybrid-KEM detection was wrong on OpenSSL ≥ 3.5, which reports no group
    name for ML-KEM hybrids: endpoints that negotiated X25519MLKEM768 were
    reported as "no hybrid". Support is now decided by a second handshake that
    offers only a hybrid group.
  - Certificates are no longer verified during the probe, so endpoints behind
    a private CA are inspected instead of reported unreachable; an untrusted
    chain is noted on the asset.
  - TLS 1.0/1.1 endpoints can be reached (OpenSSL security level lowered for
    the probe only) and are reported by the new **`R-TLS-OBSOLETE`** rule
    (critical).
- **Deadlines and severities corrected against the sources**
  - RSA below 2048 bits and SHA-1 signatures: date is 2013-12-31 (SP 800-131A),
    not 2020 or 2010.
  - A bare SHA-1 digest is high / deprecated (2030), no longer critical. MD5
    stays critical and no longer carries an invented date.
  - RSA ≥ 2048 and ECDSA: rationale now states the NIST IR 8547 schedule
    (deprecated after 2030, disallowed after 2035). The report summary no
    longer cites a "2033 prohibition", which is CNSA 2.0 for US national
    security systems only.
  - AES-128/192 is a low advisory with no deadline, no HNDL flag and no
    PCI/HIPAA/CMMC mapping; it cites CNSA 2.0 only.
  - Session timeout is a low hygiene advisory (it cited NIS 2 and an AC-12
    limit that do not exist). Timeouts are stored in minutes; the enum mapping
    was wrong (`SixtyMinutes` missing, `FifteenMinutes` shown as "0h").
  - Expired certificates are flagged however long ago they expired (those
    expired more than 30 days or less than 24 hours ago matched nothing).
- **Sources:** NIST SP 800-131A now cites Rev. 2, the edition in force (the
  Rev. 3 link was a 404; Rev. 3 is a draft). NIST IR 8547 updated to the final
  report of 27 October 2026.
- **Apex scanning**
  - Triggers are scanned as well as classes.
  - Added `Crypto.signXML`, `verify`, `verifyWithCertificate`, `verifyHMac`
    and `generateAesKey`.
  - A call whose algorithm is a variable is listed as *unresolved* (low)
    instead of being missed; constants are resolved.
  - Hardcoded keys are found as `Blob.valueOf`, `EncodingUtil.base64Decode`
    and `EncodingUtil.convertFromHex` literals, inline or via a variable, for
    AES, HMAC and signing keys.
  - SHA-256+, HMAC-SHA256+ and AES-256 calls are inventoried in the CBOM with
    no finding.
  - `/*/` no longer ends a block comment early.
- **SAML:** RSA request signing produced no finding because the API exposes no
  key size; it is now reported as "RSA with an unknown key size".
- **Shield:** key origin read from the real `TenantSecret.Source` values
  (`HSM`, `UPLOADED`, `REMOTE`); `BYOK` never matched.
- **Duplicate finding removed:** an Apex ECDSA call matched both `R-ECDSA` and
  `R-APEX-CRYPTO`. `R-ECDSA` also no longer matches TLS cipher-suite names.
  `ML-DSA` / `SLH-DSA` are no longer treated as quantum-vulnerable.
- **HNDL flag** is limited to key establishment and encryption. Signing
  certificates, SAML/OIDC signing and Apex signatures are no longer flagged.
- **CBOM:** RSA reports quantum security level 0 at every key size; HTTPS
  endpoints are typed `tls` with the probed version; certificates and
  protocols no longer carry `algorithmProperties` (certificates gain
  `certificateProperties.notValidAfter`); session settings, Connected Apps,
  auth providers and packages are no longer listed as keys or libraries; HMAC
  is a `mac`; quantum safety is `true` / `false` / `unknown`; OIDs added for
  AES-CBC and RSA-SHA384.
- **VEX:** advisory findings are `affected`, not `under_investigation`.
  Categories that were not fully scanned each add an `under_investigation`
  statement, so a failed scan is not an empty document.
- **PDF:** the methodology no longer claims severity is computed from data
  sensitivity and exposure; "Earliest regulatory deadline" (which printed
  dates such as 2010-12-31) is replaced by overdue and next-upcoming lines;
  the summary counts every replace-now finding, not only criticals.
- **CLI:** `qshield scan --help` exits 0; `--api-version` and `--overlay` are
  validated.
- Reports no longer contain a hardcoded `userLicense: "Salesforce"`.

### Changed

- **Rebranded as a free, open-source OpenSF project.** All references to the
  former commercial entity are gone; the site now presents QuantumShield as an
  Open Systems Foundation project, free for everyone under Apache 2.0, with a
  new "Free for everyone. Built in the open." section and an OpenSF-style
  header and footer on every public page.
- **Visual design aligned with the OpenSF design system**: OpenSF blue palette
  and CTA gradient, tonal layering and ambient shadows instead of hard
  borders, Poppins (display) + Inter (UI) replacing Source Serif 4 + Inter
  Tight (JetBrains Mono kept for evidence), rounder cards, pill chips, and
  links that no longer render with default browser underlines.

### Added

- **`R-TLS-RSA-KEX`** (critical): flags probed TLS 1.2 endpoints that negotiate
  static RSA key exchange (no forward secrecy), the first thing Salesforce's
  PQC white paper tells customers to remove.
- **`R-TLS-HYBRID-SF-SIDE`** (low, advisory): a hybrid-KEM-capable endpoint
  used to produce no finding, which read as "clean". It now records that the
  probe ran from the scanning machine and Salesforce callouts should still be
  assumed classical.
- **`R-SHIELD-KEY-ROTATION`** (low, advisory): active Shield tenant secrets not
  rotated in over 365 days. Shield assets now carry `lastRotatedAt`.
- **Sources:** Salesforce "Cryptographic Agility" PQC white paper (2026-03-18)
  and the NIS Cooperation Group's EU PQC implementation roadmap (2025-06).

### Changed

- TLS probe findings explain that probes run from the scanning machine, not
  from Salesforce, and cite the new sources.
- CI runs only cheap checks that need no Salesforce org, browser, or secrets.
  The advisory Playwright job was removed (run `npm run test:e2e` locally); a
  check that the committed generated rule/regulation tables are fresh was
  added, plus a job timeout and cancellation of superseded runs.

### Production-readiness wave (August 2026)

#### Added

- **Coverage model.** Every scan category (and the TLS probe) now records an
  explicit status — `scanned` / `partial` / `failed` / `skipped` — in
  `report.coverage`, surfaced in the PDF, CBOM, VEX, CSV, and JSON. Failed
  categories can no longer masquerade as "clean". The CLI exits `3` on partial
  coverage unless `--allow-partial` is passed.
- **CLI exit codes** documented and enforced: `0` success, `2` usage error,
  `3` partial scan, `10` authentication failure, `20` scan aborted/no output
  written. Unknown flags and missing values are now rejected instead of
  silently ignored.
- **Apache-2.0 licensing:** `LICENSE` (Apache License 2.0, Open Systems
  Foundation) and `NOTICE`.
- **CI** (GitHub Actions): typecheck for the web/engine and CLI projects
  (`tsconfig.cli.json` is new), unit tests, production build, and a
  package.json ↔ `src/lib/version.ts` version-consistency gate; Playwright
  e2e runs as an advisory job until stable.
- **Security headers** for Cloudflare Pages (`public/_headers`): CSP with
  `connect-src` restricted to Salesforce-owned domains, `frame-ancestors
  'none'`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
  The `/security` page now describes the deployed policy verbatim.
- **Self-hosted fonts** (Inter Tight, JetBrains Mono, Source Serif 4 as
  latin/latin-ext woff2 under `public/fonts/`) — a page load makes zero
  third-party requests.
- `generator` metadata ({name, version, mode: cli|browser}) stamped into
  reports from the single version source `src/lib/version.ts`.

#### Changed

- **Browser OAuth** switched from the deprecated implicit grant to
  authorization code + PKCE, matching the External Client App setup the wizard
  instructs users to create. Scopes reduced to `api` + `id` (`refresh_token`
  dropped); callback URLs are scrubbed of sensitive parameters.
- **Scanners no longer fabricate crypto facts.** Connected Apps and External
  Client Apps are inventoried without invented key sizes; SSO derives only
  from the SAML `RequestSignatureMethod` plus auth-provider inventory; Shield
  Platform Encryption records an explicit skip note when not licensed;
  session settings joined the scan surface.
- **Region and overlay semantics.** `--region` scopes regulatory framing
  without dropping universally applicable baseline rules; rules declare
  overlay mappings and findings carry `overlayIds`, so `--overlay` scopes the
  regulatory appendix rather than being a no-op.
- **Artifacts are schema-valid.** CBOM conforms to CycloneDX 1.6 (closed
  `assetType`/`primitive` enums, no non-spec fields); OpenVEX statements no
  longer carry `justification`/`impact_statement` on non-`not_affected`
  statuses.
- **Apex analysis** strips comments before matching (no more flagged
  commented-out code) and catches more weak crypto: `Crypto.sign('RSA')`
  (RSA-SHA1 alias), HMAC-MD5/HMAC-SHA1 MACs, AES-192.
- Network failures are now typed (`NetworkError`, `SalesforceApiError`);
  CORS is only ever diagnosed in browsers, so CLI users no longer get CORS
  advice for DNS/offline errors.
- `tsx` moved from devDependencies to dependencies (the `qshield` bin needs it
  at runtime); `engines` requires Node ≥ 22.12; package version aligned with
  `QSHIELD_VERSION` (0.1.0).
- Documentation reconciled with the implementation (README scan-surface table,
  ARCHITECTURE feature claims/threat model, install-guide OAuth scopes and
  propagation notes, repository links to `OpenSystemsFoundation/quantum-shield`).

#### Fixed

- CLI scans failed on Salesforce CLI 2.x, which redacts the access token in
  `sf org display` — added the `sf org auth show-access-token` fallback.
- Tooling API queries now paginate (`nextRecordsUrl`), so orgs with more than
  one page of Apex classes are fully scanned.
- CSV exports escape leading `=`, `+`, `-`, `@` (formula injection via
  attacker-influenceable org metadata).
- PDF rendering no longer crashes on non-Latin org/asset names (Unicode-safe
  text rendering instead of WinAnsi-only fonts).

#### Removed

- `jsforce` dependency (unused at runtime; its advisory chain included a
  critical `websocket-driver` finding).
- Google Fonts CDN links (replaced by self-hosted fonts).
- `/dev/pdf-preview` from production builds (still available in `astro dev`).

#### Security

- `npm audit` reduced from 16 advisories (10 high) to 5 (1 low, 2 moderate,
  2 high); the remainder are dev-toolchain findings whose fixes require the
  Astro 7 major upgrade, tracked in AGENTS.md.
