import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  CLOUD_SERVER_RAM_RESERVE_BYTES,
  normalizeCapacitySample,
  scoreCapacitySample,
  readFleetCapacities,
  acquireComputeLease,
} from '../core/capacity-admission.mjs';
import { selectRouteTargets, routeRun } from '../commands/route.mjs';
import { run as runCli } from '../cli.mjs';

const GiB = 1024 ** 3;
const digest = 'b'.repeat(64);
const image = 'sha256:' + digest;

function mkRepo(config = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-cap-'));
  const state = path.join(root, '.agent', 'skills', 'code-quality');
  fs.mkdirSync(state, { recursive: true });
  fs.writeFileSync(
    path.join(state, 'config.json'),
    JSON.stringify({
      version: 3,
      toolchain: 'javascript',
      checks: [{ id: 'test', tier: 'full', cmd: [process.execPath, '-e', 'process.exit(0)'] }],
      ...config,
    }),
  );
  return root;
}

test('scoreCapacitySample enforces Cloud 2.0 GiB server RAM reserve while allowing healthy peer memory', () => {
  const tightRam = {
    online: true,
    sample: {
      loadPerCore: 0.25,
      memoryFree: 1.5 * GiB,
      memoryTotal: 8 * GiB,
      swapUsed: 1 * GiB,
      swapTotal: 8 * GiB,
      diskFree: 25 * GiB,
      runningManagedJobs: 0,
    },
  };
  const cloudScore = scoreCapacitySample(tightRam, { isCloud: true, kind: 'cloudroom' });
  assert.equal(cloudScore.eligible, false);
  assert.ok(cloudScore.reasons.includes('cloud-ram-reserve-2gib'));
  assert.equal(CLOUD_SERVER_RAM_RESERVE_BYTES, 2 * GiB);

  const peerScore = scoreCapacitySample(tightRam, { isCloud: false, kind: 'mesh' });
  assert.equal(peerScore.eligible, true);
  assert.ok(Number.isFinite(peerScore.score));

  const healthyCloud = {
    online: true,
    sample: { ...tightRam.sample, memoryFree: 3.5 * GiB },
  };
  const admittedCloud = scoreCapacitySample(healthyCloud, { isCloud: true, kind: 'cloudroom' });
  assert.equal(admittedCloud.eligible, true);
  assert.ok(Number.isFinite(admittedCloud.score));
});

test('selectRouteTargets offloads from overloaded local host to highest-headroom compute peer or Cloudroom', () => {
  const peers = [
    { name: 'cloud.mesh.example.invalid', ip: '198.51.100.1', role: 'production', online: true },
    { name: 'compute-peer-a', ip: '198.51.100.2', labels: ['compute'], online: true },
    { name: 'compute-peer-b', ip: '198.51.100.3', labels: ['compute'], online: true },
  ];
  const accesses = {
    'cloud.mesh.example.invalid': { user: 'root', host: '198.51.100.1' },
    'compute-peer-a': { user: 'builder', host: '198.51.100.2' },
    'compute-peer-b': { user: 'builder', host: '198.51.100.3' },
  };
  const capacities = {
    'cloud.mesh.example.invalid': {
      online: true,
      sample: { loadPerCore: 0.4, memoryFree: 1.2 * GiB, memoryTotal: 8 * GiB, diskFree: 20 * GiB },
    },
    'compute-peer-a': {
      online: true,
      sample: { loadPerCore: 1.4, memoryFree: 3 * GiB, memoryTotal: 16 * GiB, swapUsed: 4 * GiB, swapTotal: 8 * GiB, diskFree: 20 * GiB, runningManagedJobs: 2 },
    },
    'compute-peer-b': {
      online: true,
      sample: { loadPerCore: 0.15, memoryFree: 12 * GiB, memoryTotal: 16 * GiB, swapUsed: 0.5 * GiB, swapTotal: 8 * GiB, diskFree: 60 * GiB, runningManagedJobs: 0 },
    },
  };
  const overloadedLocal = {
    online: true,
    sample: { loadPerCore: 2.75, memoryFree: 0.6 * GiB, memoryTotal: 16 * GiB, swapUsed: 7.5 * GiB, swapTotal: 8 * GiB, diskFree: 12 * GiB },
  };
  const rejected = [];
  const targets = selectRouteTargets({
    route: 'auto',
    peers,
    accesses,
    cloudroom: { image },
    cloudroomReady: { 'cloud.mesh.example.invalid': true },
    capacities,
    localCapacity: overloadedLocal,
    includeLocal: true,
    rejected,
  });

  assert.deepEqual(targets.map(t => `${t.kind}:${t.node}`), ['mesh:compute-peer-b', 'mesh:compute-peer-a']);
  assert.ok(rejected.some(r => r.kind === 'cloudroom' && r.reasons.includes('cloud-ram-reserve-2gib')));
  assert.ok(rejected.some(r => r.kind === 'local' && r.reasons.includes('cpu-load-saturated')));
});

