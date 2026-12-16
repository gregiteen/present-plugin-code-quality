import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildReportView } from '../core/report-data.mjs';
import { hostRoot } from '../core/host.mjs';

const CORE = fileURLToPath(new URL('../core/', import.meta.url));
const CLI = new URL('../cli.mjs', import.meta.url).href;

function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cq-binding-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, 'home');
  fs.mkdirSync(home);
  const env = { ...process.env, HOME: home, TR_CODE_QUALITY_STATE: '', TR_PACKAGE_ROOT: '', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: path.join(home, '.gitconfig') };
  // Git is the fixture's system under test, as in core.test.mjs. Do not load
  // the operator's plugin registry or credentials to create disposable history.
  const git = (cwd, ...args) => {
    const result = spawnSync('git', args, { cwd, env, encoding: 'utf8', timeout: 30_000 });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    return result.stdout.trim();
  };
  const commit = cwd => git(cwd, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--allow-empty', '-qm', 'fixture');
  const stateAt = cwd => path.join(cwd, '.agent', 'skills', 'code-quality');
  const createRepo = name => {
    const repo = path.join(root, name);
    fs.mkdirSync(repo, { recursive: true });
    fs.writeFileSync(path.join(repo, 'app.mjs'), 'export const ok = 1;\n');
    git(repo, 'init', '-q');
    git(repo, 'add', 'app.mjs');
    commit(repo);
    return repo;
  };
  const writeReport = (repo, patch = {}) => {
    const dir = path.join(stateAt(repo), 'reports');
    fs.mkdirSync(dir, { recursive: true });
    const report = {
      schema: 3, repoRoot: repo, gitHead: git(repo, 'rev-parse', 'HEAD'),
      startedAt: new Date(Date.now() + 1000).toISOString(), finishedAt: new Date().toISOString(),
      toolchain: 'javascript', tier: 'fast', durationMs: 1,
      ranChecks: ['probe'], skippedChecks: [], checks: [{ id: 'probe', ok: true, exitCode: 0 }], findings: [],
      ...patch,
    };
    const file = path.join(dir, 'latest.json');
    fs.writeFileSync(file, JSON.stringify(report));
    fs.writeFileSync(path.join(dir, 'latest.txt'), '# probe\nPRIVATE-RAW-EVIDENCE');
    return file;
  };
  const invoke = (cwd, args = [], state) => spawnSync(process.execPath, ['--input-type=module', '-e',
    `const { run } = await import(${JSON.stringify(CLI)}); await run(['node', 'total-recall', 'code-quality', 'report', ...${JSON.stringify(args)}]);`,
  ], { cwd, env: { ...env, TR_CODE_QUALITY_STATE: state || '' }, encoding: 'utf8', timeout: 30_000 });
  return { root, env, git, commit, stateAt, createRepo, writeReport, invoke };
}

test('a report accepts its own repository, nested directories and canonical path aliases', t => {
  const f = fixture(t);
  const repo = f.createRepo('repo');
  const file = f.writeReport(repo);
  const nested = path.join(repo, 'src'); fs.mkdirSync(nested);
  const alias = path.join(f.root, 'alias'); fs.symlinkSync(repo, alias, 'dir');
  for (const cwd of [repo, nested, alias]) {
    const result = f.invoke(cwd, ['--json']);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.equal(JSON.parse(result.stdout).repoRoot, repo);
  }
  f.writeReport(repo, { repoRoot: alias });
  assert.equal(buildReportView(file, { cwd: nested }).status, 'clean');
  const direct = spawnSync(process.execPath, [path.join(CORE, 'report-data.mjs')], { cwd: repo, env: f.env, encoding: 'utf8' });
  assert.equal(direct.status, 0, direct.stderr);
  assert.equal(JSON.parse(direct.stdout).reportFile, file, 'default report belongs to the caller');
});

test('reports display the canonical tier and retain historical skipped coverage', t => {
  const f = fixture(t);
  const repo = f.createRepo('repo');
  f.writeReport(repo, { tier: 'remote' });
  const legacy = f.invoke(repo, ['--json']);
  assert.equal(legacy.status, 0, legacy.stderr);
  const completed = JSON.parse(legacy.stdout);
  assert.equal(completed.tier, 'full');
  assert.equal(completed.host, null);

  const skippedChecks = [{ id: 'legacy-suite', tier: 'remote' }];
  const file = f.writeReport(repo, { tier: 'full', host: os.hostname(), skippedChecks });
  const before = fs.readFileSync(file, 'utf8');
  const partial = f.invoke(repo, ['--json']);
  assert.equal(partial.status, 1, partial.stderr);
  const view = JSON.parse(partial.stdout);
  assert.equal(view.status, 'partial');
  assert.equal(view.host, os.hostname());
  assert.deepEqual(view.skippedChecks, [{ id: 'legacy-suite', tier: 'full' }]);
  assert.match(view.reasons.join('\n'), /Not run \(tier full\): legacy-suite\(full\)/);
  const human = f.invoke(repo);
  assert.equal(human.status, 1, human.stderr);
  assert.ok(human.stdout.includes(`at tier=full on ${os.hostname()}`));
  assert.match(human.stdout, /NOT run: legacy-suite\(full\)/);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
});

