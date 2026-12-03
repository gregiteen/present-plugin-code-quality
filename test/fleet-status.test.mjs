import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeFleet } from '../core/fleet-status.mjs';

const revision = 'a'.repeat(40);
const now = new Date('2026-12-02T03:00:00Z');
const clean = { status: 'clean', at: '2026-12-02T02:00:00Z', revision, currentRevision: revision, changedSinceRun: 0, blocking: 0 };
const active = { name: 'private-project-label', exists: true, active: true, state: 'configured', covered: true, report: clean };

test('fleet status distinguishes checked, incomplete and unobserved scopes', () => {
  assert.equal(summarizeFleet([], { now }).status, 'unobserved');
  assert.equal(summarizeFleet([{ ...active, active: false }], { now }).status, 'unobserved');
  assert.equal(summarizeFleet([active], { now }).status, 'healthy');
  const missingPath = { ...active, active: false, exists: false };
  const projection = summarizeFleet([active, missingPath], { now });
  assert.equal(projection.status, 'degraded');
  assert.deepEqual(projection.counts, { registered: 2, active: 1, affected: 0, missingPaths: 1 });
});

test('fleet status preserves failure and stale evidence without leaking private rows by default', () => {
  const currentRevision = 'b'.repeat(40);
  const changed = { ...active, path: '/private/checkout', report: { ...clean, status: 'failed', currentRevision, blocking: 3 } };
  const missing = { ...active, name: 'missing', covered: false, report: { status: 'missing' } };
  const incomplete = { ...active, name: 'incomplete', report: { ...clean, status: 'stale', skipped: 1 } };
  const projections = [changed, missing, incomplete];
  const summary = summarizeFleet(projections, { now });

  assert.equal(summary.schema, 'code-quality.fleet-status/v1');
  assert.equal(summary.scope, 'node-local');
  assert.equal(summary.status, 'degraded');
  assert.equal(summary.counts.affected, 3);
  assert.deepEqual(Object.values(summary.anomalies), [1, 1, 0, 2, 1, 1]);
  assert.doesNotMatch(JSON.stringify(summary), /findings|private-project-label|private\/checkout/);

  const details = summarizeFleet(projections, { now, includeFindings: true });
  assert.deepEqual(details.findings[0], {
    project: changed.name,
    kinds: ['report-stale', 'gate-failure'],
    gateConfiguration: changed.state,
    report: { verdict: 'failed', at: clean.at, revision, currentRevision, blocking: 3, skipped: null },
  });
  assert.doesNotMatch(JSON.stringify(details), /private\/checkout/);
});

test('fleet status keeps invalid evidence from passing and counts a same-revision change', () => {
  const observed = [
    { ...active, report: { status: 'foreign' } },
    { ...active, report: { ...clean, at: '2027-01-01T00:00:00Z' } },
    { ...active, report: { ...clean, changedSinceRun: 1 } },
  ];
  const summary = summarizeFleet(observed, { now });
  assert.equal(summary.counts.affected, 3);
  assert.equal(summary.anomalies['report-unverified'], 2);
  assert.equal(summary.anomalies['report-stale'], 1);
});
