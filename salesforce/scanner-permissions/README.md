# Read-only scanner permission set

`QuantumShield_Scanner` lets a dedicated, non-administrator user run the
QuantumShield scan. It gives the user API access and read access to Setup
metadata. It gives no access to records, objects or fields, and no permission
to change configuration. Assign it on top of a **Minimum Access** profile.

The scan does not need a System Administrator. With this permission set it
covers everything except four Setup objects that Salesforce shows only to
users with configuration rights (see [What the read-only user cannot see](#what-the-read-only-user-cannot-see)).

## What it grants

| Permission (Setup label) | API name | Why the scan needs it |
| --- | --- | --- |
| API Enabled | `ApiEnabled` | The scan talks to the REST and Tooling APIs. |
| View Setup and Configuration | `ViewSetup` | Read Remote Site Settings, Named and External Credentials, SAML SSO, session settings, Apex source and the field-classification metadata. |
| View Roles and Role Hierarchy | `ViewRoles` | Salesforce requires it alongside View Setup and Configuration. It is read-only. |
| View External Client Apps | `ExternalClientAppViewer` | Inventory External Client Apps. |

Nothing else is granted. The scan never reads records. It reads Apex source
code, which View Setup and Configuration already shows in Setup.

What we checked the user **cannot** do with only this permission set and the
Minimum Access profile (tested in a scratch org):

- Deploy or change metadata. Salesforce answers *"use of the Metadata API
  requires a user with the ModifyAllData or ModifyMetadata permissions"*.
- Delete a Named Credential (*insufficient access rights*).
- Create records, for example an Account (no object access).

## Install

### With the Salesforce CLI

From a clone of this repository, signed in as an administrator of the target org:

```sh
sf project deploy start --metadata-dir salesforce/scanner-permissions --target-org <admin-alias>
```

### By hand in Setup

1. **Setup → Permission Sets → New.** Label `QuantumShield Scanner (read-only)`,
   API name `QuantumShield_Scanner`, License `--None--`. Save.
2. **System Permissions → Edit.** Turn on *API Enabled*, *View Setup and
   Configuration* (Salesforce turns on *View Roles and Role Hierarchy* with it)
   and *View External Client Apps*. Save.

If your org does not have External Client Apps yet, the CLI deploy reports
`ExternalClientAppViewer` as unknown. Delete that `<userPermissions>` block
from `permissionsets/QuantumShield_Scanner.permissionset` and deploy again.

## Create the scanning user

Pick one:

- **Salesforce license, profile `Minimum Access - Salesforce`.** Works with
  `sf org login web`, so a person can sign in the CLI in a browser.
- **Salesforce Integration license, profile `Minimum Access - API Only
  Integrations`.** API only and free in most editions (Enterprise and up
  include a few). Assign the *Salesforce API Integration* permission set
  license to the user first, then the permission set. The user cannot sign in
  to the UI, so authenticate the CLI with JWT bearer (`sf org login jwt`)
  through an External Client App your own team controls.

Then **Setup → Users → (the user) → Permission Set Assignments → Edit
Assignments** and add *QuantumShield Scanner (read-only)*.

Optional hardening for the Salesforce-license user: turn on *API Only User*
in a second permission set once the CLI is signed in, restrict login IP
ranges on the profile, and deactivate the user after the engagement.

If the browser sign-in is refused with an "app blocked" or "not admin
approved" message, your org restricts uninstalled connected apps. Approve the
Salesforce CLI app for this user in **Setup → Connected Apps OAuth Usage**, or
use the JWT route.

## Run the scan

```sh
sf org login web --alias customer-scan     # as the scanning user
qshield scan --target-org customer-scan
```

Expect `qshield` to exit with code 3 (partial coverage) because of the gaps
below. The report lists each one under *Scan coverage* with the permission
Salesforce would require. Add `--allow-partial` if a script needs exit 0.

## What the read-only user cannot see

Salesforce answers *"sObject type is not supported"* for these objects unless
the user has a configuration permission. None of those permissions is
read-only, so the permission set leaves them out.

| Scan area | Object | Permission Salesforce requires | Result with this permission set |
| --- | --- | --- | --- |
| Certificates & keys | `Certificate` (Tooling API) | Manage Certificates (can create, import and delete certificates) | Skipped |
| Connected Apps | `ConnectedApplication` | Customize Application (broad configuration rights) | Partial. External Client Apps are still listed. |
| Single Sign-On | `AuthProvider` | Customize Application **and** Manage Auth. Providers | Partial. SAML configurations, including the identity provider certificate, are still read. |
| Managed packages | `InstalledSubscriberPackage` (Tooling API) | Download AppExchange Packages (install and uninstall packages) | Skipped |
| Shield Platform Encryption | `TenantSecret` | Manage Encryption Keys | Skipped, same as for an administrator without that permission |

Of these, only the certificate inventory produces findings directly: every
certificate is checked for a quantum-vulnerable key. The Connected App, auth
provider and package inventories add context to the report but rarely
findings of their own.

Ways to close the gaps, from least to most access:

1. Have an administrator export **Setup → Certificate and Key Management** and
   **Setup → Installed Packages** and attach them to the report.
2. Add *Manage Certificates* to the scanning user for the duration of the scan.
   It is the only one of these permissions with a narrow scope.
3. Run the scan once as an administrator.

The permissions above were found by granting them one at a time to the test
user and querying again. *Download AppExchange Packages* could not be granted
in isolation (Salesforce makes it depend on create access to every object), so
that line is the one we have not confirmed by testing.

## How we tested it

In a fresh scratch org seeded from `salesforce/` plus a self-signed
certificate, a SAML SSO configuration with an RSA-SHA1 identity provider
certificate, an OpenID Connect auth provider and an External Credential, we
ran the full scan as the scratch-org System Administrator and as a
`Minimum Access - Salesforce` user with only this permission set:

| | Administrator | Read-only user |
| --- | --- | --- |
| Findings | 23 | 22 |
| CBOM components | 30 | 29 |
| Data-sensitivity profile (11 objects, 15 entries) | identical | identical |

The only missing finding is the self-signed certificate (Certificate is not
visible, see above). The other 22 findings are identical field for field,
including severity and priority band. A user on `Minimum Access - API Only
Integrations` with the Salesforce Integration license produced the same 22
findings.

Two scanner changes made this parity possible, and they ship with this
permission set:

- Apex source is read through the REST API when the Tooling API refuses it.
  The Tooling API's `ApexClass` needs *Author Apex*; the REST `ApexClass`
  carries the same source and needs only *View Setup and Configuration*.
- Field classification is read through the Tooling API, which is not limited
  by the scanning user's field-level security. Before, a user without field
  access saw an empty data-sensitivity profile and every finding was ranked
  as if the org held personal data.
