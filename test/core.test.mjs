import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { detect } from '../core/detect.mjs';

const CORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'core');
let root;
let home;
let repo;
let skillDir;
const fixtureEnv = () => ({ ...process.env, HOME: home, TR_CODE_QUALITY_STATE: '', TR_CODE_QUALITY_NODE: '' });

function makeRepo({ git = true } = {}) {
  repo = path.join(root, 'repo');
  skillDir = path.join(repo, '.agent', 'skills', 'code-quality');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(repo, 'app.mjs'), 'export const ok = 1;\n');
  if (git) {
    spawnSync('git', ['init', '-q'], { cwd: repo });
    spawnSync('git', ['add', '.'], { cwd: repo });
  }
}

function writeConfig(config) {
  fs.writeFileSync(path.join(skillDir, 'config.json'), JSON.stringify({ version: 3, toolchain: 'javascript', sourceExtensions: ['.mjs'], ...config }));
}

function runCheck(...args) {
  return runCheckWithEnv({}, ...args);
}

function runCheckWithEnv(env, ...args) {
  const result = spawnSync(process.execPath, [path.join(CORE, 'check.mjs'), ...args], {
    cwd: repo, encoding: 'utf8', env: { ...fixtureEnv(), ...env },
  });
  const reportFile = path.join(skillDir, 'reports', 'latest.json');
  return { ...result, report: fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, 'utf8')) : null };
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-core-'));
  home = path.join(root, 'home');
  fs.mkdirSync(home);
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

test('passing command and grep gates exit 0 and write a report', () => {
  makeRepo();
  writeConfig({ checks: [
    { id: 'probe', tier: 'fast', cmd: [process.execPath, '-e', 'process.exit(0)'] },
    { id: 'no-nocheck', kind: 'grep-forbid', ignorePaths: ['^\\.agent/'], patterns: [{ pattern: '@ts-nocheck', code: 'NO-NOCHECK', message: 'no' }] },
  ] });
  const run = runCheck();
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(run.report.ranChecks, ['probe', 'no-nocheck']);
  assert.equal(run.report.totalFindings, 0);
});

test('the native run command executes configured gates and rejects lock bypass flags', () => {
  makeRepo();
  writeConfig({ checks: [
    { id: 'syntax', cmd: [process.execPath, '--check', 'app.mjs'] },
    { id: 'suite', tier: 'full', cmd: [process.execPath, '--test', 'app.mjs'] },
    { id: 'legacy-suite', tier: 'remote', cmd: [process.execPath, '--test', 'app.mjs'] },
  ] });
  const entry = pathToFileURL(path.join(CORE, '..', 'cli.mjs')).href;
  const invoke = (...args) => spawnSync(process.execPath, ['--input-type=module', '-e',
    `const { run } = await import(${JSON.stringify(entry)}); await run(['node', 'owner', 'code-quality', ...process.argv.slice(1)])`,
    'run', ...args, '--json'], { cwd: repo, encoding: 'utf8', env: fixtureEnv() });
  const denied = invoke('--no-global-lock');
  assert.equal(denied.status, 2);
  assert.equal(JSON.parse(denied.stdout).ok, false);
  const readReport = () => JSON.parse(fs.readFileSync(path.join(skillDir, 'reports', 'latest.json'), 'utf8'));
  const fast = invoke('--tier', 'fast');
  assert.equal(fast.status, 0, fast.stderr);
  assert.deepEqual(JSON.parse(fast.stdout), { ok: true, exitCode: 0, tier: 'fast' });
  assert.deepEqual(readReport().ranChecks, ['syntax']);
  assert.deepEqual(readReport().skippedChecks, [{ id: 'suite', tier: 'full' }, { id: 'legacy-suite', tier: 'full' }]);

  for (const spelling of ['full', 'remote']) {
    const full = invoke('--tier', spelling);
    assert.equal(full.status, 0, full.stderr);
    assert.deepEqual(JSON.parse(full.stdout), { ok: true, exitCode: 0, tier: 'full' });
    const report = readReport();
    assert.equal(report.tier, 'full');
    assert.equal(report.host, os.hostname());
    assert.deepEqual(report.ranChecks, ['syntax', 'suite', 'legacy-suite']);
    assert.deepEqual(report.skippedChecks, []);
  }
});