test('foreign reports are refused in JSON, review, human and raw views even with explicit state', t => {
  const f = fixture(t);
  const owner = f.createRepo('owner');
  const caller = f.createRepo('caller');
  const file = f.writeReport(owner, {
    // Equal revisions do not make different working trees the same repository.
    gitHead: f.git(caller, 'rev-parse', 'HEAD'),
    findings: [{ check: 'probe', message: 'PRIVATE-FOREIGN-FINDING' }],
  });
  const before = fs.readFileSync(file, 'utf8');
  for (const args of [['--json'], ['json'], ['--review-diagnostics', '--json'], ['--review-diagnostics'], [], ['count'], ['raw']]) {
    const result = f.invoke(caller, args, f.stateAt(owner));
    assert.equal(result.status, 1, result.stderr || result.stdout);
    assert.match(result.stdout + result.stderr, /foreign|another repository/);
    assert.doesNotMatch(result.stdout + result.stderr, /PRIVATE-|FRESH/);
    if (args.includes('--json') || args[0] === 'json') assert.equal(JSON.parse(result.stdout).clean, false);
  }
  const direct = spawnSync(process.execPath, [path.join(CORE, 'report.mjs'), '--json'], {
    cwd: caller, env: { ...f.env, TR_CODE_QUALITY_STATE: f.stateAt(owner) }, encoding: 'utf8',
  });
  assert.equal(direct.status, 1);
  assert.equal(JSON.parse(direct.stdout).status, 'foreign');
  assert.equal(fs.readFileSync(file, 'utf8'), before, 'reader must not alter evidence');
  assert.equal(fs.existsSync(f.stateAt(caller)), false, 'reader must not configure the caller');
});

test('raw gate diagnostics retain failure tail and match exact gate IDs', t => {
  const f = fixture(t);
  const repo = f.createRepo('repo');
  f.writeReport(repo, { checks: [{ id: 'probe', ok: false, exitCode: 1 }], findings: [] });
  fs.writeFileSync(path.join(f.stateAt(repo), 'reports', 'latest.txt'), '# probe-other\nWRONG-GATE\n\n# probe\nSTART-DIAGNOSTICS\n' + 'noise\n'.repeat(30000) + 'FINAL-FAILURE-DETAIL\n');
  const result = f.invoke(repo, ['raw', 'probe']);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stdout, /START-DIAGNOSTICS/);
  assert.match(result.stdout, /middle omitted/);
  assert.match(result.stdout, /FINAL-FAILURE-DETAIL/);
  assert.doesNotMatch(result.stdout, /WRONG-GATE/);
  const all = f.invoke(repo, ['raw']);
  assert.match(all.stdout, /FINAL-FAILURE-DETAIL/);
});

test('nested repositories cannot inherit ancestor reports or use them through an override', t => {
  const f = fixture(t);
  const ancestor = f.createRepo('ancestor');
  const file = f.writeReport(ancestor);
  const nested = f.createRepo('ancestor/nested');
  const missing = f.invoke(nested, ['--json']);
  assert.equal(missing.status, 1);
  assert.equal(JSON.parse(missing.stdout).status, 'missing');
  assert.match(missing.stdout, /total-recall code-quality detect --apply/);
  const refused = f.invoke(nested, ['--json'], f.stateAt(ancestor));
  assert.equal(JSON.parse(refused.stdout).status, 'foreign');
  assert.equal(buildReportView(file, { cwd: nested }).status, 'foreign');
  fs.mkdirSync(path.dirname(f.stateAt(nested)), { recursive: true });
  fs.symlinkSync(f.stateAt(ancestor), f.stateAt(nested), 'dir');
  assert.equal(JSON.parse(f.invoke(nested, ['--json']).stdout).status, 'foreign');
});

test('linked worktrees refuse the main worktree report at the same revision', t => {
  const f = fixture(t);
  const repo = f.createRepo('repo');
  const file = f.writeReport(repo);
  const worktree = path.join(f.root, 'linked');
  f.git(repo, 'worktree', 'add', '--detach', worktree, 'HEAD');
  assert.equal(fs.statSync(path.join(worktree, '.git')).isFile(), true);
  assert.equal(buildReportView(file, { cwd: worktree }).status, 'foreign');
  f.writeReport(worktree);
  assert.equal(JSON.parse(f.invoke(worktree, ['json']).stdout).status, 'clean');
});

