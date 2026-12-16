import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { hostRoot, nativeHostRoot } from '../core/host.mjs';
import { registryFixture } from './registry-fixture.mjs';

const HOST = hostRoot();
const CHECK = fileURLToPath(new URL('../core/check.mjs', import.meta.url));
const ownerSource = pathToFileURL(path.join(HOST, 'src/core/ensure-dependencies.mjs')).href;

// Exercise the actual owner's dependency graph rather than copying one module
// whose transitive imports cannot resolve from a synthetic host directory.
function ownerFixture({ runningPackage } = {}) {
  if (!runningPackage) return `export { ensureDependencies } from ${JSON.stringify(ownerSource)};\n`;
  return `import { ensureDependencies as ensure } from ${JSON.stringify(ownerSource)};\nexport const ensureDependencies = (root, options) => ensure(root, { ...options, packageRoot: ${JSON.stringify(fs.realpathSync(runningPackage))} });\n`;
}

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-dependency-owner-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const repo = path.join(root, 'repo');
  const state = path.join(repo, '.agent/skills/code-quality');
  fs.mkdirSync(state, { recursive: true });
  const env = { ...process.env, HOME: root, TR_PACKAGE_ROOT: HOST, TR_CODE_QUALITY_STATE: state,
    npm_config_cache: path.join(root, 'cache'), npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' };
  const write = (file, data) => {
    fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    fs.writeFileSync(path.join(repo, file), typeof data === 'string' ? data : JSON.stringify(data));
  };
  const npm = (args, cwd = repo) => {
    const result = spawnSync('npm', args, { cwd, env, encoding: 'utf8', timeout: 30000 });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
    return result;
  };
  write('package.json', { name: 'fixture', version: '1.0.0' });
  write('authored.txt', 'preserve this authored file\n');
  write('.agent/skills/code-quality/config.json', { toolchain: 'javascript', repoRoot: repo, checks: [
    { id: 'installed-code', cmd: [process.execPath, '-e', "if(require('readiness-dep') !== 42) process.exit(1)"] },
  ] });
  const run = (overrides = {}) => {
    const result = spawnSync(process.execPath, [CHECK], { cwd: repo, env: { ...env, ...overrides }, encoding: 'utf8', timeout: 60000 });
    assert.equal(result.error, undefined);
    const report = JSON.parse(fs.readFileSync(path.join(state, 'reports/latest.json'), 'utf8'));
    return { ...result, report };
  };
  const packageFixture = () => registryFixture(repo, env);
  return { root, repo, state, env, write, npm, run, packageFixture };
}

test('real missing npm tree is installed by the core owner before installed code runs; a matching tree is reused', t => {
  const f = fixture(t);
  f.packageFixture();
  assert.equal(fs.existsSync(path.join(f.repo, 'node_modules')), false);
  const lock = fs.readFileSync(path.join(f.repo, 'package-lock.json'));
  const first = f.run();
  assert.equal(first.status, 0, first.stderr);
  assert.equal(first.report.dependencies.action, 'installed');
  assert.equal(first.report.dependencies.reason, 'code-quality');
  assert.equal(first.report.dependencies.trigger, 'missing');
  assert.deepEqual(first.report.ranChecks, ['installed-code']);
  assert.equal(JSON.parse(fs.readFileSync(path.join(f.repo, 'node_modules/readiness-dep/package.json'))).version, '1.0.0');
  const second = f.run();
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.report.dependencies.action, 'present');
  assert.deepEqual(fs.readFileSync(path.join(f.repo, 'package-lock.json')), lock);
  assert.equal(fs.readFileSync(path.join(f.repo, 'authored.txt'), 'utf8'), 'preserve this authored file\n');
});

