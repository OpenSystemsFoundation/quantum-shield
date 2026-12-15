# Scanner permission sets: scan without a System Administrator

QuantumShield normally runs as a System Administrator. For customers who do
not want that, this folder ships two permission sets for a dedicated scanning
user on a **Minimum Access** profile:

| Permission set | Assign it when | Coverage |
| --- | --- | --- |
| `QuantumShield_Scanner` (read-only) | Always. It is the base. | Everything except certificates, classic Connected Apps, auth providers and managed packages |
| `QuantumShield_Scanner_Full_Coverage` (add-on) | You want the same results as an administrator scan | Adds certificates, classic Connected Apps and auth providers. Not read-only: read [what the add-on grants](#what-the-full-coverage-add-on-grants) first |

With both assigned, the scan matched a System Administrator scan finding for
finding in our tests. The one area neither set covers is the managed-package
inventory ([why](#managed-packages)).

## Quick start

```sh
# 1. As an administrator of the target org: deploy both permission sets
sf project deploy start --metadata-dir salesforce/scanner-permissions --target-org <admin-alias>

# 2. In Setup: create the scanning user and assign the permission sets (below)

# 3. As the scanning user: sign in and scan
sf org login web --alias customer-scan
qshield scan --target-org customer-scan
```

## `QuantumShield_Scanner` (read-only base)

| Permission (Setup label) | API name | Why the scan needs it |
| --- | --- | --- |
| API Enabled | `ApiEnabled` | The scan talks to the REST and Tooling APIs. |
| View Setup and Configuration | `ViewSetup` | Read Remote Site Settings, Named and External Credentials, SAML SSO, session settings, Apex source and the field-classification metadata. |
| View Roles and Role Hierarchy | `ViewRoles` | Salesforce requires it alongside View Setup and Configuration. It is read-only. |
| View External Client Apps | `ExternalClientAppViewer` | Inventory External Client Apps. |

That is all it grants. It gives no access to records, objects or fields, and no
permission to change configuration. The scan never reads records. It does read
Apex source code, which View Setup and Configuration already shows in Setup.

With only the base set and a Minimum Access profile, we checked that the user
**cannot** deploy or change metadata (*"use of the Metadata API requires a user
with the ModifyAllData or ModifyMetadata permissions"*), delete a Named
Credential (*insufficient access rights*) or create records.

What the base set leaves out, and what the report says about it:

| Scan area | Object | Result with the base set only |
| --- | --- | --- |
| Certificates & keys | `Certificate` | Skipped |
| Connected Apps | `ConnectedApplication` | Partial: External Client Apps are still listed |
| Single Sign-On | `AuthProvider` | Partial: SAML configurations, including the identity provider certificate, are still read |
| Managed packages | `InstalledSubscriberPackage` | Skipped |

Each gap appears under *Scan coverage* in the report with the permission that
would close it. `qshield` exits with code 3 (partial coverage) because of the
two partial areas; add `--allow-partial` if a script needs exit 0.

## What the full-coverage add-on grants

Salesforce shows certificates, classic Connected Apps and auth providers only
to users who can also change configuration. There is no read-only permission
for them: we granted every read-only permission one at a time, including View
All Data, and none worked. The add-on therefore contains these permissions:

| Needed for | Permission (Setup label) | What else it allows |
| --- | --- | --- |
| Certificates | Manage Certificates | Create, import and delete certificates and keys |
| Classic Connected Apps | Customize Application, Manage Custom Permissions (required with it) | Change most org configuration |
| Auth providers | Manage Auth. Providers | Create and change auth providers |

Salesforce makes *Manage Auth. Providers* depend on a further set of
permissions, and refuses to save the permission set without them. They come
with the add-on for that reason only:

Assign Permission Sets, Author Apex, Manage MFA in User
Interface (`DelegatedTwoFactor`), Freeze Users, Manage Internal Users,
Manage IP Addresses, Manage Login Access Policies, Manage Password Policies,
Manage Profiles and Permission Sets, Manage Roles, Manage Sharing, Manage
Users, Modify Metadata Through Metadata API Functions, Monitor Login History,
Reset User Passwords and Unlock Users, View All Users.

The add-on also repeats the base set's four permissions, because Salesforce
checks dependencies inside each permission set.

**Be clear with the customer about what this means.** A user with Manage Users
and Assign Permission Sets can give itself any other permission, so with the
add-on the scanning user is close to an administrator in what it *could* do.
The scan itself still only reads. The add-on's value is that it is an explicit,
documented and removable grant on a dedicated user, not that it limits power.
Recommended handling:

- Assign the add-on with an **expiry date** (Setup → Users → the user →
  Permission Set Assignments → Edit Assignments, then set *Expires On*), so it
  is removed automatically after the scan window.
- Or assign it for the scan and remove it straight afterwards.
- If the customer will not accept that, skip the add-on and close the gaps by
  hand: an administrator exports **Setup → Certificate and Key Management**,
  **Setup → Connected Apps** and **Setup → Auth. Providers** and the reviewer
  attaches them to the report.

Certificates are the gap that matters most: every certificate is checked for a
quantum-vulnerable key, so leaving them out can hide findings. The Connected
App and auth provider inventories add context but rarely findings of their
own. If only one gap must close, a third option is to add *Manage
Certificates* alone to a copy of the base set: it has no dependencies.

## Managed packages

`InstalledSubscriberPackage` is shown only to users with *Download AppExchange
Packages*. Salesforce makes that permission depend on create access to every
object in the org and most administrator permissions (Customize Application,
Manage Users, Manage Sharing and many more). That is a System Administrator in
all but name, and the object list differs per org, so it cannot be shipped in
a permission set. Neither set includes it, and managed packages show as
skipped. Have an administrator export **Setup → Installed Packages** if the
review needs the package list.

Shield Platform Encryption keys (`TenantSecret`) need *Manage Encryption Keys*,
which a System Administrator does not have by default either. Neither set
includes it; the scan reports Shield as skipped with that reason, the same as
it does for an administrator.

## Install

### With the Salesforce CLI

From a clone of this repository, signed in as an administrator of the target
org:

```sh
sf project deploy start --metadata-dir salesforce/scanner-permissions --target-org <admin-alias>
```

This deploys both permission sets. Deploying does not assign them to anyone.

If your org does not have External Client Apps yet, the deploy reports
`ExternalClientAppViewer` as unknown. Delete that `<userPermissions>` block
from both files in `permissionsets/` and deploy again.

### By hand in Setup

1. **Setup → Permission Sets → New.** Label `QuantumShield Scanner (read-only)`,
   API name `QuantumShield_Scanner`, License `--None--`. Save.
2. **System Permissions → Edit.** Turn on *API Enabled*, *View Setup and
   Configuration* (Salesforce turns on *View Roles and Role Hierarchy* with it)
   and *View External Client Apps*. Save.
3. For full coverage, create a second permission set
   `QuantumShield_Scanner_Full_Coverage` and turn on *Manage Certificates*,
   *Customize Application* and *Manage Auth. Providers*. Setup lists the
   permissions they depend on and turns them on when you confirm.

## Create the scanning user

Pick one:

- **Salesforce license, profile `Minimum Access - Salesforce`.** Works with
  `sf org login web`, so a person can sign in the CLI in a browser.
- **Salesforce Integration license, profile `Minimum Access - API Only
  Integrations`.** API only and included in most editions (Enterprise and up
  get a few free). Assign the *Salesforce API Integration* permission set
  license to the user first, then the permission sets. The user cannot sign in
  to the UI, so authenticate the CLI with JWT bearer (`sf org login jwt`)
  through an External Client App your own team controls.

Then **Setup → Users → the user → Permission Set Assignments → Edit
Assignments**, add *QuantumShield Scanner (read-only)* and, for full coverage,
*QuantumShield Scanner (full coverage add-on)* with an expiry date.

Optional hardening for the Salesforce-license user: restrict login IP ranges
on the profile, and deactivate the user after the engagement.

If the browser sign-in is refused with an "app blocked" or "not admin
approved" message, your org restricts uninstalled connected apps. Approve the
Salesforce CLI app for this user in **Setup → Connected Apps OAuth Usage**, or
use the JWT route.

## Run the scan

```sh
sf org login web --alias customer-scan     # as the scanning user
qshield scan --target-org customer-scan
```

| Assigned | Expected coverage | Exit code |
| --- | --- | --- |
| Base set only | Certificates and packages skipped; Connected Apps and SSO partial | 3 (use `--allow-partial` for 0) |
| Base set + add-on | Everything except managed packages (skipped) | 0 |

After the scan, remove the add-on (or let it expire) and deactivate the user if
it is not needed again.

## How we tested it

In a fresh scratch org seeded from `salesforce/` plus a self-signed
certificate, a SAML SSO configuration with an RSA-SHA1 identity provider
certificate, an OpenID Connect auth provider and an External Credential, we ran
the full scan as the scratch-org System Administrator and as a
`Minimum Access - Salesforce` user:

| | Administrator | Base set | Base set + add-on |
| --- | --- | --- | --- |
| Findings | 23 | 22 | 23 |
| CBOM components | 30 | 29 | 30 |
| Data-sensitivity profile | 15 entries | identical | identical |

With the base set, the only missing finding is the self-signed certificate;
the other 22 are identical field for field, including severity and priority
band. With the add-on, every finding, every CBOM component and the data
profile are identical to the administrator scan. A user on `Minimum Access -
API Only Integrations` with the Salesforce Integration license and the base set
produced the same 22 findings as the Salesforce-license user.

The scratch org had no managed packages installed, so the administrator
package inventory was empty too; managed packages remain skipped for the
scanning user, as described above.

Two scanner changes made this possible, and they ship with these permission
sets:

- Apex source is read through the REST API when the Tooling API refuses it.
  The Tooling API's `ApexClass` needs *Author Apex*; the REST `ApexClass`
  carries the same source and needs only *View Setup and Configuration*.
- Field classification is read through the Tooling API, which is not limited
  by the scanning user's field-level security. Before, a user without field
  access saw an empty data-sensitivity profile and every finding was ranked as
  if the org held personal data.