test('a revision change makes every view stale even when source timestamps do not change', t => {
  const f = fixture(t);
  const repo = f.createRepo('repo');
  const file = f.writeReport(repo);
  f.commit(repo);
  for (const args of [['json'], ['--json'], ['--review-diagnostics', '--json'], ['count'], ['raw']]) {
    const result = f.invoke(repo, args);
    assert.equal(result.status, 1, result.stderr || result.stdout);
    assert.match(result.stdout, /stale/);
    assert.doesNotMatch(result.stdout, /FRESH/);
  }
  const view = buildReportView(file, { cwd: repo });
  assert.notEqual(view.currentHead, view.gitHead);
  assert.deepEqual(view.changedSinceRun, []);
});

test('missing or invalid repository and revision identities never report clean', t => {
  const f = fixture(t);
  const repo = f.createRepo('repo');
  for (const repoRoot of [undefined, null, '', '.', 'relative/repo', path.join(repo, 'src')]) {
    fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
    const file = f.writeReport(repo, { repoRoot });
    const view = buildReportView(file, { cwd: repo });
    assert.equal(view.clean, false);
    assert.ok(['unreadable', 'foreign'].includes(view.status));
    assert.equal(view.gates, undefined);
  }
  for (const gitHead of [undefined, null, '', 'HEAD', 'abcd']) {
    const file = f.writeReport(repo, { gitHead });
    assert.equal(buildReportView(file, { cwd: repo }).status, 'unknown-freshness');
    const human = f.invoke(repo, ['count']);
    assert.equal(human.status, 1);
    assert.doesNotMatch(human.stdout, /FRESH/);
  }
  const file = f.writeReport(repo);
  assert.equal(buildReportView(file, { cwd: repo, inspectGit: false }).status, 'unknown-freshness');
  fs.rmSync(path.join(repo, '.git'), { recursive: true });
  assert.equal(buildReportView(file, { cwd: repo }).status, 'unknown-freshness');
});

test('unconfigured code repositories get detect --apply guidance without writes or checks', t => {
  const f = fixture(t);
  const repo = f.createRepo('repo');
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ scripts: { test: 'exit 99' } }));
  for (const args of [['--json'], ['--review-diagnostics', '--json'], []]) {
    const result = f.invoke(repo, args);
    assert.notEqual(result.status, 0);
    assert.match(result.stdout + result.stderr, /total-recall code-quality detect --apply/);
  }
  assert.equal(fs.existsSync(f.stateAt(repo)), false);
  const check = spawnSync(process.execPath, [path.join(CORE, 'check.mjs')], { cwd: repo, env: f.env, encoding: 'utf8' });
  assert.equal(check.status, 1);
  assert.match(check.stderr, /total-recall code-quality detect --apply/);
  assert.equal(fs.existsSync(f.stateAt(repo)), false, 'missing config must not create state or locks');
  fs.mkdirSync(f.stateAt(repo), { recursive: true });
  const missing = f.invoke(repo, ['count']);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /total-recall code-quality detect --apply/);
  fs.writeFileSync(path.join(f.stateAt(repo), 'config.json'), '{"checks":[]}');
  const configured = f.invoke(repo, ['--json']);
  assert.match(JSON.parse(configured.stdout).reasons[0], /Run code-quality-check/);
  assert.equal(fs.existsSync(path.join(f.stateAt(repo), 'reports')), false);
});

test('the runner records the revision before a check moves HEAD', t => {
  const f = fixture(t);
  const repo = f.createRepo('repo');
  const before = f.git(repo, 'rev-parse', 'HEAD');
  fs.mkdirSync(f.stateAt(repo), { recursive: true });
  fs.writeFileSync(path.join(f.stateAt(repo), 'config.json'), JSON.stringify({
    version: 3, toolchain: 'javascript', globalLock: false,
    checks: [{ id: 'move-head', cmd: ['git', '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--allow-empty', '-qm', 'during check'] }],
  }));
  const result = spawnSync(process.execPath, [path.join(CORE, 'check.mjs')], { cwd: repo, env: { ...f.env, TR_PACKAGE_ROOT: hostRoot() }, encoding: 'utf8', timeout: 30_000 });
  assert.equal(result.status, 0, result.stderr);
  const file = path.join(f.stateAt(repo), 'reports', 'latest.json');
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).gitHead, before);
  assert.notEqual(f.git(repo, 'rev-parse', 'HEAD'), before);
  assert.equal(buildReportView(file, { cwd: repo }).status, 'stale');
  assert.equal(fs.existsSync(path.join(f.stateAt(repo), '.check.lock')), false);
});