test('the sanctioned host applies to full and targeted full gates before any command starts', () => {
  makeRepo();
  const checks = [
    { id: 'probe', cmd: [process.execPath, '--check', 'app.mjs'] },
    { id: 'legacy-suite', tier: 'remote', cmd: [process.execPath, '-e', `require('node:fs').writeFileSync('suite-ran', '')`] },
  ];
  writeConfig({ remoteNode: 'another-host.invalid', checks });

  const fast = runCheck('--tier', 'fast');
  assert.equal(fast.status, 0, fast.stderr);
  for (const args of [['--tier', 'full'], ['--tier', 'remote'], ['--only', 'legacy-suite']]) {
    const denied = runCheck(...args);
    assert.equal(denied.status, 2, denied.stderr);
    assert.match(denied.stderr, /Full gates require the configured test host another-host\.invalid/);
    assert.equal(denied.report.runId, fast.report.runId);
    assert.equal(fs.existsSync(path.join(repo, 'suite-ran')), false);
  }

  writeConfig({ remoteNode: os.hostname(), checks });
  const full = runCheck('--tier', 'full');
  assert.equal(full.status, 0, full.stderr);
  assert.equal(fs.existsSync(path.join(repo, 'suite-ran')), true);
  assert.deepEqual(full.report.ranChecks, ['probe', 'legacy-suite']);
});

test('restores locked dependencies a disk cleanup removed, before any gate runs', () => {
  makeRepo();
  fs.mkdirSync(path.join(repo, 'dep'));
  fs.writeFileSync(path.join(repo, 'dep', 'package.json'), JSON.stringify({ name: 'dep', version: '1.0.0' }));
  fs.writeFileSync(path.join(repo, 'dep', 'index.js'), 'module.exports = 42;\n');
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ name: 'fixture', version: '1.0.0', dependencies: { dep: 'file:./dep' } }));
  const lock = spawnSync('npm', ['install', '--package-lock-only', '--no-audit', '--no-fund'], { cwd: repo, encoding: 'utf8', env: { ...process.env, HOME: home } });
  assert.equal(lock.status, 0, lock.stderr);
  writeConfig({ checks: [{ id: 'needs-dep', tier: 'fast', cmd: [process.execPath, '-e', "require('dep') === 42 || process.exit(1)"] }] });

  const first = runCheck();
  assert.equal(first.status, 0, first.stderr);
  assert.equal(first.report.dependencies.action, 'installed');
  assert.equal(first.report.dependencies.manager, 'npm');
  assert.deepEqual(first.report.ranChecks, ['needs-dep']);

  const second = runCheck();
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.report.dependencies.action, 'present');

  fs.rmSync(path.join(repo, 'node_modules'), { recursive: true, force: true });
  fs.writeFileSync(path.join(repo, 'package-lock.json'), '{ not json');
  const broken = runCheck();
  assert.equal(broken.status, 2, broken.stderr);
  assert.equal(broken.report.dependencies.action, 'failed');
  assert.equal(broken.report.infrastructureFailure, true);
  assert.deepEqual(broken.report.ranChecks, []);
});

test('a repository without a lockfile runs its gates and installs nothing', () => {
  makeRepo();
  writeConfig({ checks: [{ id: 'probe', tier: 'fast', cmd: [process.execPath, '-e', 'process.exit(0)'] }] });
  const run = runCheck();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.report.dependencies.action, 'none');
});

test('grep findings exit 1; a gate that scans nothing never reports clean', () => {
  makeRepo();
  fs.writeFileSync(path.join(repo, 'bad.mjs'), '// @ts-nocheck\n');
  spawnSync('git', ['add', '.'], { cwd: repo });
  writeConfig({ checks: [
    { id: 'no-nocheck', kind: 'grep-forbid', ignorePaths: ['^\\.agent/'], patterns: [{ pattern: '@ts-nocheck', code: 'NO-NOCHECK', message: 'no' }] },
    { id: 'empty', kind: 'grep-forbid', extensions: ['.nothing'], patterns: [{ pattern: 'x' }] },
  ] });
  const run = runCheck();
  assert.equal(run.status, 1);
  const codes = run.report.findings.map((f) => f.code).sort();
  assert.deepEqual(codes, ['CQ-EMPTY-SCOPE', 'NO-NOCHECK']);
});

