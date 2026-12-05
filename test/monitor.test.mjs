import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout } from 'node:timers/promises';
import {
  parseCpuTime, parseProcessTable, createGateLoadMeter, createOverloadMonitor,
} from '../core/monitor.mjs';

test('reads CPU time and runnable threads from macOS and Linux ps', () => {
  assert.equal(parseCpuTime('0:01.50'), 1.5);
  assert.equal(parseCpuTime('01:02'), 62);
  assert.equal(parseCpuTime('1:00:00'), 3600);
  assert.equal(parseCpuTime('2-00:00:01'), 172801);
  assert.ok(Number.isNaN(parseCpuTime('garbage')));

  const mac = parseProcessTable([
    'runner    10 ?? 100.0 R 41T 0:00.10 0:00.90 node 1 10 0:02.00',
    '          10    100.0 R 41T 0:00.10 0:00.90      1 10 0:02.00',
    '          10      0.0 S 41T 0:00.00 0:00.00      1 10 0:02.00',
  ].join('\n'), 'darwin');
  assert.deepEqual(mac.get(10), { pid: 10, ppid: 1, pgid: 10, runnable: 2, cpu: new Map([[10, 2]]) });

  const linux = parseProcessTable([
    '10 Rl 1 10 00:00:01 10',
    '10 Dl 1 10 00:00:02 11',
    '10 Sl 1 10 00:00:00 12',
    '20 R 10 10 00:00:00 20',
  ].join('\n'), 'linux', 20);
  assert.deepEqual(linux.get(10), { pid: 10, ppid: 1, pgid: 10, runnable: 2, cpu: new Map([[10, 1], [11, 2], [12, 0]]) });
  assert.equal(linux.has(20), false);
});

const row = (pid, ppid, pgid, seconds, runnable = 0) =>
  [pid, { pid, ppid, pgid, runnable, cpu: new Map([[pid, seconds]]) }];

test('a busy gate alone stays below the external limit even when its tree has queued workers', () => {
  let now = 0;
  let table = new Map([
    row(5, 1, 5, 0), row(6, 5, 5, 0), row(7, 6, 7, 0), row(8, 1, 5, 0), row(9, 1, 9, 100),
  ]);
  const meter = createGateLoadMeter(5, { cores: 4, readTable: () => table, now: () => now });
  const monitor = createOverloadMonitor({ maxLoadPerCore: 0.5, overloadSeconds: 0 });
  meter.sample();
  now = 1000;
  table = new Map([
    row(5, 1, 5, 1, 1), row(6, 5, 5, 1, 3), row(7, 6, 7, 1, 3),
    row(8, 1, 5, 1, 3), row(9, 1, 9, 100),
  ]);
  const load = meter.sample();
  assert.deepEqual(load, { treeCores: 4, externalPerCore: 0 });
  assert.equal(monitor.observe(load.externalPerCore), false);
});

test('external pressure includes both CPU demand and queued work', () => {
  let now = 0;
  let table = new Map([row(5, 1, 5, 0, 20), row(6, 1, 6, 50, 9)]);
  const meter = createGateLoadMeter(5, { cores: 4, readTable: () => table, now: () => now });
  assert.equal(meter.sample().externalPerCore, 2.25);
  now = 1000;
  table = new Map([row(5, 1, 5, 1, 20), row(6, 1, 6, 53, 0)]);
  assert.equal(meter.sample().externalPerCore, 0.75);
  table = null;
  assert.equal(meter.sample(), null);
});

test('external overload is stopped once sustained, with recovery and gaps resetting the window', () => {
  let t = 0;
  const monitor = createOverloadMonitor({ maxLoadPerCore: 0.5, overloadSeconds: 30, now: () => t });
  assert.equal(monitor.observe(1.25), false);
  t = 20_000;
  assert.equal(monitor.observe(1.25), false);
  t = 30_000;
  assert.equal(monitor.observe(1.25), true);
  assert.equal(monitor.observe(0.5), false);
  assert.equal(monitor.observe(1.25), false);
  t = 55_000;
  assert.equal(monitor.observe(null), false);
  t = 60_000;
  assert.equal(monitor.observe(1.25), false);
  t = 90_000;
  assert.equal(monitor.observe(1.25), true);
});

test('measures CPU across a real gate and its busy grandchild', {
  skip: !['darwin', 'linux'].includes(process.platform),
}, async () => {
  const command = `
    const { spawn } = require('node:child_process');
    const worker = spawn(process.execPath, ['-e', 'const end = Date.now() + 7500; while (Date.now() < end);'], { stdio: 'ignore' });
    process.on('SIGTERM', () => worker.kill('SIGKILL'));
  `;
  const child = spawn(process.execPath, ['-e', command], { stdio: 'ignore', detached: true });
  const exit = once(child, 'exit');
  try {
    const meter = createGateLoadMeter(child.pid);
    meter.sample();
    await setTimeout(2500);
    assert.ok(meter.sample()?.treeCores > 0.3, 'the spinning grandchild uses a large share of one core');
  } finally {
    process.kill(-child.pid, 'SIGTERM');
    await exit;
  }
});
