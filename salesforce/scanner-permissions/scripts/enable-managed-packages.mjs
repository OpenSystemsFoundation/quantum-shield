#!/usr/bin/env node
/**
 * Turns on "Download AppExchange Packages" (InstallPackaging) in the
 * QuantumShield_Scanner permission set, so the scan can list installed
 * managed packages (InstalledSubscriberPackage).
 *
 * Salesforce makes that permission depend on other user permissions and on
 * create access to every object in the org. The object list differs per org,
 * so it cannot be shipped in the permission set file; this script asks the
 * org which permissions it requires and adds them to the same permission set,
 * just as Setup does when you tick the box by hand.
 *
 * Usage (as an administrator of the target org, after deploying the
 * permission set):
 *   node salesforce/scanner-permissions/scripts/enable-managed-packages.mjs --target-org <admin-alias>
 *
 * Needs only Node 22+ and the Salesforce CLI (sf). Safe to run again.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PERMISSION_SET = 'QuantumShield_Scanner';
const API_VERSION = '66.0';
const MAX_ROUNDS = 12;

const VERB_FIELDS = {
  Read: ['PermissionsRead'],
  Create: ['PermissionsRead', 'PermissionsCreate'],
  Edit: ['PermissionsRead', 'PermissionsEdit'],
  Delete: ['PermissionsRead', 'PermissionsEdit', 'PermissionsDelete'],
  'View All': ['PermissionsRead', 'PermissionsViewAllRecords'],
  'Modify All': [
    'PermissionsRead',
    'PermissionsEdit',
    'PermissionsDelete',
    'PermissionsViewAllRecords',
    'PermissionsModifyAllRecords',
  ],
};

function parseArgs(argv) {
  const args = { targetOrg: '' };
  for (let i = 0; i < argv.length; i += 1) {
    if ((argv[i] === '--target-org' || argv[i] === '-o') && argv[i + 1]) args.targetOrg = argv[++i];
    else if (argv[i] === '--help' || argv[i] === '-h') args.help = true;
  }
  return args;
}

const workDir = mkdtempSync(path.join(tmpdir(), 'qs-perms-'));

function sf(args) {
  const res = spawnSync('sf', args, { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
  if (res.error) throw new Error(`Could not run the Salesforce CLI (sf): ${res.error.message}`);
  return res;
}

/** Calls the REST API through `sf api request rest`; returns { ok, data }. */
function rest(org, method, urlPath, body) {
  const args = ['api', 'request', 'rest', urlPath, '--method', method, '--target-org', org];
  if (body !== undefined) {
    const file = path.join(workDir, 'body.json');
    writeFileSync(file, JSON.stringify(body));
    args.push('--body', `@${file}`);
  }
  const res = sf(args);
  let data;
  try {
    data = res.stdout.trim() ? JSON.parse(res.stdout) : null;
  } catch {
    data = res.stdout;
  }
  return { ok: res.status === 0, data, stderr: res.stderr };
}

function query(org, soql) {
  const res = rest(org, 'GET', `/services/data/v${API_VERSION}/query?q=${encodeURIComponent(soql)}`);
  if (!res.ok) throw new Error(`Query failed: ${JSON.stringify(res.data ?? res.stderr).slice(0, 500)}`);
  return res.data.records;
}

/** Splits Salesforce's dependency errors into user and object permissions. */
function parseDependencies(errors) {
  const userPerms = new Set();
  const objectPerms = new Map(); // object -> Set(field)
  const unknown = new Set();
  const messages = new Set((Array.isArray(errors) ? errors : [errors]).map((e) => e?.message ?? String(e)));
  for (const message of messages) {
    const m = /^Permission (.+?) depends on permission\(s\): (.+)$/s.exec(message.trim());
    if (!m) {
      unknown.add(message);
      continue;
    }
    for (const item of m[2].split(',').map((s) => s.trim()).filter(Boolean)) {
      const verb = Object.keys(VERB_FIELDS).find((v) => item.startsWith(`${v} `));
      if (verb) {
        const object = item.slice(verb.length + 1);
        const fields = objectPerms.get(object) ?? new Set();
        VERB_FIELDS[verb].forEach((f) => fields.add(f));
        objectPerms.set(object, fields);
      } else if (/^\w+$/.test(item)) {
        userPerms.add(item);
      } else {
        unknown.add(message);
      }
    }
  }
  return { userPerms, objectPerms, unknown };
}