test('a pattern list file catches a leak, and a repository without the list still runs', () => {
  makeRepo();
  fs.writeFileSync(path.join(repo, 'bad.mjs'), 'const host = "Private.Example";\nconst other = "privateXexample";\n');
  spawnSync('git', ['add', '.'], { cwd: repo });
  writeConfig({ checks: [
    { id: 'names', kind: 'grep-forbid', ignorePaths: ['^\\.agent/'], patterns: [{ patternFile: 'private/names.txt', flags: 'i', code: 'NAMES', message: 'no' }] },
  ] });

  const absent = runCheck();
  assert.equal(absent.status, 0, absent.stderr);
  assert.match(absent.stderr, /private\/names\.txt/);
  assert.equal(absent.report.totalFindings, 0);

  fs.mkdirSync(path.join(repo, 'private'));
  fs.writeFileSync(path.join(repo, 'private', 'names.txt'), '# who must not be named\n\nprivate.example\n');
  const caught = runCheck();
  assert.equal(caught.status, 1);
  // Terms are literal, so the dot matches a dot and the second line stays clean.
  assert.deepEqual(caught.report.findings.map((f) => [f.code, f.line]), [['NAMES', 1]]);
});

test('an empty pattern list fails, because a rule that can match nothing proves nothing', () => {
  makeRepo();
  fs.mkdirSync(path.join(repo, 'private'));
  fs.writeFileSync(path.join(repo, 'private', 'names.txt'), '# nothing here\n\n');
  writeConfig({ checks: [
    { id: 'names', kind: 'grep-forbid', ignorePaths: ['^\\.agent/'], patterns: [{ patternFile: 'private/names.txt', code: 'NAMES', message: 'no' }] },
  ] });
  const run = runCheck();
  assert.equal(run.status, 1);
  assert.deepEqual(run.report.findings.map((f) => f.code), ['CQ-EMPTY-LIST']);
});

test('a pattern needs exactly one of pattern and patternFile', () => {
  makeRepo();
  for (const pattern of [{ code: 'NONE' }, { pattern: 'x', patternFile: 'names.txt' }]) {
    writeConfig({ checks: [{ id: 'names', kind: 'grep-forbid', patterns: [pattern] }] });
    const run = runCheck();
    assert.notEqual(run.status, 0);
    assert.match(run.stderr + run.stdout, /exactly one of "pattern" and "patternFile"/);
  }
});

test('scope:changed with an empty diff is clean; a rule that can never match still fails', () => {
  makeRepo();
  spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base'], { cwd: repo });
  writeConfig({ checks: [
    { id: 'going-forward', kind: 'grep-forbid', scope: 'changed', baseline: 'HEAD', ignorePaths: ['^\\.agent/'], patterns: [{ pattern: 'imageUrl', code: 'NO-URL' }] },
  ] });
  const clean = runCheck();
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(clean.report.totalFindings, 0);

  writeConfig({ checks: [
    { id: 'never', kind: 'grep-forbid', scope: 'changed', baseline: 'HEAD', extensions: ['.nothing'], patterns: [{ pattern: 'x' }] },
  ] });
  const misconfigured = runCheck();
  assert.equal(misconfigured.status, 1);
  assert.deepEqual(misconfigured.report.findings.map((f) => f.code), ['CQ-EMPTY-SCOPE']);
});

test('a tool that fails without parseable output is named in the report and exits 2', () => {
  makeRepo();
  writeConfig({ checks: [{ id: 'opaque', cmd: [process.execPath, '-e', 'console.log("boom"); process.exit(3)'] }] });
  const run = runCheck();
  assert.equal(run.status, 2);
  assert.equal(run.report.findings[0].code, 'OPAQUE-FAIL');
  assert.match(run.report.findings[0].snippet, /boom/);
});

test('repo env expands ${REPO_ROOT} and ${env:NAME} for command gates', () => {
  makeRepo();
  writeConfig({
    env: { PROBE_ROOT: '${REPO_ROOT}', PROBE_PATH: '${REPO_ROOT}:${env:CQ_TEST_EXTRA}' },
    checks: [{ id: 'env', cmd: [process.execPath, '-e',
      'const r=require("fs").realpathSync(process.cwd()); process.exit(require("fs").realpathSync(process.env.PROBE_ROOT)===r && process.env.PROBE_PATH.endsWith(":extra") ? 0 : 1)'] }],
  });
  const result = spawnSync(process.execPath, [path.join(CORE, 'check.mjs')], {
    cwd: repo, encoding: 'utf8', env: { ...fixtureEnv(), CQ_TEST_EXTRA: 'extra' },
  });
  assert.equal(result.status, 0, result.stderr);
});

