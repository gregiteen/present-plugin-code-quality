import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {
  LOAD_SAMPLE_ENV, attributeLoad, cpuCount, parseSampleOverride, parseTreeLoad, readSample, readTreeLoad,
} from '../core/load.mjs';

// `ps -A -o pgid=,state=` as both macOS and Linux render it: the group the gate
// leads, then the state. Only some of these belong to the gate's tree.
const PS_OUTPUT = [
  '   1 Ss  ',
  '  42 R   ',
  '  42 U   ',
  '  42 S   ',
  '  42 SN  ',
  '  42 D   ',
  ' 999 R   ',
  '  43 R   ',
  '',
].join('\n');

test('the gate tree load counts only its own process group, and only runnable or uninterruptible states', () => {
  assert.deepEqual(parseTreeLoad(PS_OUTPUT, 42), { load: 3, processes: 5 });
});

test('a gate tree with no runnable process contributes no load', () => {
  const idle = '  7 Ss \n  7 S  \n  8 R   \n';
  assert.deepEqual(parseTreeLoad(idle, 7), { load: 0, processes: 2 });
});

test('tree load parsing tolerates empty and malformed ps output', () => {
  assert.deepEqual(parseTreeLoad('', 42), { load: 0, processes: 0 });
  assert.deepEqual(parseTreeLoad('not ps output\n\n', 42), { load: 0, processes: 0 });
});

test('an unreadable process group reports itself as unmeasured rather than innocent', () => {
  assert.deepEqual(readTreeLoad(undefined), { load: 0, processes: 0, measured: false });
  assert.deepEqual(readTreeLoad(0), { load: 0, processes: 0, measured: false });
  assert.deepEqual(readTreeLoad(-1), { load: 0, processes: 0, measured: false });
});

test('foreign load is host load minus the gate tree, never negative', () => {
  const loaded = attributeLoad({ hostLoad: 32, ownLoad: 32, cpuCount: 8 });
  assert.equal(loaded.foreignLoad, 0);
  assert.equal(loaded.foreignPerCore, 0);
  assert.equal(loaded.hostPerCore, 4);

  const contended = attributeLoad({ hostLoad: 48, ownLoad: 8, cpuCount: 8 });
  assert.equal(contended.foreignLoad, 40);
  assert.equal(contended.foreignPerCore, 5);
  assert.equal(contended.ownPerCore, 1);

  // A tree can never be credited with more load than the host reports.
  assert.equal(attributeLoad({ hostLoad: 4, ownLoad: 99, cpuCount: 8 }).foreignLoad, 0);
});

test('a zero or missing CPU count cannot divide the threshold away', () => {
  assert.equal(attributeLoad({ hostLoad: 8, ownLoad: 0, cpuCount: 0 }).hostPerCore, 8);
  assert.ok(cpuCount() >= 1);
});

test('the sample override takes either half and rejects what it cannot use', () => {
  assert.deepEqual(parseSampleOverride('{"host":12,"own":3}'), { host: 12, own: 3 });
  assert.deepEqual(parseSampleOverride('{"own":3}'), { host: null, own: 3 });
  assert.deepEqual(parseSampleOverride('{}'), null);
  assert.equal(parseSampleOverride(undefined), null);
  assert.equal(parseSampleOverride(''), null);
  assert.equal(parseSampleOverride('{ not json'), null);
  assert.equal(parseSampleOverride('[1,2]'), null);
  assert.equal(parseSampleOverride('{"host":-1}'), null);
  assert.equal(parseSampleOverride('{"host":"many"}'), null);
});

test('a real process group reports the load its own children are creating', async () => {
  // Four busy children plus a sleeping leader, in a group the leader owns — the
  // shape every gate has, because the runner spawns gates detached.
  const inner = [
    'const { spawn } = require("node:child_process");',
    'for (let i = 0; i < 4; i++) {',
    '  spawn(process.execPath, ["-e", "const a=[];setInterval(()=>{for(let j=0;j<5e6;j++)a.push(j)},1)"], { stdio: "ignore" });',
    '}',
    'setInterval(() => {}, 1000);',
  ].join('\n');
  const child = spawn(process.execPath, ['-e', inner], { detached: true, stdio: 'ignore' });
  try {
    let measured = { load: 0, processes: 0, measured: false };
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      measured = readTreeLoad(child.pid);
      if (measured.measured && measured.load >= 2) break;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    assert.equal(measured.measured, true, 'ps must be readable for a live process group');
    assert.ok(measured.processes >= 5, `expected the leader and its children, saw ${measured.processes}`);
    assert.ok(measured.load >= 2, `expected the busy children to count as load, saw ${measured.load}`);

    // The override replaces the measurement without disturbing the other half.
    const overridden = readSample(child.pid, { [LOAD_SAMPLE_ENV]: '{"own":0}' });
    assert.equal(overridden.ownLoad, 0);
    assert.equal(overridden.measured, true);
    assert.ok(overridden.hostLoad >= 0);
  } finally {
    try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ }
  }
});

test('a sleeping process group is not mistaken for load', async () => {
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { detached: true, stdio: 'ignore' });
  try {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const measured = readTreeLoad(child.pid);
    assert.equal(measured.measured, true);
    assert.equal(measured.processes, 1);
    assert.equal(measured.load, 0);
  } finally {
    try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ }
  }
});
