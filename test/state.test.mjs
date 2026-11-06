import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { stateDir } from '../core/state.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-state-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, 'home');
  const repo = path.join(home, 'projects', 'repo');
  fs.mkdirSync(repo, { recursive: true });
  const stateAt = directory => path.join(directory, '.agent', 'skills', 'code-quality');
  fs.mkdirSync(stateAt(home), { recursive: true });
  fs.writeFileSync(path.join(stateAt(home), 'config.json'), '{"toolchain":"another-project"}');
  return { root, home, repo, stateAt, env: { HOME: home } };
}

for (const marker of ['directory', 'file']) test(`an unconfigured ${marker} repository cannot inherit ancestor state`, t => {
  const { repo, stateAt, env } = fixture(t);
  if (marker === 'directory') fs.mkdirSync(path.join(repo, '.git'));
  else fs.writeFileSync(path.join(repo, '.git'), 'gitdir: /not-used-by-this-test\n');
  const nested = path.join(repo, 'src', 'nested'); fs.mkdirSync(nested, { recursive: true });
  assert.equal(stateDir(nested, env), stateAt(repo));
  assert.equal(fs.existsSync(stateAt(repo)), false, 'resolution itself is read-only');
});

test('nested directories inherit their repository state, while nested repositories stop', t => {
  const { repo, stateAt, env } = fixture(t);
  fs.mkdirSync(path.join(repo, '.git'));
  fs.mkdirSync(stateAt(repo), { recursive: true });
  const nested = path.join(repo, 'packages', 'one'); fs.mkdirSync(nested, { recursive: true });
  assert.equal(stateDir(nested, env), stateAt(repo));
  fs.writeFileSync(path.join(nested, '.git'), 'gitdir: /external/worktree\n');
  assert.equal(stateDir(nested, env), stateAt(nested));
});

test('an unversioned directory does not use home state; explicit selection still works', t => {
  const { home, repo, stateAt, env, root } = fixture(t);
  assert.equal(stateDir(repo, env), stateAt(repo));
  assert.equal(stateDir(home, env), stateAt(home));
  const explicit = path.join(root, 'chosen-state');
  assert.equal(stateDir(repo, { ...env, TR_CODE_QUALITY_STATE: explicit }), explicit);
});

test('native plugin init creates local SSSS configuration without inheriting or executing ancestor gates', t => {
  const { home, repo, stateAt } = fixture(t);
  fs.mkdirSync(path.join(repo, '.git'));
  const brain = path.join(repo, '.agent', 'skills', 'total-recall');
  fs.mkdirSync(brain, { recursive: true }); fs.writeFileSync(path.join(brain, 'SKILL.md'), '# Fixture project brain\n');
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ name: 'fixture', scripts: { test: 'node --test' } }));
  const globalConfig = path.join(stateAt(home), 'config.json');
  const before = fs.readFileSync(globalConfig, 'utf8');
  const require = createRequire(import.meta.url);
  const host = process.env.TR_PACKAGE_ROOT || path.resolve(path.dirname(require.resolve('total-recall-brain')), '..', '..');
  const cli = new URL('../cli.mjs', import.meta.url).href;
  const invoke = args => spawnSync(process.execPath, ['--input-type=module', '-e', `const {run}=await import(${JSON.stringify(cli)});await run(['node','total-recall','code-quality',...${JSON.stringify(args)}]);`], {
    cwd: repo, encoding: 'utf8', timeout: 30000,
    env: { ...process.env, HOME: home, AGENT_DIR: path.join(repo, '.agent'), TR_PACKAGE_ROOT: host, TR_CODE_QUALITY_STATE: '' },
  });
  const missing = invoke(['config', 'get', '--json']);
  assert.equal(missing.status, 0, missing.stderr);
  assert.equal(JSON.parse(missing.stdout.trim()).value, null);
  const initialized = invoke(['init', '--yes', '--json']);
  assert.equal(initialized.status, 0, initialized.stderr || initialized.stdout);
  const config = JSON.parse(fs.readFileSync(path.join(stateAt(repo), 'config.json'), 'utf8'));
  assert.equal(config.toolchain, 'javascript');
  assert.ok(config.checks.some(check => check.id === 'test'));
  assert.equal(fs.readFileSync(globalConfig, 'utf8'), before);
  assert.equal(fs.existsSync(path.join(stateAt(repo), 'reports')), false, 'init never executes the detected checks');
  assert.ok(fs.existsSync(path.join(brain, 'memory-vault', 'system', 'skills', 'code-quality.md')));
});
