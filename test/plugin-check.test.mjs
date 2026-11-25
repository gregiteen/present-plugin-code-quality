import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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

test('the proposed plugin gate is this check', () => {
  const gate = detect({ repoRoot: own }).checks.find((c) => c.id === 'plugin-compliance');
  assert.deepEqual(gate.cmd, ['total-recall', 'code-quality', 'plugin-check']);
});
