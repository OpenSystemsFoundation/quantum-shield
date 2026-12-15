# QuantumShield Scanner permission set: scan without the System Administrator profile

By default QuantumShield is run as a System Administrator. Some customers do
not want the scan to depend on that profile. For them, this folder ships one
permission set, `QuantumShield_Scanner`, for a dedicated scanning user on a
**Minimum Access** profile. With it, the scan gives the same results as a
System Administrator scan, except for the list of installed managed packages
(see [Managed packages](#managed-packages)).

It is an alternative, not a restriction. Salesforce only shows some of the
setup the scan inventories (certificates, Connected Apps, auth providers)
to users who can also change configuration, so the
permission set grants broad rights too. What changes is that access comes
from one named, documented permission set on a dedicated user that the
customer can review, time-box and remove, instead of from the System
Administrator profile. The scan itself only reads; it never writes to the org.

## Quick start

```sh
# As an administrator of the target org, from a clone of this repository:
sf project deploy start --metadata-dir salesforce/scanner-permissions --target-org <admin-alias>

# In Setup: create the scanning user on a Minimum Access profile and assign
# "QuantumShield Scanner" (see "Create the scanning user").

# As the scanning user:
sf org login web --alias customer-scan
qshield scan --target-org customer-scan
```

## Install

### With the Salesforce CLI

From a clone of this repository, signed in as an administrator of the target
org:

```sh
sf project deploy start --metadata-dir salesforce/scanner-permissions --target-org <admin-alias>
```

This creates `QuantumShield_Scanner` with every permission listed under
[What the permission set grants](#what-the-permission-set-grants). Deploying
does not assign it to anyone.

If your org does not have External Client Apps yet, the deploy reports
`ExternalClientAppViewer` as unknown. Delete that `<userPermissions>` block
from `permissionsets/QuantumShield_Scanner.permissionset` and deploy again.

### Or by hand in Setup

1. **Setup → Permission Sets → New.** Label `QuantumShield Scanner`, API name
   `QuantumShield_Scanner`, License `--None--`. Save.
2. **System Permissions → Edit.** Turn on *API Enabled*, *View Setup and
   Configuration*, *View External Client Apps*, *Manage Certificates*,
   *Customize Application* and *Manage Auth. Providers*. Setup adds the
   permissions these depend on when you save.

## What the permission set grants

| Permission (Setup label) | API name | Why |
| --- | --- | --- |
| API Enabled | `ApiEnabled` | The scan talks to the REST and Tooling APIs. |
| View Setup and Configuration | `ViewSetup` | Remote Site Settings, Named and External Credentials, SAML SSO, session settings, Apex source, field classification. |
| View Roles and Role Hierarchy | `ViewRoles` | Required by Salesforce with View Setup and Configuration. |
| View External Client Apps | `ExternalClientAppViewer` | Inventory External Client Apps. |
| Manage Certificates | `ManageCertificates` | Inventory certificates and their key sizes (`Certificate`). |
| Customize Application | `CustomizeApplication` | Inventory classic Connected Apps (`ConnectedApplication`) and, with Manage Auth. Providers, auth providers. |
| Manage Custom Permissions | `ManageCustomPermissions` | Required by Salesforce with Customize Application. |
| Manage Auth. Providers | `ManageAuthProviders` | Inventory auth providers (`AuthProvider`). |

Salesforce refuses to save *Manage Auth. Providers* without the following, so
they are in the file for that reason only: Assign Permission Sets, Author
Apex, Manage MFA in User Interface, Freeze Users, Manage Internal Users,
Manage IP Addresses, Manage Login Access Policies, Manage Password Policies,
Manage Profiles and Permission Sets, Manage Roles, Manage Sharing, Manage
Users, Modify Metadata Through Metadata API Functions, Monitor Login History,
Reset User Passwords and Unlock Users, View All Users.

### Managed packages

The permission set does **not** cover the list of installed managed packages
(`InstalledSubscriberPackage`). Salesforce shows it only to users with
*Download AppExchange Packages*, and makes that permission depend on Modify
All Data, View All Data and create access to every object in the org. That is
a System Administrator in all but name, and the object list differs per org,
so it cannot be part of a deployable permission set.

With `QuantumShield_Scanner`, the report lists managed packages as skipped and
says which permission is missing. **If the customer wants managed packages in
the report, run the scan as a System Administrator instead.**

### What this means for the customer's security review

Together these permissions are broad: the user can change configuration,
manage users and assign itself further permissions. The scan does none of that; it
only sends read queries. What the customer gains over the System
Administrator profile:

- The access is one named permission set on a dedicated user, so it is easy
  to review, to log, and to take away.
- It can be assigned with an **expiry date** (Setup → Users → the user →
  Permission Set Assignments → Edit Assignments → *Expires On*), so it is
  removed automatically after the scan window.
- It leaves out Modify All Data and View All Data, which the System
  Administrator profile includes.

Shield Platform Encryption keys (`TenantSecret`) need *Manage Encryption
Keys*, which a System Administrator does not have by default either, so the
permission set does not include it. Add it if the customer wants Shield keys
in the report.

## Create the scanning user

Pick one:

- **Salesforce license, profile `Minimum Access - Salesforce`.** Works with
  `sf org login web`, so a person can sign the CLI in through a browser.
- **Salesforce Integration license, profile `Minimum Access - API Only
  Integrations`.** API only, and included in most editions (Enterprise and up
  get a few). Assign the *Salesforce API Integration* permission set license
  to the user first, then the permission set. The user cannot sign in to the
  UI, so authenticate the CLI with JWT bearer (`sf org login jwt`) through an
  External Client App your own team controls.

Then **Setup → Users → the user → Permission Set Assignments → Edit
Assignments**, add *QuantumShield Scanner*, and set an expiry date if you want
one.

If the browser sign-in is refused with an "app blocked" or "not admin
approved" message, your org restricts uninstalled connected apps. Approve the
Salesforce CLI app for this user in **Setup → Connected Apps OAuth Usage**, or
use the JWT route.

## Run the scan

```sh
sf org login web --alias customer-scan     # as the scanning user
qshield scan --target-org customer-scan
```

The scan behaves as it does for an administrator, except that managed
packages are reported as skipped. If another category is reported as skipped
or partial with a note such as *"Salesforce shows certificates only to users
with Manage Certificates"*, the user is missing a permission: check that the
permission set is assigned.

After the scan, remove the assignment (or let it expire) and deactivate the
user if it is not needed again.

## How we tested it

In a fresh scratch org seeded from `salesforce/` plus a self-signed
certificate, a SAML SSO configuration with an RSA-SHA1 identity provider
certificate, an OpenID Connect auth provider and an External Credential, we
ran the full scan as the scratch-org System Administrator and as a
`Minimum Access - Salesforce` user with only `QuantumShield_Scanner`:

| | System Administrator | QuantumShield_Scanner user |
| --- | --- | --- |
| Findings | 23 | 23, identical field for field |
| CBOM components | 30 | 30, identical |
| Data-sensitivity profile | 15 entries | identical |
| Coverage | all scanned, Shield skipped | identical, except managed packages skipped |

A `Minimum Access - API Only Integrations` user on the Salesforce Integration
license with the same permission set gave the same result. The scratch org had
no managed packages installed, so skipping that category changed no findings
there; in an org with managed packages, their inventory is the one thing an
administrator scan adds.

Two scanner changes ship with this permission set, because Salesforce answers
differently for users without the System Administrator profile:

- Apex source is read through the REST API when the Tooling API refuses it.
  The Tooling API's `ApexClass` needs *Author Apex*; the REST `ApexClass`
  carries the same source with *View Setup and Configuration*.
- Field classification is read through the Tooling API, which is not limited
  by the scanning user's field-level security. Before, a user without field
  access saw an empty data-sensitivity profile and every finding was ranked as
  if the org held personal data.
