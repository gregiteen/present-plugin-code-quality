import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCloudroom, fixtureCommand } from '../commands/cloudroom-check.mjs';

const ids = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002'];
function harness(change = (r) => r) {
  let i = 0;
  let issued = 0;
  let active = 0;
  let peak = 0;
  const client = { async runEnvironmentTerminal(purpose, options) {
    const n = issued++;
    assert.equal(purpose, 'cqcheck');
    assert.equal(options.command, fixtureCommand(ids[n], n));
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    return change({ id: ids[n], workspace: 'cq-cloudroom-' + n, exitCode: n,
      startedAt: 100 + n, finishedAt: 500 + n, signal: null, error: null,
      testObserved: true, cleaned: true, outputSha256: 'a'.repeat(64) }, n);
  } };
  return { options: { client, makeId: () => ids[i++] }, peak: () => peak };
}
test('runs both independent controls concurrently and never claims repository gates', async () => {
  const h = harness();
  const r = await checkCloudroom(h.options);
  assert.equal(h.peak(), 2);
  assert.equal(r.ok, true);
  assert.equal(r.overlapMs, 399);
  assert.equal(r.repositoryGatesReady, false);
  assert.deepEqual(r.results.map(x => x.exitCode), [0, 1]);
});
for (const [name, mutate] of [
  ['serialized receipts', (r,n) => n ? {...r, startedAt: 500, finishedAt: 900} : r],
  ['shared workspace', r => ({...r, workspace:'cq-cloudroom-0'})],
  ['wrong fixture', r => ({...r, id:ids[0]})],
  ['wrong failure code', r => ({...r, exitCode:0})],
  ['missing cleanup', r => ({...r, cleaned:false})],
  ['missing evidence', r => ({...r, testObserved:false})],
  ['invalid digest', r => ({...r, outputSha256:'bad'})],
  ['terminal closure failure', (r,n) => { if(n) throw Error('closure failed'); return r; }],
]) {
  test('refuses ' + name, async () => {
    const h = harness(mutate);
    const result = await checkCloudroom(h.options);
    assert.equal(result.ok,false);
    assert.equal(result.repositoryGatesReady,false);
  });
}
test('refuses invalid or duplicate fixture IDs', async () => {
  assert.throws(() => fixtureCommand('not-a-uuid',0));
  assert.throws(() => fixtureCommand(ids[0],2));
  await assert.rejects(() => checkCloudroom({client:{},makeId:()=>ids[0]}), /Duplicate/);
});
