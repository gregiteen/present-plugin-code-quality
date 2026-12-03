import assert from 'node:assert/strict';
import test from 'node:test';
import { currentFailure, verifiesRepair } from '../core/fleet-repair.mjs';

const revision = 'a'.repeat(40);
const fixed = 'b'.repeat(40);
const timestamp = '2026-12-02T03:00:00.000Z';
const now = Date.parse(timestamp) + 60_000;
const failed = { status: 'failed', tier: 'full', gitHead: revision, currentHead: revision, changedSinceRun: [], cleanSource: true,
  configDigest: 'c'.repeat(64),
  finishedAt: timestamp, gates: [{ id: 'npm-test', ok: false }, { id: 'platform-test', skipped: true }] };
const record = { openedAt: timestamp, gateConfiguration: failed.configDigest, failure: { revision, gates: ['npm-test'] } };

test('repair requires recent and source-bound software failures', () => {
  assert.deepEqual(currentFailure(failed, now), { revision, at: timestamp, tier: 'full', gates: ['npm-test'] });
  assert.equal(currentFailure({ ...failed, currentHead: fixed }, now), null);
  assert.equal(currentFailure({ ...failed, changedSinceRun: ['app.mjs'] }, now), null);
  assert.equal(currentFailure({ ...failed, cleanSource: false }, now), null);
  assert.equal(currentFailure({ ...failed, status: 'infrastructure' }, now), null);
  assert.equal(currentFailure(failed, now + 31 * 60_000), null);
});

test('repair closure requires a fresh report on a new revision and the original passed gate', () => {
  const passed = { ...failed, gitHead: fixed, currentHead: fixed, status: 'partial',
    startedAt: new Date(now).toISOString(), gates: [{ id: 'npm-test', ok: true }] };
  assert.equal(verifiesRepair(record, passed), true);
  assert.equal(verifiesRepair(record, { ...passed, gitHead: revision, currentHead: revision }), false);
  assert.equal(verifiesRepair(record, { ...passed, startedAt: timestamp }), false);
  assert.equal(verifiesRepair(record, { ...passed, configDigest: 'd'.repeat(64) }), false);
  assert.equal(verifiesRepair(record, { ...passed, gates: [{ id: 'npm-test', skipped: true }] }), false);
});
