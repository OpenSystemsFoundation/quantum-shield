# @opensf/qshield

`qshield` is a local, read-only post-quantum readiness scanner for Salesforce
orgs. It reuses the Salesforce CLI (`sf`) session already on your machine,
reads the org's cryptography (certificates, Connected Apps, Named Credentials,
Remote Sites, SSO, Shield Platform Encryption, Apex crypto, session settings,
packages and, if you ask, live TLS endpoints) and writes a PDF report, a
CycloneDX CBOM, OpenVEX, CSV and a full JSON report. Nothing is uploaded and
nothing is written to the org.

```sh
npm install -g @opensf/qshield      # Node >= 22.23.4
sf org login web --alias my-org     # once, with the Salesforce CLI
qshield doctor                      # check readiness
qshield scan --target-org my-org    # reports land in ./qshield-out/
```

Every command takes `--json` and prints one JSON document on stdout, and exit
codes are stable, so CI pipelines and AI agents can drive it. Run
`qshield help` for everything.

- **Agent skill.** `qshield skill install` copies the bundled `quantumshield`
  skill into `~/.claude/skills` (or `--project` for `.claude/skills`).
- **Brand packs.** `qshield scan --brand <dir>` white-labels the PDF with
  your logo, colours and fonts. See
  [docs/brand-packs.md](https://github.com/OpenSystemsFoundation/quantum-shield/blob/main/docs/brand-packs.md);
  the JSON schema ships in `schemas/brand.v1.schema.json`.

This package is a single bundled file with no runtime dependencies. Source,
issues and the web app: https://github.com/OpenSystemsFoundation/quantum-shield.
Apache-2.0, by the Open Systems Foundation.