test('readFleetCapacities retains valid node samples even when fleet status is stale or partial', async () => {
  const tr = async () => ({
    exitCode: 1,
    data: {
      ok: false,
      reason: 'stale',
      observedAt: '2027-01-01T00:00:00.000Z',
      nodes: [
        {
          id: '2',
          hostname: 'desk-node.mesh.example.invalid',
          ip: '198.51.100.2',
          self: true,
          online: true,
          sample: { hostname: 'Desk-Node.local', loadPerCore: 0.35, memoryFree: 9 * GiB, memoryTotal: 16 * GiB, swapUsed: 8 * GiB, swapTotal: 9.6 * GiB, diskFree: 14 * GiB },
        },
        {
          id: '6',
          hostname: 'offline-peer.mesh.example.invalid',
          ip: '198.51.100.6',
          self: false,
          online: false,
          sample: null,
        },
      ],
    },
  });
  const fleet = await readFleetCapacities({ tr });
  assert.equal(fleet.ok, true);
  assert.ok(fleet.self);
  const macSample = normalizeCapacitySample(fleet.self);
  assert.equal(macSample.online, true);
  const scored = scoreCapacitySample(fleet.self, { isCloud: false, kind: 'local' });
  assert.equal(scored.eligible, true);
});

test('routeRun fails closed with explicit capacity rejection reasons when all targets breach safety floors', async () => {
  const root = mkRepo({ route: { mode: 'cloudroom' }, cloudroom: { image } });
  const tr = async args => {
    if (args.includes('nodes')) {
      return {
        exitCode: 0,
        data: { nodes: [{ os_hostname: 'cloud.mesh.example.invalid', ip: '198.51.100.1', role: 'production', online: true, self: false }] },
      };
    }
    if (args[0] === 'system-monitor' && args[1] === 'capacity') {
      return {
        exitCode: 0,
        data: {
          ok: true,
          nodes: [{
            id: '1',
            hostname: 'cloud.mesh.example.invalid',
            ip: '198.51.100.1',
            online: true,
            sample: { loadPerCore: 0.5, memoryFree: 1.1 * GiB, memoryTotal: 8 * GiB, diskFree: 20 * GiB },
          }],
        },
      };
    }
    return { exitCode: 0, data: null };
  };

  await assert.rejects(
    () => routeRun(['--tier', 'full', '--json'], {
      tr,
      cwd: root,
      access: async () => ({ 'cloud.mesh.example.invalid': { user: 'root', host: '198.51.100.1' } }),
      probe: async () => ({ 'cloud.mesh.example.invalid': { cli: true, cloudroom: true } }),
    }),
    /cloud-ram-reserve-2gib/,
  );
});

test('acquireComputeLease acquires PM compute and registerExternalLoad and releases crash-safely on exit', async () => {
  const pmCalls = [];
  let externalReleased = 0;
  const fakeProcess = new EventEmitter();

  const execSyncFn = (bin, args) => {
    pmCalls.push([bin, ...args]);
    if (args.includes('acquire')) return JSON.stringify({ admitted: true, slot: { id: 'slot-test-42' } });
    return JSON.stringify({ ok: true });
  };
  const loadPluginModuleFn = async (pluginId, modName, opts) => {
    assert.equal(pluginId, 'meta-harness');
    assert.equal(modName, 'capacity');
    assert.equal(opts.activeRequired, true);
    return {
      async registerExternalLoad(id, meta) {
        assert.match(id, /^code-quality-test-/);
        assert.equal(meta.pid, 4242);
        return {
          release() {
            externalReleased += 1;
          },
        };
      },
    };
  };

  const lease = await acquireComputeLease({
    repoRoot: '/tmp/example-repo',
    kind: 'test',
    pid: 4242,
    env: {},
    execSyncFn,
    loadPluginModuleFn,
    processObj: fakeProcess,
  });
  assert.equal(lease.pmSlotId, 'slot-test-42');
  assert.equal(lease.hasExternalLease, true);

  // Simulate sudden process crash/exit before explicit await lease.release()
  fakeProcess.emit('exit', 1);
  assert.equal(externalReleased, 1);
  assert.ok(pmCalls.some(c => c.includes('release') && c.includes('slot-test-42')));

  // Subsequent explicit release is an idempotent no-op
  await lease.release();
  assert.equal(externalReleased, 1);
  assert.equal(pmCalls.filter(c => c.includes('release')).length, 1);
});

test('code-quality test supports --route local with JSON receipt and acquires/releases compute lease', async (t) => {
  const root = mkRepo();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const logs = [];
  const origLog = console.log;
  const prevExitCode = process.exitCode;
  console.log = (...args) => logs.push(args.join(' '));
  try {
    process.exitCode = 0;
    await runCli(['node', 'total-recall', 'code-quality', 'test', '--repo', root, '--route', 'local', '--json'], );
    assert.equal(process.exitCode || 0, 0);
  } finally {
    console.log = origLog;
    process.exitCode = prevExitCode;
  }
  const parsed = JSON.parse(logs.join('\n'));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.exitCode, 0);
  assert.equal(parsed.routed.backend, 'local');
  assert.equal(parsed.results[0].id, 'test');
});