test('without git metadata, grep gates walk the filesystem instead of scanning nothing', () => {
  makeRepo({ git: false });
  fs.writeFileSync(path.join(repo, 'bad.mjs'), '// @ts-nocheck\n');
  fs.mkdirSync(path.join(repo, 'node_modules', 'dep'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'node_modules', 'dep', 'x.mjs'), '// @ts-nocheck\n');
  writeConfig({ checks: [{ id: 'no-nocheck', kind: 'grep-forbid', ignorePaths: ['^\\.agent/'], patterns: [{ pattern: '@ts-nocheck', code: 'NO-NOCHECK' }] }] });
  const run = runCheck();
  assert.equal(run.status, 1);
  assert.deepEqual(run.report.findings.map((f) => f.file), ['bad.mjs']);
});

test('--steal-lock refuses a verified live holder and takes a dead one', async () => {
  makeRepo();
  writeConfig({ checks: [{ id: 'probe', cmd: [process.execPath, '-e', 'process.exit(0)'] }] });
  const lockDir = path.join(home, '.agent', 'skills', 'code-quality');
  fs.mkdirSync(lockDir, { recursive: true });
  // A live process whose command line carries the runner's entry tail.
  const holder = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)', path.join('code-quality', 'core', 'check.mjs')], { stdio: 'ignore' });
  try {
    const lock = { pid: holder.pid, entryTail: path.join('code-quality', 'core', 'check.mjs'), repoRoot: '/elsewhere', startedAt: new Date().toISOString() };
    fs.writeFileSync(path.join(lockDir, '.global-check.lock'), JSON.stringify(lock));
    const refused = runCheck('--steal-lock');
    assert.equal(refused.status, 3);
    assert.match(refused.stderr, /refused/);
    assert.equal(holder.exitCode, null, 'the live holder must not be killed');

    fs.writeFileSync(path.join(lockDir, '.global-check.lock'), JSON.stringify({ ...lock, pid: 999999 }));
    const taken = runCheck();
    assert.equal(taken.status, 0, taken.stderr);
    assert.equal(fs.existsSync(path.join(lockDir, '.global-check.lock')), false, 'lock released after the run');
  } finally {
    holder.kill('SIGKILL');
  }
});

test('detect proposes gates without touching the repository', () => {
  makeRepo();
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ scripts: { test: 'node --test', typecheck: 'tsc' }, devDependencies: { typescript: '5' } }));
  const node = detect({ repoRoot: repo });
  assert.equal(node.version, 3);
  assert.deepEqual(node.checks.map((c) => c.id), ['types', 'test']);

  const py = path.join(root, 'py');
  fs.mkdirSync(py);
  fs.writeFileSync(path.join(py, 'requirements.txt'), 'flask\n');
  fs.writeFileSync(path.join(py, '.flake8'), '[flake8]\n');
  const before = fs.readdirSync(py).sort();
  const python = detect({ repoRoot: py });
  assert.equal(python.toolchain, 'python');
  assert.deepEqual(python.checks.map((c) => c.id), ['flake8']);
  assert.deepEqual(fs.readdirSync(py).sort(), before, 'detect must not create files');
});

test('detect includes SSSS verification scripts but excludes launchers, help and export', () => {
  makeRepo();
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ scripts: {
    ssss: 'ssss',
    'ssss:validate': 'node scripts/verify-ssss.mjs --target .',
    'ssss:conformance': 'ssss conformance --engine',
    'ssss:check:launcher': 'npx ssss',
    'ssss:check:help': 'ssss primitive validate --help',
    'ssss:export': 'ssss export vault',
    test: 'node --test',
  } }));
  const checks = detect({ repoRoot: repo }).checks;
  assert.deepEqual(checks.map(check => check.id), ['ssss-validate', 'ssss-conformance', 'test']);
  assert.deepEqual(checks[0].cmd, ['npm', 'run', 'ssss:validate']);
  assert.equal(checks[0].tier, 'fast');

  fs.writeFileSync(path.join(repo, 'plugin.json'), JSON.stringify({ id: 'demo', name: 'Demo', version: '0.1.0' }));
  assert.ok(detect({ repoRoot: repo }).checks.some(check => check.id === 'plugin-compliance'));
});

