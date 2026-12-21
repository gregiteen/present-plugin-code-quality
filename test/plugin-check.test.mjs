import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { checkPlugin, formatPluginCheck } from '../core/plugin-check.mjs';
import { detect } from '../core/detect.mjs';

const require = createRequire(import.meta.url);
process.env.TR_PACKAGE_ROOT ||= path.resolve(path.dirname(require.resolve('total-recall-brain')), '..', '..');
const own = path.resolve(import.meta.dirname, '..');

/** A copy of this plugin's own shape, which is a real valid plugin, for one test to break. */
function copy(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cq-plugin-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const entry of ['plugin.json', 'package.json', 'DESIGN.md', 'cli.mjs', 'commands', 'core', 'skills', 'ui']) {
    fs.cpSync(path.join(own, entry), path.join(root, entry), { recursive: true });
  }
  return root;
}
const edit = (root, change) => {
  const file = path.join(root, 'plugin.json');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  change(manifest);
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2));
};

test('generated commands declare the same effects as the quality operations', () => {
  const { commands, cli } = JSON.parse(fs.readFileSync(path.join(own, 'plugin.json'), 'utf8'));
  const effect = (entries, name) => entries.find(entry => entry.name === name)?.effect;
  for (const [wrapper, operation, expected] of [['check', 'run', 'write'], ['report', 'report', 'read']]) {
    assert.equal(effect(commands, `code-quality-${wrapper}`), expected);
    assert.equal(effect(cli.subcommands, operation), expected);
  }
  assert.equal(effect(cli.subcommands, 'test'), 'write');
  const run = cli.subcommands.find(entry => entry.name === 'run');
  const tests = cli.subcommands.find(entry => entry.name === 'test');
  assert.equal(tests.timeoutMs, run.timeoutMs);
  assert.equal(tests.cli_timeout_ms, run.cli_timeout_ms);
});

test('a valid plugin passes', async (t) => {
  const result = await checkPlugin(copy(t));
  assert.deepEqual(result.errors, []);
  assert.equal(result.ok, true);
});

test('this plugin passes its own check', async () => {
  assert.deepEqual((await checkPlugin(own)).errors, []);
});

test('each real problem fails the check', async (t) => {
  const cases = {
    'an unreadable manifest': (root) => fs.writeFileSync(path.join(root, 'plugin.json'), '{'),
    'an invalid manifest': (root) => edit(root, (m) => { m.id = 'Not Valid'; }),
    'a missing handler': (root) => fs.rmSync(path.join(root, 'cli.mjs')),
    'a missing runtime module': (root) => fs.rmSync(path.join(root, 'core', 'provision.mjs')),
    'a missing UI module': (root) => fs.rmSync(path.join(root, 'ui', 'home.mjs')),
    'a path that leaves the repository': (root) => edit(root, (m) => { m.skills[0].path = '../../outside.md'; }),
    'disagreeing versions': (root) => edit(root, (m) => { m.version = '9.9.9'; }),
    'a block that breaks its contract': (root) => fs.writeFileSync(path.join(root, 'ui', 'chunks', 'report.md'), '---\ntype: nothing\n---\nx\n'),
  };
  for (const [name, breakIt] of Object.entries(cases)) {
    const root = copy(t);
    breakIt(root);
    const result = await checkPlugin(root);
    assert.equal(result.ok, false, name);
    assert.ok(result.errors.length >= 1, name);
    // The runner's generic parser must be able to read every line as a finding.
    for (const line of formatPluginCheck({ ...result, warnings: [] }).split('\n')) {
      assert.match(line, /^(.+?):(\d+):(?:(\d+):)?\s*(?:error|ERROR)[:\s]+(.*)$/, name);
    }
  }
});

test('the Total Recall CLI checks the declared primary skill release', async (t) => {
  const root = copy(t);
  const runtime = fs.mkdtempSync(path.join(root, 'runtime-'));
  const plugins = path.join(runtime, 'plugins');
  fs.mkdirSync(plugins);
  fs.symlinkSync(own, path.join(plugins, 'code-quality'), 'dir');
  const host = path.join(process.env.TR_PACKAGE_ROOT, 'bin', 'total-recall.mjs');
  const env = { ...process.env, AGENT_DIR: path.join(runtime, 'agent'), TR_RUNTIME_PLUGINS_DIR: plugins };
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));
  const skillFile = path.normalize(manifest.skills.find((skill) => skill.id === manifest.id).path);
  const skill = path.join(root, skillFile);
  const stale = '0.4.1';
  const writeSkill = (versionFields) => fs.writeFileSync(skill, [
    '---', 'name: code-quality', 'description: Check repository quality.', ...versionFields,
    '---', '# Code Quality', '',
  ].join('\n'));
  const run = (status, ...args) => {
    const result = spawnSync(process.execPath, [host, 'code-quality', 'plugin-check', ...args], {
      cwd: root, env, encoding: 'utf8', timeout: 30_000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stdout + result.stderr);
    return result.stdout.trim();
  };
  const json = (status) => JSON.parse(run(status, '--json'));
  const passed = { ok: true, errors: [], warnings: [] };

  await t.test('matching top-level version passes in JSON and text', () => {
    writeSkill([`version: ${manifest.version}`]);
    assert.deepEqual(json(0), passed);
    assert.equal(run(0), 'Plugin check passed.');
  });
  await t.test('matching metadata version takes precedence', () => {
    writeSkill([`version: ${stale}`, 'metadata:', `  version: "${manifest.version}"`]);
    assert.deepEqual(json(0), passed);
  });
  await t.test('stale top-level version reports both releases in JSON and text', () => {
    writeSkill([`version: ${stale}`]);
    const result = json(1);
    assert.equal(result.ok, false);
    assert.equal(result.errors.length, 1);
    const [{ file, message }] = result.errors;
    assert.equal(file, skillFile);
    assert.ok(message.includes(`skill version ${stale}`), message);
    assert.ok(message.includes(`plugin.json version ${manifest.version}`), message);
    assert.ok(message.includes(`Update the skill version to ${manifest.version}`), message);
    assert.equal(run(1), `${file}:1: error: ${message}`);
  });
  await t.test('stale metadata version fails even if the top-level version matches', () => {
    writeSkill([`version: ${manifest.version}`, 'metadata:', `  version: "${stale}"`]);
    assert.equal(json(1).errors[0].file, skillFile);
  });
  await t.test('a legacy primary skill with only a schema version passes', () => {
    writeSkill(['schema_version: 1.0.0']);
    assert.deepEqual(json(0), passed);
  });
  await t.test('a missing primary skill keeps the existing file diagnostic', () => {
    fs.unlinkSync(skill);
    const message = `skills[0].path is missing: ${manifest.skills[0].path}`;
    assert.deepEqual(json(1).errors, [{ file: 'plugin.json', message }]);
    assert.equal(run(1), `plugin.json:1: error: ${message}`);
  });
  await t.test('an independently versioned skill keeps its version under a distinct ID', () => {
    writeSkill([`version: ${stale}`]);
    edit(root, (plugin) => { plugin.skills[0].id = 'upstream-skill'; });
    assert.deepEqual(json(0), passed);
    fs.unlinkSync(skill);
    assert.equal(json(1).errors[0].message, `skills[0].path is missing: ${manifest.skills[0].path}`);
  });
});

test('the proposed plugin gate is this check', () => {
  const gate = detect({ repoRoot: own }).checks.find((c) => c.id === 'plugin-compliance');
  assert.deepEqual(gate.cmd, ['total-recall', 'code-quality', 'plugin-check']);
});
