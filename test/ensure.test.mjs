import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { detect } from '../core/detect.mjs';
import { ensureGates } from '../core/ensure.mjs';
import { provisionProject } from '../core/provision.mjs';
import { gateStatus } from '../core/coverage.mjs';
import { registeredProjects } from '../core/fleet.mjs';

const require = createRequire(import.meta.url);
const HOST = process.env.TR_PACKAGE_ROOT || path.resolve(path.dirname(require.resolve('total-recall-brain')), '..', '..');
process.env.TR_PACKAGE_ROOT = HOST;
const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'cli.mjs');
const CORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'core');

function fixture(t, { scripts, brain = true, git = true } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cq-ensure-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const repo = path.join(root, 'repo');
  fs.mkdirSync(repo, { recursive: true });
  if (scripts) fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ name: 'fixture', scripts }));
  if (brain) {
    const brainDir = path.join(repo, '.agent', 'skills', 'total-recall');
    fs.mkdirSync(path.join(brainDir, 'memory-vault'), { recursive: true });
    fs.writeFileSync(path.join(brainDir, 'SKILL.md'), '# Fixture project brain\n');
  }
  if (git) {
    spawnSync('git', ['init', '-q'], { cwd: repo });
    spawnSync('git', ['-c', 'user.email=a@b.c', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'x'], { cwd: repo });
  }
  return { root, repo, skillDir: path.join(repo, '.agent', 'skills', 'code-quality') };
}

const configOf = (skillDir) => JSON.parse(fs.readFileSync(path.join(skillDir, 'config.json'), 'utf8'));
const recordOf = (repo) => path.join(repo, '.agent', 'skills', 'total-recall', 'memory-vault', 'system', 'skills', 'code-quality.md');

test('ensure detects and records gates where there are none', async (t) => {
  const { repo, skillDir } = fixture(t, { scripts: { test: 'node --test', validate: 'ssss conformance --engine' } });
  const result = await ensureGates(repo);
  assert.equal(result.action, 'created');
  assert.equal(result.state, 'configured');
  assert.deepEqual(result.gates, ['ssss-validate', 'test']);
  assert.deepEqual(configOf(skillDir).checks.map((c) => c.id), ['ssss-validate', 'test']);
  assert.ok(fs.existsSync(recordOf(repo)), 'the canonical record is written');
  assert.equal(fs.existsSync(path.join(skillDir, 'reports')), false, 'ensure never runs a gate');
  const again = await ensureGates(repo);
  assert.equal(again.action, 'none');
  assert.equal(again.state, 'configured');
});

test('a configured repository ignores its reports and locks, and keeps its own ignore rules', async (t) => {
  const { repo, skillDir } = fixture(t, { scripts: { test: 'node --test' } });
  await ensureGates(repo);
  const read = () => fs.readFileSync(path.join(skillDir, '.gitignore'), 'utf8').split('\n').filter(Boolean);
  assert.deepEqual(read(), ['reports/', '.check.lock']);
  fs.writeFileSync(path.join(skillDir, '.gitignore'), 'mine\nreports/\n');
  await ensureGates(repo);
  assert.deepEqual(read(), ['mine', 'reports/', '.check.lock']);
  const dry = fixture(t, { scripts: { test: 'node --test' } });
  await ensureGates(dry.repo, { dryRun: true });
  assert.equal(fs.existsSync(path.join(dry.skillDir, '.gitignore')), false);
});

test('ensure never overwrites an existing gate list', async (t) => {
  const { repo, skillDir } = fixture(t, { scripts: { test: 'node --test', validate: 'ssss validate' } });
  await ensureGates(repo);
  // A hand edit is drift. ensure reports it and changes neither layer.
  const config = configOf(skillDir);
  config.checks = [{ id: 'only-mine', tier: 'fast', cmd: ['true'] }];
  fs.writeFileSync(path.join(skillDir, 'config.json'), JSON.stringify(config, null, 2));
  const record = fs.readFileSync(recordOf(repo), 'utf8');
  const result = await ensureGates(repo);
  assert.equal(result.state, 'drifted');
  assert.equal(result.action, 'none');
  assert.match(result.error, /config rebuild/);
  assert.deepEqual(configOf(skillDir).checks.map((c) => c.id), ['only-mine']);
  assert.equal(fs.readFileSync(recordOf(repo), 'utf8'), record);
});

