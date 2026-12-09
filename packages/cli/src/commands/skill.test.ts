import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findBundledSkill, skillCommand, skillTarget } from './skill.js';

const repoRoot = path.resolve(import.meta.dirname, '../../../..');

describe('findBundledSkill', () => {
  it('uses the repository skill when running from source', () => {
    expect(findBundledSkill()).toBe(path.join(repoRoot, '.agents', 'skills', 'quantumshield'));
  });

  it('uses the packed copy when running from the bundle', () => {
    const self = path.join(repoRoot, 'packages', 'cli', 'dist', 'qshield.mjs');
    const found = findBundledSkill(self);
    // Only present after `npm run build:cli`; never the repo copy.
    if (found) expect(found).toBe(path.join(repoRoot, 'packages', 'cli', 'skills', 'quantumshield'));
    else expect(found).toBeUndefined();
  });
});

describe('skillTarget', () => {
  it('defaults to the user skills folder, or the project with --project', () => {
    expect(skillTarget({ home: '/h', cwd: '/p' })).toBe('/h/.claude/skills/quantumshield');
    expect(skillTarget({ project: true, home: '/h', cwd: '/p' })).toBe('/p/.claude/skills/quantumshield');
    expect(skillTarget({ dir: '.agents/skills', home: '/h', cwd: '/p' })).toBe('/p/.agents/skills/quantumshield');
    expect(skillTarget({ dir: '~/skills', home: '/h', cwd: '/p' })).toBe('/h/skills/quantumshield');
  });
});

describe('skillCommand', () => {
  afterEach(() => vi.restoreAllMocks());

  it('installs, reports unchanged, then updates a modified copy', async () => {
    const out: string[] = [];
    vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
      out.push(String(chunk));
      return true;
    });
    const dir = await mkdtemp(path.join(os.tmpdir(), 'qshield-skill-'));
    const run = async () => {
      out.length = 0;
      const code = await skillCommand({ command: 'skill', flags: {}, positional: [], rest: ['install', '--dir', dir, '--json'] });
      return { code, result: JSON.parse(out.join('')) };
    };

    const first = await run();
    expect(first.code).toBe(0);
    expect(first.result).toMatchObject({ schema: 'qshield.skill-install/v1', status: 'installed', path: path.join(dir, 'quantumshield') });
    const installed = await readFile(path.join(dir, 'quantumshield', 'SKILL.md'), 'utf8');
    expect(installed).toMatch(/^---\nname: quantumshield\n/);

    expect((await run()).result.status).toBe('unchanged');

    await writeFile(path.join(dir, 'quantumshield', 'SKILL.md'), 'old');
    expect((await run()).result.status).toBe('updated');
  });

  it('rejects unknown subcommands and conflicting flags', async () => {
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    expect(await skillCommand({ command: 'skill', flags: {}, positional: [], rest: ['remove', '--json'] })).toBe(2);
    expect(await skillCommand({ command: 'skill', flags: {}, positional: [], rest: ['install', '--project', '--dir', 'x', '--json'] })).toBe(2);
  });
});
