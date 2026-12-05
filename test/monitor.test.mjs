import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {
  parseCpuTime, parseProcessTable, treeCpuByPid, createTreeCpuMeter, externalLoadPerCore, createOverloadMonitor,
} from '../core/monitor.mjs';

test('ps CPU times parse in macOS and Linux formats', () => {
  assert.equal(parseCpuTime('0:01.50'), 1.5);
  assert.equal(parseCpuTime('01:02'), 62);
  assert.equal(parseCpuTime('1:00:00'), 3600);
  assert.equal(parseCpuTime('2-00:00:01'), 172801);
  assert.ok(Number.isNaN(parseCpuTime('garbage')));
  assert.deepEqual(parseProcessTable('  10  1 0:02.00\nnot a row\n 11 10 00:03\n'), [
    { pid: 10, ppid: 1, cpuSeconds: 2 }, { pid: 11, ppid: 10, cpuSeconds: 3 },
  ]);
});

test('the tree is the spawned process and all descendants, not siblings', () => {
  const rows = [
    { pid: 5, ppid: 1, cpuSeconds: 1 }, { pid: 6, ppid: 5, cpuSeconds: 2 }, { pid: 7, ppid: 6, cpuSeconds: 3 },
    { pid: 8, ppid: 1, cpuSeconds: 9 },
  ];
  assert.deepEqual([...treeCpuByPid(rows, 5).keys()].sort(), [5, 6, 7]);
});

test('the meter reports the tree CPU in cores between samples', () => {
  let t = 0;
  let table = [{ pid: 5, ppid: 1, cpuSeconds: 0 }, { pid: 6, ppid: 5, cpuSeconds: 0 }];
  const meter = createTreeCpuMeter(5, { readTable: () => table, now: () => t });
  assert.equal(meter.sample(), 0);
  t = 10_000;
  table = [{ pid: 5, ppid: 1, cpuSeconds: 10 }, { pid: 6, ppid: 5, cpuSeconds: 30 }];
  assert.equal(meter.sample(), 4);
});

test('a busy child alone above the limit is not overloaded', () => {
  // 8 cores, the host's load is 6 and all of it is the gate's own tree.
  const monitor = createOverloadMonitor({ maxLoadPerCore: 0.5, overloadSeconds: 0, now: () => 0 });
  assert.equal(externalLoadPerCore({ load: 6, cores: 8, treeCores: 6 }), 0);
  assert.equal(monitor.observe(externalLoadPerCore({ load: 6, cores: 8, treeCores: 6 })), false);
  assert.equal(monitor.observe(externalLoadPerCore({ load: 6, cores: 8, treeCores: 7 })), false, 'never negative');
});

test('external overload is still stopped once it is sustained', () => {
  let t = 0;
  const monitor = createOverloadMonitor({ maxLoadPerCore: 0.5, overloadSeconds: 30, now: () => t });
  const external = externalLoadPerCore({ load: 14, cores: 8, treeCores: 4 });
  assert.equal(external, 1.25);
  assert.equal(monitor.observe(external), false);
  t = 20_000;
  assert.equal(monitor.observe(external), false);
  t = 30_000;
  assert.equal(monitor.observe(external), true);
  t = 40_000;
  assert.equal(monitor.observe(0.1), false, 'a recovery resets the window');
  assert.equal(monitor.observe(external), false);
});

test('the meter measures a real busy child process', async () => {
  const child = spawn(process.execPath, ['-e', 'const end = Date.now() + 4000; while (Date.now() < end);'], { stdio: 'ignore' });
  try {
    const meter = createTreeCpuMeter(child.pid);
    meter.sample();
    await new Promise((resolve) => setTimeout(resolve, 2000));
    assert.ok(meter.sample() > 0.3, 'a spinning child uses a large share of one core');
  } finally {
    child.kill('SIGKILL');
  }
});