test('provision receipts fail closed on drift without overwriting either gate layer', async (t) => {
  const { repo, skillDir } = fixture(t, { scripts: { test: 'node --test' } });
  const preview = await provisionProject({ projectRoot: repo, dryRun: true });
  assert.equal(preview.ok, true);
  assert.equal(preview.action, 'would-create');
  assert.match(preview.summary, /would set up gates/);
  assert.equal(fs.existsSync(recordOf(repo)), false);
  const created = await provisionProject({ projectRoot: repo });
  assert.equal(created.ok, true);
  assert.equal(created.state, 'configured');
  const config = configOf(skillDir);
  config.checks = [{ id: 'owner-custom', tier: 'fast', cmd: ['true'], parser: 'generic' }];
  const changed = JSON.stringify(config);
  fs.writeFileSync(path.join(skillDir, 'config.json'), changed);
  const record = fs.readFileSync(recordOf(repo), 'utf8');
  for (const dryRun of [false, true]) {
    const receipt = await provisionProject({ projectRoot: repo, dryRun });
    assert.equal(receipt.ok, false);
    assert.equal(receipt.state, 'drifted');
    assert.match(receipt.summary, /config rebuild/);
    assert.equal(fs.readFileSync(path.join(skillDir, 'config.json'), 'utf8'), changed);
    assert.equal(fs.readFileSync(recordOf(repo), 'utf8'), record);
  }
});

test('provision refuses empty or missing gate evidence', async (t) => {
  const { repo, skillDir } = fixture(t);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'config.json'), '{"version":3,"toolchain":"x","checks":[]}');
  assert.equal((await provisionProject({ projectRoot: repo })).ok, false);
  const bare = fixture(t, { brain: false });
  assert.equal((await provisionProject({ projectRoot: bare.repo })).ok, false);
});

test('ensure imports an unrecorded list unchanged and rebuilds a missing projection', async (t) => {
  const { repo, skillDir } = fixture(t, { scripts: { test: 'node --test' } });
  fs.mkdirSync(skillDir, { recursive: true });
  const custom = { version: 3, toolchain: 'javascript', checks: [{ id: 'custom', tier: 'fast', cmd: ['true'], parser: 'generic' }] };
  fs.writeFileSync(path.join(skillDir, 'config.json'), JSON.stringify(custom));
  const imported = await ensureGates(repo);
  assert.equal(imported.action, 'imported');
  assert.deepEqual(imported.gates, ['custom'], 'the imported list is the one that was there, not a new detection');
  assert.ok(fs.existsSync(recordOf(repo)));
  fs.rmSync(path.join(skillDir, 'config.json'));
  const rebuilt = await ensureGates(repo);
  assert.equal(rebuilt.action, 'rebuilt');
  assert.deepEqual(configOf(skillDir).checks.map((c) => c.id), ['custom']);
});

test('a dry run writes nothing, and a repository without a brain is reported', async (t) => {
  const { repo, skillDir } = fixture(t, { scripts: { test: 'node --test' } });
  const dry = await ensureGates(repo, { dryRun: true });
  assert.equal(dry.action, 'would-create');
  assert.equal(fs.existsSync(path.join(skillDir, 'config.json')), false);
  assert.equal(fs.existsSync(recordOf(repo)), false);
  const bare = fixture(t, { brain: false });
  const result = await ensureGates(bare.repo);
  assert.equal(result.state, 'no-brain');
  assert.match(result.error, /brain ensure/);
  assert.equal(fs.existsSync(bare.skillDir), false, 'nothing is created without a brain');
});

test('a list that breaks the contract is reported and left alone', async (t) => {
  const { repo, skillDir } = fixture(t);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'config.json'), '{"version":3,"toolchain":"x","checks":[]}');
  const result = await ensureGates(repo);
  assert.equal(result.state, 'invalid');
  assert.equal(configOf(skillDir).checks.length, 0);
});

test('every repository gets at least one gate, and the floor gate works', async (t) => {
  const { repo, skillDir } = fixture(t);
  fs.writeFileSync(path.join(repo, 'README.md'), '# Docs only\n');
  const result = await ensureGates(repo);
  assert.deepEqual(result.gates, ['conflict-markers']);
  spawnSync('git', ['add', '.'], { cwd: repo });
  const run = () => spawnSync(process.execPath, [path.join(CORE, 'check.mjs')], {
    cwd: repo, encoding: 'utf8', env: { ...process.env, HOME: repo, TR_CODE_QUALITY_STATE: '', TR_CODE_QUALITY_NODE: '' },
  });
  assert.equal(run().status, 0);
  fs.writeFileSync(path.join(repo, 'README.md'), 'a\n<<<<<<< HEAD\nb\n');
  assert.equal(run().status, 1, 'a conflict marker fails the floor gate');
  assert.equal(JSON.parse(fs.readFileSync(path.join(skillDir, 'reports', 'latest.json'), 'utf8')).findings[0].code, 'CONFLICT-MARKER');
});