for (const drift of ['version mismatch', 'missing package']) {
  test(`actual ${drift} is repaired despite fresh npm tree metadata`, t => {
    const f = fixture(t);
    f.packageFixture();
    // This is an existing hand-installed tree, with npm's record claiming the locked version.
    f.npm(['ci', '--include=dev']);
    const metadata = path.join(f.repo, 'node_modules/.package-lock.json');
    const future = new Date(Date.now() + 60000);
    fs.utimesSync(metadata, future, future);
    const installed = path.join(f.repo, 'node_modules/readiness-dep');
    if (drift === 'version mismatch') f.write('node_modules/readiness-dep/package.json', { name: 'readiness-dep', version: '0.0.1' });
    else fs.rmSync(installed, { recursive: true });
    const lock = fs.readFileSync(path.join(f.repo, 'package-lock.json'));
    const result = f.run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.report.dependencies.action, 'installed');
    assert.equal(result.report.dependencies.trigger, 'stale');
    assert.deepEqual(result.report.ranChecks, ['installed-code']);
    assert.deepEqual(fs.readFileSync(path.join(f.repo, 'package-lock.json')), lock);
  });
}

test('the running host tree and authored files survive failed readiness; no gate runs', t => {
  const f = fixture(t);
  f.write('package.json', { name: 'total-recall-brain', version: '1.0.0' });
  f.write('src/core/ensure-dependencies.mjs', ownerFixture({ runningPackage: f.repo }));
  f.write('package-lock.json', { lockfileVersion: 3, packages: { '': {}, 'node_modules/protected': { version: '2.0.0' } } });
  f.write('node_modules/protected/package.json', { name: 'protected', version: '1.0.0' });
  f.write('node_modules/keep.txt', 'running host code');
  const lock = fs.readFileSync(path.join(f.repo, 'package-lock.json'));
  const result = f.run({ TR_PACKAGE_ROOT: f.repo });
  assert.equal(result.status, 2, result.stderr);
  assert.equal(result.report.dependencies.trigger, 'running-package');
  assert.equal(result.report.dependencies.action, 'failed');
  assert.equal(result.report.infrastructureFailure, true);
  assert.deepEqual(result.report.ranChecks, []);
  assert.equal(fs.readFileSync(path.join(f.repo, 'node_modules/keep.txt'), 'utf8'), 'running host code');
  assert.deepEqual(fs.readFileSync(path.join(f.repo, 'package-lock.json')), lock);
  assert.equal(fs.readFileSync(path.join(f.repo, 'authored.txt'), 'utf8'), 'preserve this authored file\n');
});

test('an explicit missing host fails clearly and never falls back or runs a gate', t => {
  const f = fixture(t);
  const result = f.run({ TR_PACKAGE_ROOT: path.join(f.root, 'absent') });
  assert.equal(result.status, 2);
  assert.equal(result.report.dependencies.action, 'failed');
  assert.match(result.report.dependencies.error, /dependency owner unavailable/);
  assert.deepEqual(result.report.ranChecks, []);
});

test('explicitly disabled readiness needs no host', t => {
  const f = fixture(t);
  f.write('.agent/skills/code-quality/config.json', { repoRoot: f.repo, installDependencies: false,
    checks: [{ id: 'disabled', cmd: [process.execPath, '-e', 'process.exit(0)'] }] });
  const result = f.run({ TR_PACKAGE_ROOT: path.join(f.root, 'absent') });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.report.dependencies.action, 'disabled');
});

test('a native CLI host is carried into the checker child after its argv changes', t => {
  const f = fixture(t);
  f.packageFixture();
  const host = path.join(f.root, 'host');
  fs.mkdirSync(path.join(host, 'bin'), { recursive: true });
  fs.mkdirSync(path.join(host, 'src/core'), { recursive: true });
  fs.writeFileSync(path.join(host, 'package.json'), '{"name":"total-recall-brain"}');
  fs.writeFileSync(path.join(host, 'src/core/ensure-dependencies.mjs'), ownerFixture());
  const runner = new URL('../commands/run-core.mjs', import.meta.url).href;
  const entry = path.join(host, 'bin/total-recall.mjs');
  fs.writeFileSync(entry, `import { runCore } from ${JSON.stringify(runner)}; process.exitCode = runCore('check.mjs', []).exitCode;`);
  const result = spawnSync(process.execPath, [entry], { cwd: f.repo, env: { ...f.env, TR_PACKAGE_ROOT: '' }, encoding: 'utf8', timeout: 60000 });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(nativeHostRoot(entry), fs.realpathSync(host));
  const report = JSON.parse(fs.readFileSync(path.join(f.state, 'reports/latest.json')));
  assert.equal(report.dependencies.action, 'installed');
});
