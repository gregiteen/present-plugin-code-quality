import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { performance } from 'node:perf_hooks';

/** Cumulative ps CPU time in seconds, in BSD or procps format. */
export function parseCpuTime(text) {
  const match = /^(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/.exec(text);
  if (!match) return NaN;
  const [, days = 0, hours = 0, minutes, seconds] = match;
  return Number(days) * 86400 + Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

export function parseProcessTable(text, platform, samplerPid) {
  const processes = new Map();
  for (const line of text.split('\n')) {
    // BSD ps -M prefixes its standard thread columns and repeats the process
    // CPU total on each thread row. procps reports cumulative CPU per thread.
    const match = platform === 'darwin'
      ? /^\s*(?:\S+\s+)?(\d+)\s+(?:\S+\s+)?\d+(?:\.\d+)?\s+(\S+)\s+.*?\s+(\d+)\s+(\d+)\s+(\S+)\s*$/.exec(line)
      : /^\s*(\d+)\s+(\S+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\d+)\s*$/.exec(line);
    if (!match) continue;
    const [, pidText, state, ppid, pgid, time, thread = pidText] = match;
    const pid = Number(pidText);
    if (pid === samplerPid) continue;
    let process = processes.get(pid);
    if (!process) {
      process = { pid, ppid: Number(ppid), pgid: Number(pgid), runnable: 0, cpu: new Map() };
      processes.set(pid, process);
    }
    const cpuSeconds = parseCpuTime(time);
    if (Number.isFinite(cpuSeconds)) process.cpu.set(Number(thread), cpuSeconds);
    // Linux load includes tasks in uninterruptible sleep alongside runnable threads.
    if (state[0] === 'R' || (platform === 'linux' && state[0] === 'D')) process.runnable++;
  }
  return processes;
}

function readProcessTable() {
  const args = {
    darwin: ['-A', '-M', '-c', '-o', 'ppid=,pgid=,time='],
    linux: ['-eL', '-o', 'pid=,stat=,ppid=,pgid=,time=,tid='],
  }[process.platform];
  if (!args) return null;
  const sample = spawnSync('ps', args, {
    encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' },
    stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000, maxBuffer: 16 * 1024 * 1024,
  });
  if (sample.status !== 0) return null;
  const processes = parseProcessTable(sample.stdout, process.platform, sample.pid);
  return processes.size ? processes : null;
}

function gatePids(processes, rootPid) {
  const children = new Map();
  const pending = [rootPid];
  for (const { pid, ppid, pgid } of processes.values()) {
    if (!children.has(ppid)) children.set(ppid, []);
    children.get(ppid).push(pid);
    // The gate runs in its own process group. Include workers reparented
    // within this group and follow their children as well.
    if (pgid === rootPid) pending.push(pid);
  }
  const gate = new Set();
  while (pending.length) {
    const pid = pending.pop();
    if (gate.has(pid)) continue;
    gate.add(pid);
    for (const child of children.get(pid) ?? []) pending.push(child);
  }
  return gate;
}

/** Measure CPU consumed during the interval and scheduler demand at its end. */
export function createGateLoadMeter(rootPid, {
  readTable = readProcessTable, now = () => performance.now(), cores = os.cpus().length,
} = {}) {
  let previous = null;
  return {
    sample() {
      const processes = readTable();
      const at = now();
      const baseline = previous;
      previous = processes ? { processes, at } : null;
      if (!processes) return null;

      const gate = gatePids(processes, rootPid);
      let gateCpu = 0;
      let externalCpu = 0;
      let externalRunnable = 0;
      for (const { pid, runnable, cpu } of processes.values()) {
        const oldCpu = baseline?.processes.get(pid)?.cpu;
        let used = 0;
        for (const [thread, seconds] of cpu) {
          used += Math.max(0, seconds - (oldCpu?.get(thread) ?? 0));
        }
        if (gate.has(pid)) {
          gateCpu += used;
        } else {
          externalCpu += used;
          externalRunnable += runnable;
        }
      }
      const elapsed = baseline ? (at - baseline.at) / 1000 : 0;
      const externalCores = elapsed > 0 ? externalCpu / elapsed : 0;
      return {
        treeCores: elapsed > 0 ? gateCpu / elapsed : 0,
        // Runnable work includes queued workers and can exceed available CPU.
        externalPerCore: Math.max(externalCores, externalRunnable) / Math.max(1, cores),
      };
    },
  };
}

export function createOverloadMonitor({ maxLoadPerCore, overloadSeconds, now = () => performance.now() }) {
  let since = null;
  return {
    observe(externalLoad) {
      if (externalLoad === null || externalLoad <= maxLoadPerCore) {
        since = null;
        return false;
      }
      const at = now();
      since ??= at;
      return at - since >= overloadSeconds * 1000;
    },
  };
}