function upsertObjectPermissions(org, parentId, objectPerms) {
  const existing = new Map(
    query(org, `SELECT Id, SobjectType FROM ObjectPermissions WHERE ParentId = '${parentId}'`).map((r) => [
      r.SobjectType,
      r.Id,
    ]),
  );
  const records = [...objectPerms].map(([object, fields]) => {
    const rec = { attributes: { type: 'ObjectPermissions' } };
    for (const f of fields) rec[f] = true;
    if (existing.has(object)) rec.Id = existing.get(object);
    else Object.assign(rec, { ParentId: parentId, SobjectType: object });
    return rec;
  });
  const failures = [];
  for (const [method, list] of [
    ['POST', records.filter((r) => !r.Id)],
    ['PATCH', records.filter((r) => r.Id)],
  ]) {
    for (let i = 0; i < list.length; i += 200) {
      const chunk = list.slice(i, i + 200);
      const res = rest(org, method, `/services/data/v${API_VERSION}/composite/sobjects`, {
        allOrNone: false,
        records: chunk,
      });
      const results = Array.isArray(res.data) ? res.data : [];
      results.forEach((r, j) => {
        if (!r.success) failures.push(`${chunk[j].SobjectType ?? chunk[j].Id}: ${r.errors?.[0]?.message ?? 'failed'}`);
      });
      if (!res.ok && results.length === 0) failures.push(JSON.stringify(res.data).slice(0, 300));
    }
  }
  return failures;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.targetOrg) {
    console.log('Usage: node enable-managed-packages.mjs --target-org <admin-alias>');
    process.exit(args.help ? 0 : 2);
  }
  const org = args.targetOrg;
  const [ps] = query(org, `SELECT Id FROM PermissionSet WHERE Name = '${PERMISSION_SET}'`);
  if (!ps) {
    throw new Error(
      `Permission set ${PERMISSION_SET} not found. Deploy it first: sf project deploy start --metadata-dir salesforce/scanner-permissions --target-org ${org}`,
    );
  }

  const body = { PermissionsInstallPackaging: true };
  const addedUser = new Set();
  const addedObjects = new Set();
  for (let round = 1; round <= MAX_ROUNDS; round += 1) {
    const res = rest(org, 'PATCH', `/services/data/v${API_VERSION}/sobjects/PermissionSet/${ps.Id}`, body);
    if (res.ok) {
      console.log(`Done: ${PERMISSION_SET} now includes Download AppExchange Packages.`);
      console.log(`Added ${addedUser.size} user permissions and access to ${addedObjects.size} objects that Salesforce requires with it.`);
      if (addedUser.size) console.log(`User permissions: ${[...addedUser].sort().join(', ')}`);
      return;
    }
    const { userPerms, objectPerms, unknown } = parseDependencies(res.data);
    if (unknown.size > 0 || (userPerms.size === 0 && objectPerms.size === 0)) {
      throw new Error(`Salesforce refused the change:\n${[...unknown].join('\n') || JSON.stringify(res.data).slice(0, 1000)}`);
    }
    for (const p of userPerms) {
      body[`Permissions${p}`] = true;
      addedUser.add(p);
    }
    if (objectPerms.size > 0) {
      console.log(`Round ${round}: adding object access for ${objectPerms.size} objects…`);
      const failures = upsertObjectPermissions(org, ps.Id, objectPerms);
      objectPerms.forEach((_v, k) => addedObjects.add(k));
      if (failures.length) console.warn(`  ${failures.length} object permissions were refused, e.g. ${failures[0]}`);
    }
    if (userPerms.size > 0) console.log(`Round ${round}: adding ${userPerms.size} user permissions…`);
  }
  throw new Error(`Gave up after ${MAX_ROUNDS} rounds; Salesforce kept asking for more permissions.`);
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