test('the code-quality command reads the report and refuses what it cannot do', () => {
  const cli = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'cli.mjs')).href;
  const invoke = (cwd, ...args) => spawnSync(process.execPath, ['--input-type=module', '-e',
    `const { run } = await import(${JSON.stringify(cli)}); await run(['node', 'total-recall', 'code-quality', ...${JSON.stringify(args)}]);`,
  ], { cwd, encoding: 'utf8', env: { ...fixtureEnv(), TR_PACKAGE_ROOT: '' } });

  const outside = invoke(root, 'report');
  assert.equal(outside.status, 2);
  assert.match(outside.stderr, /No code-quality state/);

  makeRepo();
  assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base'], { cwd: repo, env: { ...process.env, HOME: home } }).status, 0);
  writeConfig({ checks: [{ id: 'probe', tier: 'fast', cmd: [process.execPath, '-e', 'process.exit(0)'] }] });
  assert.equal(runCheck().status, 0);
  const report = invoke(repo, 'report', 'count');
  assert.equal(report.status, 0, report.stderr);
  assert.match(report.stdout, /code-quality — javascript — 0 finding/);

  const config = invoke(repo, 'gate', 'list');
  assert.equal(config.status, 2);
  assert.match(config.stderr, /through the total-recall CLI/);
});

test('the report CLI returns one truthful JSON document and reads real cached gate diagnostics', () => {
  makeRepo();
  const cli = pathToFileURL(path.resolve(CORE, '..', 'cli.mjs')).href;
  const invoke = (...args) => spawnSync(process.execPath, ['--input-type=module', '-e',
    `const { run } = await import(${JSON.stringify(cli)}); await run(['node', 'total-recall', 'code-quality', 'report', ...${JSON.stringify(args)}]);`,
  ], { cwd: repo, encoding: 'utf8', env: fixtureEnv() });
  const missing = invoke('--json');
  assert.equal(missing.status, 1);
  assert.equal(JSON.parse(missing.stdout).status, 'missing');

  const app = path.join(repo, 'app.mjs');
  fs.writeFileSync(app, '// @ts-nocheck\n');
  assert.equal(spawnSync('git', ['add', 'app.mjs'], { cwd: repo }).status, 0);
  assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base'], { cwd: repo }).status, 0);
  writeConfig({ checks: [{ id: 'no-nocheck', kind: 'grep-forbid', ignorePaths: ['^\\.agent/'], patterns: [{ pattern: '@ts-nocheck', code: 'NO-NOCHECK', message: 'Remove the directive' }] }] });
  assert.equal(runCheck().status, 1);
  const reportFile = path.join(skillDir, 'reports', 'latest.json');
  const cached = fs.readFileSync(reportFile, 'utf8');
  const failure = invoke('--review-diagnostics', '--json');
  assert.equal(failure.status, 1, failure.stderr);
  const view = JSON.parse(failure.stdout);
  assert.equal(view.status, 'failed');
  assert.equal(view.failedGates[0].id, 'no-nocheck');
  assert.deepEqual([view.diagnostics[0].file, view.diagnostics[0].line, view.diagnostics[0].snippet], ['app.mjs', 1, '// @ts-nocheck']);
  assert.equal(fs.readFileSync(reportFile, 'utf8'), cached);

  fs.writeFileSync(app, 'export const ok = 1;\n');
  assert.equal(runCheck().status, 0);
  const clean = invoke('json');
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(JSON.parse(clean.stdout).status, 'clean');
  const later = new Date(Date.now() + 60_000);
  fs.utimesSync(app, later, later);
  const stale = invoke('--review-diagnostics', '--json');
  assert.equal(stale.status, 1);
  assert.equal(JSON.parse(stale.stdout).status, 'stale');
  fs.writeFileSync(reportFile, '{ malformed');
  const invalid = invoke('--json');
  assert.equal(invalid.status, 1);
  assert.equal(JSON.parse(invalid.stdout).status, 'unreadable');
});