test('detection finds ssss scripts by command, other linters, Go, Rust and pytest', (t) => {
  const make = (files) => {
    const { repo } = fixture(t);
    for (const [file, body] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
      fs.writeFileSync(path.join(repo, file), body);
    }
    return detect({ repoRoot: repo }).checks.map((c) => c.id);
  };
  const pkg = (scripts) => JSON.stringify({ name: 'x', scripts });
  assert.deepEqual(make({ 'package.json': pkg({ check: 'ssss conformance --engine', export: 'ssss export vault' }) }), ['ssss-check']);
  assert.deepEqual(make({ 'package.json': pkg({ 'ssss:validate': 'ssss validate', ssss: 'ssss', help: 'ssss --help' }) }), ['ssss-validate']);
  assert.deepEqual(make({ 'package.json': pkg({ lint: 'oxlint .' }) }), ['lint']);
  // `typescript` as a plain dependency, with no project to check, is not a type gate: bare tsc prints its help and fails.
  const ts = (scripts) => JSON.stringify({ name: 'x', scripts, dependencies: { typescript: '^5.9.3' } });
  assert.deepEqual(make({ 'package.json': ts({ test: 'node --test' }) }), ['test']);
  assert.deepEqual(make({ 'package.json': ts({ typecheck: 'tsc --noEmit' }) }), ['types']);
  assert.deepEqual(make({ 'package.json': ts({}), 'tsconfig.json': '{}' }), ['types']);
  assert.deepEqual(make({ 'go.mod': 'module x\n' }), ['go-vet', 'go-test']);
  assert.deepEqual(make({ 'Cargo.toml': '[package]\n' }), ['cargo-check', 'cargo-test']);
  assert.deepEqual(make({ 'pyproject.toml': '[tool.pytest.ini_options]\n', 'tests/test_x.py': '' }), ['pytest']);
});

test('gate-status reports a missing list and a failed run', async (t) => {
  const { repo, skillDir } = fixture(t, { scripts: { test: 'node --test' } });
  const missing = await gateStatus(repo);
  assert.equal(missing.outstanding, 1);
  assert.match(missing.summary, /ensure/);
  await ensureGates(repo);
  const fresh = await gateStatus(repo);
  assert.equal(fresh.outstanding, 0);
  fs.mkdirSync(path.join(skillDir, 'reports'), { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'reports', 'latest.json'), JSON.stringify({
    schema: 3, startedAt: new Date().toISOString(), repoRoot: repo, gitHead: 'a'.repeat(40), toolchain: 'javascript', tier: 'fast',
    ranChecks: ['test'], skippedChecks: [], checks: [{ id: 'test', ok: false, exitCode: 1 }],
    findings: [{ file: 'a', line: 1, col: 1, code: 'E', message: 'x', severity: 'error', check: 'test' }], totalFindings: 1,
  }));
  const failing = await gateStatus(repo);
  assert.ok(failing.outstanding >= 1);
  assert.match(failing.summary, /failed/);
});

test('gate-status does not ask for gates in a plain folder that is not a repository', async (t) => {
  const { repo } = fixture(t, { git: false });
  const status = await gateStatus(repo);
  assert.equal(status.outstanding, 0);
  assert.match(status.summary, /Not a git repository/);
});

test('the fleet lists enabled registered projects, and only recent commits count as active', async (t) => {
  const { repo, root } = fixture(t);
  const brainDir = path.join(root, 'agent', 'skills', 'total-recall');
  fs.mkdirSync(path.join(brainDir, 'config'), { recursive: true });
  const other = fixture(t, { git: false });
  const off = fixture(t);
  fs.writeFileSync(path.join(brainDir, 'config', 'project-registry.json'), JSON.stringify([
    { name: 'active', path: repo, brainDir: path.join(repo, '.agent/skills/total-recall') },
    { name: 'no-git', path: other.repo, brainDir: path.join(other.repo, '.agent/skills/total-recall') },
    { name: 'off', path: off.repo, brainDir: path.join(off.repo, '.agent/skills/total-recall') },
  ]));
  fs.writeFileSync(path.join(brainDir, 'config', 'brain-toggles.json'), JSON.stringify({ [path.join(off.repo, '.agent/skills/total-recall')]: false }));
  const projects = await registeredProjects({ globalBrainDir: brainDir });
  assert.deepEqual(projects.map((p) => p.name), ['active', 'no-git']);
  assert.equal(projects[0].active, true);
  assert.equal(projects[1].active, false);
});

test('the CLI ensures named repositories and prints one JSON document', (t) => {
  const { repo } = fixture(t, { scripts: { test: 'node --test' } });
  const invoke = (...args) => spawnSync(process.execPath, ['--input-type=module', '-e', `const {run}=await import(${JSON.stringify(pathToFileURL(CLI).href)});await run(['node','total-recall','code-quality',...${JSON.stringify(args)}]);`], {
    cwd: repo, encoding: 'utf8', timeout: 60000, env: { ...process.env, TR_PACKAGE_ROOT: HOST, TR_CODE_QUALITY_STATE: '' },
  });
  const ensured = invoke('ensure', '--repo', repo, '--json');
  assert.equal(ensured.status, 0, ensured.stderr);
  const view = JSON.parse(ensured.stdout);
  assert.deepEqual(view.results[0].gates, ['test']);
  const status = invoke('gate-status', '--json');
  assert.equal(JSON.parse(status.stdout.trim().split('\n').pop()).ok, true);
});
