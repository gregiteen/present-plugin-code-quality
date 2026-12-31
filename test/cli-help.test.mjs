import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const entry = new URL('../cli.mjs', import.meta.url).href;
const invoke = `import { run } from ${JSON.stringify(entry)};
await run(['node', 'total-recall', 'code-quality', ...process.argv.slice(1)]);`;

for (const command of ['', 'snapshot', 'cloudroom-check', 'gate-status', 'home-summary', 'config', 'gate', 'detect', 'init']) {
  test(`help for ${command || 'code-quality'} works without a project brain`, (t) => {
    const home = mkdtempSync(join(tmpdir(), 'code-quality-help-'));
    t.after(() => rmSync(home, { recursive: true, force: true }));

    for (const flag of ['--help', '-h']) {
      const result = spawnSync(process.execPath, ['--input-type=module', '-e', invoke, '--', ...[command].filter(Boolean), flag], {
        cwd: home,
        env: { ...process.env, HOME: home, AGENT_DIR: join(home, '.agent'), TR_PACKAGE_ROOT: '' },
        encoding: 'utf8',
      });

      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stderr, '');
      assert.ok(result.stdout.includes(`Usage: total-recall code-quality ${command || '<command>'}`), result.stdout);
      assert.deepEqual(readdirSync(home), []);
    }
  });
}
