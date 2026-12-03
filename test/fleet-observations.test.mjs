import assert from 'node:assert/strict';
import test from 'node:test';
import { collectMesh, currentFleet, reconcileFleet, validateSample } from '../core/fleet-observations.mjs';

const time = Date.parse('2026-12-02T03:00:00.000Z');
const empty = { nodes: [], expected: [], pending: [] };
const report = {
  schema: 'code-quality.node-sample/v1',
  quality: {
    schema: 'code-quality.fleet-status/v1', plugin: 'code-quality', scope: 'node-local', status: 'healthy',
    observedAt: new Date(time).toISOString(), counts: { registered: 1, active: 1, affected: 0, missingPaths: 0 },
    anomalies: { 'gates-uncovered': 0, 'report-missing': 0, 'report-unverified': 0, 'report-stale': 0, 'report-partial': 0, 'gate-failure': 0 },
    findings: [{ privatePath: '/private/accounting' }],
  },
  plugins: [{ id: 'code-quality', version: '0.4.2', presence: 'installed', statusDeclared: true, secret: 'private-value' }],
};

test('the cross-node sample discards private fields and refuses inconsistent count data', () => {
  const view = validateSample(report, time);
  assert.equal(view.plugins[0].runtime, 'healthy');
  assert.doesNotMatch(JSON.stringify(view), /private|findings|secret/);
  const invalid = structuredClone(report);
  invalid.quality.anomalies['gate-failure'] = 2;
  assert.throws(() => validateSample(invalid, time), /Inconsistent/);
  assert.throws(() => validateSample(report, time + 301_000), /expired/);
});

test('a required heartbeat opens once after five minutes and closes on a verified return', () => {
  const sample = validateSample(report, time);
  const first = reconcileFleet(empty, [{ node: 'worker', transport: 'observed', sample }], { now: time, expect: ['worker'] });
  const outage = [{ node: 'worker', transport: 'offline' }];
  const waiting = reconcileFleet(first, outage, { now: time + 299_000 });
  assert.equal(waiting.nodes[0].heartbeat, 'waiting');
  const missing = reconcileFleet(waiting, outage, { now: time + 300_000 });
  const repeated = reconcileFleet(missing, outage, { now: time + 301_000 });
  assert.equal(repeated.nodes[0].heartbeat, 'missing');
  assert.equal(repeated.nodes[0].lastSeenAt, first.nodes[0].lastSeenAt);
  assert.equal(repeated.pending.filter(row => row.transition === 'missing').length, 1);
  const duplicate = reconcileFleet(repeated, [{ node: 'worker', transport: 'observed', sample }], { now: time + 302_000 });
  assert.equal(duplicate.nodes[0].transport, 'stale-sample');
  assert.equal(duplicate.nodes[0].heartbeat, 'missing');
  const newSample = { ...sample, reportedAt: new Date(time + 302_000).toISOString() };
  const verified = reconcileFleet(duplicate, [{ node: 'worker', transport: 'observed', sample: newSample }], { now: time + 302_000 });
  assert.equal(verified.pending.filter(row => row.transition === 'recovered').length, 1);
  assert.equal(verified.nodes[0].heartbeat, 'current');
  assert.equal(currentFleet({ current: { read: () => first } }, time + 301_000).nodes[0].heartbeat, 'collector-stale');
});

test('Mesh identity mismatches and unsupported peers never look current', async () => {
  const nodes = [
    { hostname: 'self', online: true, self: true },
    { hostname: 'other', online: true, access_state: 'configured' },
    { hostname: 'older', online: true, access_state: 'configured' },
    { hostname: 'sleeping', online: false, access_state: 'configured' },
  ];
  const actual = structuredClone(report);
  actual.quality.observedAt = new Date().toISOString();
  const calls = [];
  const recorded = await collectMesh({ sample: async () => actual, run: async args => {
    calls.push(args);
    if (args[1] === 'nodes') return { exitCode: 0, data: { nodes } };
    if (args[2] === 'older') return { exitCode: 2, data: { hostname: 'older', exitCode: 2, stderr: "Unknown subcommand 'status'" } };
    return { exitCode: 0, data: { hostname: 'different-node', exitCode: 0, success: true, stdout: JSON.stringify(actual) } };
  } });
  assert.deepEqual(recorded.map(row => [row.node, row.transport]), [
    ['older', 'unsupported'], ['other', 'unreachable'], ['self', 'observed'], ['sleeping', 'offline'],
  ]);
  assert.equal(calls.length, 3);
});