test('the monitor stops a gate that prints nothing for the stall window and fails the run as infrastructure', () => {
  makeRepo();
  writeConfig({ stallSeconds: 1, checks: [
    { id: 'silent', cmd: [process.execPath, '-e', 'setTimeout(() => {}, 20000)'] },
  ] });
  const started = Date.now();
  const run = runCheck();
  assert.equal(run.status, 2, run.stderr);
  assert.ok(Date.now() - started < 15000, 'the stalled gate was not stopped early');
  assert.equal(run.report.checks[0].stalled, true);
  assert.equal(run.report.checks[0].ok, false);
  assert.equal(run.report.infrastructureFailure, true);
  assert.equal(run.report.monitor.stallSeconds, 1);
  assert.match(run.stderr, /STALLED/);
});

function overloadFixture({ external }) {
  const bin = path.join(root, 'bin');
  const pidFile = path.join(root, 'gate.pid');
  fs.mkdirSync(bin);
  // Supply scheduler samples to make the runner assertion independent of host
  // activity. The command under the runner is a real CPU-bound process.
  fs.writeFileSync(path.join(bin, 'ps'), `#!/bin/sh
case "$1" in
  -A|-eL) ;;
  *) PATH="${process.env.PATH}" exec ps "$@" ;;
esac
gate_pid=$(cat "${pidFile}" 2>/dev/null)
if [ "$1" = "-A" ]; then
  printf 'root 1 ?? 0.0 ${external ? 'R' : 'S'} 31T 0:00.00 0:00.00 init 0 1 0:00.00\\n'
  if [ -n "$gate_pid" ]; then
    printf 'runner %s ?? 100.0 R 31T 0:00.00 0:00.90 node 1 %s 0:00.90\\n' "$gate_pid" "$gate_pid"
  fi
else
  printf '1 ${external ? 'R' : 'S'} 0 1 00:00:00 1\\n'
  if [ -n "$gate_pid" ]; then
    printf '%s R 1 %s 00:00:01 %s\\n' "$gate_pid" "$gate_pid" "$gate_pid"
  fi
fi
`, { mode: 0o755 });
  return {
    env: { PATH: `${bin}${path.delimiter}${process.env.PATH}` },
    cmd: [process.execPath, '-e', `
      require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));
      const end = Date.now() + ${external ? 12_000 : 3000};
      while (Date.now() < end) {}
    `],
  };
}

const needsProcessSampling = { skip: !['darwin', 'linux'].includes(process.platform) };

test('a busy gate above the overload limit keeps running when the load is its own', needsProcessSampling, () => {
  makeRepo();
  const { env, cmd } = overloadFixture({ external: false });
  writeConfig({ monitor: { maxLoadPerCore: 0, overloadSeconds: 0, sampleSeconds: 1 }, checks: [
    { id: 'busy-gate', cmd },
  ] });
  const run = runCheckWithEnv(env);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.report.checks[0].overloaded, false);
  assert.equal(run.report.checks[0].peakLoadPerCore, 0);
});

test('the monitor stops a gate while external load stays above the overload limit', needsProcessSampling, () => {
  makeRepo();
  const { env, cmd } = overloadFixture({ external: true });
  writeConfig({ monitor: { maxLoadPerCore: 0, overloadSeconds: 1, sampleSeconds: 1 }, checks: [
    { id: 'busy', cmd },
  ] });
  const run = runCheckWithEnv(env);
  assert.equal(run.status, 2, run.stderr);
  assert.equal(run.report.checks[0].overloaded, true);
  assert.equal(run.report.infrastructureFailure, true);
  assert.match(run.stderr, /OVERLOADED HOST/);
});

test('a gate that keeps printing is not stalled and passes', () => {
  makeRepo();
  writeConfig({ stallSeconds: 1, checks: [
    { id: 'chatty', cmd: [process.execPath, '-e', 'let n = 0; const t = setInterval(() => { console.log(n); if (++n === 12) clearInterval(t); }, 200)'] },
  ] });
  const run = runCheck();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.report.checks[0].stalled, false);
  assert.equal(run.report.checks[0].overloaded, false);
});

test('invalid monitor settings fail at startup', () => {
  makeRepo();
  writeConfig({ stallSeconds: 0, monitor: { maxLoadPerCore: -1 }, checks: [{ id: 'probe', cmd: [process.execPath, '-e', '0'] }] });
  const run = runCheck();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /stallSeconds must be/);
  assert.match(run.stderr, /monitor\.maxLoadPerCore must be/);
});
