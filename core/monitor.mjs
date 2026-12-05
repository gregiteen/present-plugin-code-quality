/**
 * code-quality / core/monitor.mjs — overload accounting for the gate runner.
 *
 * A gate is stopped as overloaded only when the host is busy because of work
 * OUTSIDE the gate's own process tree. A gate that is itself the host's main
 * consumer (a parallel test suite) keeps running: its own CPU is subtracted
 * from the host load before it is compared with monitor.maxLoadPerCore.
 */

import { execFileSync } from 'node:child_process';
import os from 'node:os';

/** Parses ps cumulative CPU time: `[DD-][HH:]MM:SS[.ss]`. Returns seconds, or NaN. */
export function parseCpuTime(text) {
  const match = /^\s*(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)\s*$/.exec(String(text));
  if (!match) return NaN;
  const [, days = 0, hours = 0, minutes, seconds] = match;
  return Number(days) * 86400 + Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

/** Parses `ps -A -o pid=,ppid=,time=` output into rows. Unparseable lines are skipped. */
export function parseProcessTable(text) {
  const rows = [];
  for (const line of String(text).split('\n')) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\S+)\s*$/.exec(line);
    if (!match) continue;
    const cpuSeconds = parseCpuTime(match[3]);
    if (Number.isFinite(cpuSeconds)) rows.push({ pid: Number(match[1]), ppid: Number(match[2]), cpuSeconds });
  }
  return rows;
}

/** Cumulative CPU seconds by pid for `rootPid` and every descendant. */
export function treeCpuByPid(rows, rootPid) {
  const children = new Map();
  for (const row of rows) children.set(row.ppid, [...(children.get(row.ppid) ?? []), row]);
  const byPid = new Map(rows.map((row) => [row.pid, row]));
  const result = new Map();
  const queue = [rootPid];
  while (queue.length) {
    const pid = queue.pop();
    if (result.has(pid)) continue;
    const row = byPid.get(pid);
    if (row) result.set(pid, row.cpuSeconds);
    for (const child of children.get(pid) ?? []) queue.push(child.pid);
  }
  return result;
}

function readProcessTable() {
  return parseProcessTable(execFileSync('ps', ['-A', '-o', 'pid=,ppid=,time='], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000, maxBuffer: 16 * 1024 * 1024,
  }));
}

/**
 * Tracks the CPU of one process tree between samples. `sample()` returns the tree's CPU use in cores
 * since the previous call (0 on the first call or when the process table cannot be read).
 */
export function createTreeCpuMeter(rootPid, { readTable = readProcessTable, now = Date.now } = {}) {
  let previous = new Map();
  let previousAt = null;
  return {
    sample() {
      const at = now();
      let current;
      try { current = treeCpuByPid(readTable(), rootPid); } catch { return 0; }
      let used = 0;
      for (const [pid, seconds] of current) used += Math.max(0, seconds - (previous.get(pid) ?? 0));
      const elapsed = previousAt === null ? 0 : (at - previousAt) / 1000;
      previous = current;
      previousAt = at;
      return elapsed > 0 ? used / elapsed : 0;
    },
  };
}

/** Host load per core that the gate's own tree does not account for. Never negative. */
export function externalLoadPerCore({ load, cores, treeCores }) {
  return Math.max(0, load - Math.max(0, treeCores)) / Math.max(1, cores);
}

/**
 * Sustained-overload decision. Feed it one external load per sample; it reports when the load has stayed
 * above `maxLoadPerCore` for `overloadSeconds`.
 */
export function createOverloadMonitor({ maxLoadPerCore, overloadSeconds, now = Date.now }) {
  let since = null;
  return {
    observe(externalLoad) {
      if (externalLoad <= maxLoadPerCore) { since = null; return false; }
      since ??= now();
      return now() - since >= overloadSeconds * 1000;
    },
  };
}

export const hostLoad = () => ({ load: os.loadavg()[0], cores: Math.max(1, os.cpus().length) });
