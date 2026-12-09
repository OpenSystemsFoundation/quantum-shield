import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cwd, stderr, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';
import { describeFlags, getBool, getString, parseFlagsStrict, type FlagSpec, type ParsedArgs } from '../args.js';
import { EXIT } from '../exitCodes.js';
import { writeJson, writeJsonError } from '../output/json.js';
import { QSHIELD_VERSION } from '@opensf/qshield-engine/version';
import { helpCommand } from './help.js';

export const SKILL_NAME = 'quantumshield';

const SKILL_FLAGS: FlagSpec[] = [
  { name: 'project' },
  { name: 'dir', takesValue: true },
  { name: 'json' },
  { name: 'help', short: 'h' },
];

/**
 * The skill that ships with this CLI. The bundle (dist/qshield.mjs) uses the
 * copy packed next to it in `skills/`; the TypeScript sources in a clone use
 * the repository's `.agents/skills`, the one place the skill is edited.
 */
export function findBundledSkill(self: string = fileURLToPath(import.meta.url)): string | undefined {
  let dir = path.dirname(self);
  for (let i = 0; i < 5; i += 1) {
    const pkg = path.join(dir, 'package.json');
    if (existsSync(pkg) && path.basename(dir) !== 'src') {
      const bundled = path.relative(dir, self).startsWith(`dist${path.sep}`);
      const candidate = bundled
        ? path.join(dir, 'skills', SKILL_NAME)
        : path.resolve(dir, '..', '..', '.agents', 'skills', SKILL_NAME);
      return existsSync(path.join(candidate, 'SKILL.md')) ? candidate : undefined;
    }
    dir = path.dirname(dir);
  }
  return undefined;
}

/** Where `qshield skill install` puts the skill folder. */
export function skillTarget(opts: { project?: boolean; dir?: string; home?: string; cwd?: string }): string {
  const base = opts.dir
    ? path.resolve(opts.cwd ?? cwd(), opts.dir.replace(/^~(?=$|\/)/, opts.home ?? os.homedir()))
    : opts.project
      ? path.join(opts.cwd ?? cwd(), '.claude', 'skills')
      : path.join(opts.home ?? os.homedir(), '.claude', 'skills');
  return path.join(base, SKILL_NAME);
}

async function sameContent(a: string, b: string): Promise<boolean> {
  try {
    const [x, y] = await Promise.all([readFile(path.join(a, 'SKILL.md'), 'utf8'), readFile(path.join(b, 'SKILL.md'), 'utf8')]);
    return x === y;
  } catch {
    return false;
  }
}

/**
 * `qshield skill install`: copies the bundled agent skill, so the skill and
 * the CLI always come in matching versions, also on a machine without a
 * clone. An existing `quantumshield` skill folder is replaced.
 */
export async function skillCommand(args: ParsedArgs): Promise<number> {
  const parsed = parseFlagsStrict(args.rest, SKILL_FLAGS);
  if (getBool(parsed.flags, 'help')) return helpCommand('skill');
  const json = getBool(parsed.flags, 'json');
  const [sub, ...extra] = parsed.positional;

  const fail = (code: number, errorCode: 'USAGE' | 'INTERNAL', message: string, hint?: string): number => {
    if (json) return writeJsonError(code, errorCode, message, { hint });
    stderr.write(`error: ${message}\n${hint ? `${hint}\n` : ''}`);
    return code;
  };
  const usageHint = `usage: qshield skill install [--project | --dir <skills-dir>] [--json]. Flags: ${describeFlags(SKILL_FLAGS)}`;
  if (parsed.errors.length > 0) return fail(EXIT.USAGE, 'USAGE', parsed.errors[0], usageHint);
  if (sub !== 'install') return fail(EXIT.USAGE, 'USAGE', sub ? `unknown skill subcommand: ${sub}` : 'missing subcommand: install', usageHint);
  if (extra.length > 0) return fail(EXIT.USAGE, 'USAGE', `unexpected argument: ${extra[0]}`, usageHint);
  const dir = getString(parsed.flags, 'dir');
  const project = getBool(parsed.flags, 'project');
  if (dir && project) return fail(EXIT.USAGE, 'USAGE', '--project and --dir cannot be combined', usageHint);

  const source = findBundledSkill();
  if (!source) {
    return fail(EXIT.INTERNAL, 'INTERNAL', 'the bundled skill was not found next to this qshield', 'Reinstall: npm install -g @opensf/qshield');
  }
  const target = skillTarget({ project, dir });

  let status: 'installed' | 'updated' | 'unchanged';
  if (existsSync(target)) {
    if (await sameContent(source, target)) {
      status = 'unchanged';
    } else {
      await rm(target, { recursive: true, force: true });
      status = 'updated';
    }
  } else {
    status = 'installed';
  }
  if (status !== 'unchanged') {
    await mkdir(path.dirname(target), { recursive: true });
    await cp(source, target, { recursive: true });
  }

  if (json) {
    writeJson({ schema: 'qshield.skill-install/v1', ok: true, exitCode: EXIT.OK, skill: SKILL_NAME, version: QSHIELD_VERSION, path: target, status });
  } else {
    const verb = status === 'unchanged' ? 'is already up to date at' : status === 'updated' ? 'updated at' : 'installed at';
    stdout.write(`${SKILL_NAME} skill (qshield ${QSHIELD_VERSION}) ${verb} ${target}\n`);
    if (status !== 'unchanged') stdout.write('Start a new agent session to load it.\n');
  }
  return EXIT.OK;
}
