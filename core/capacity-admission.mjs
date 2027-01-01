/**
 * Capacity scoring and crash-safe compute lease admission for Code Quality runs and tests.
 *
 * Evaluates System Monitor v2 host and fleet capacity samples (CPU load per core,
 * available memory, swap pressure, free disk, and active managed jobs) while enforcing
 * a 2.0 GiB server RAM reserve on production/cloud hosts. Wraps local execution in
 * Project Manager AIMD compute slots and optional active MetaHarness external-load
 * leases with idempotent, crash-safe process-exit cleanup.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { trJson } from './fleet-io.mjs';
import { hostRoot } from './host.mjs';

export const CLOUD_SERVER_RAM_RESERVE_BYTES = 2 * 1024 ** 3;
export const MIN_PEER_FREE_RAM_BYTES = 1024 ** 3;
export const MIN_DISK_FREE_BYTES = 2 * 1024 ** 3;
export const MAX_LOAD_PER_CORE = 2.0;
export const CRITICAL_SWAP_USED_RATIO = 0.95;
export const HIGH_SWAP_LOW_RAM_RATIO = 0.80;
export const HIGH_SWAP_LOW_RAM_FLOOR_BYTES = 2 * 1024 ** 3;

const finiteNonNeg = value => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null);

/** Normalize a System Monitor v2 node/sample or capacity packet into one uniform telemetry shape. */
export function normalizeCapacitySample(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.online === false) return { online: false, observed: true };
  const sample = (raw.sample && typeof raw.sample === 'object') ? raw.sample : raw;
  const mem = (sample.memory && typeof sample.memory === 'object') ? sample.memory : null;
  const disk = (sample.disk && typeof sample.disk === 'object') ? sample.disk : null;

  const loadPerCore = finiteNonNeg(sample.loadPerCore);
  const memoryFreeBytes = finiteNonNeg(sample.memoryFree ?? sample.availableBytes ?? mem?.availableBytes ?? mem?.freeBytes);
  const memoryTotalBytes = finiteNonNeg(sample.memoryTotal ?? sample.totalBytes ?? mem?.totalBytes);
  const swapUsedBytes = finiteNonNeg(sample.swapUsed ?? mem?.swapUsedBytes);
  const swapTotalBytes = finiteNonNeg(sample.swapTotal ?? mem?.swapTotalBytes);
  const swapPct = finiteNonNeg(sample.swapUsedPercent ?? mem?.swapUsedPercent);
  const swapUsedRatio = swapPct !== null
    ? swapPct / 100
    : (swapTotalBytes !== null && swapTotalBytes > 0 && swapUsedBytes !== null ? swapUsedBytes / swapTotalBytes : null);
  const diskWorkspace = finiteNonNeg(disk?.workspaceFreeBytes);
  const diskScratch = finiteNonNeg(disk?.scratchFreeBytes);
  const diskPair = (diskWorkspace !== null && diskScratch !== null) ? Math.min(diskWorkspace, diskScratch) : (diskWorkspace ?? diskScratch);
  const diskFreeBytes = finiteNonNeg(sample.diskFree ?? diskPair ?? disk?.freeBytes);
  const runningManagedJobs = finiteNonNeg(sample.runningManagedJobs) ?? 0;

  const hasSignal = loadPerCore !== null || memoryFreeBytes !== null || swapUsedRatio !== null || diskFreeBytes !== null;
  if (!hasSignal && raw.verdict !== 'hold' && raw.saturated !== true) return null;
  return {
    online: raw.online !== false,
    observed: true,
    verdict: raw.verdict ?? sample.verdict ?? null,
    saturated: raw.saturated === true || sample.saturated === true,
    loadPerCore,
    memoryFreeBytes,
    memoryTotalBytes,
    swapUsedRatio,
    diskFreeBytes,
    runningManagedJobs,
  };
}

/**
 * Score a normalized or raw capacity sample (lower score = higher headroom; Infinity = disqualified).
 * Unobserved targets remain eligible with a neutral score so callers without telemetry preserve deterministic order.
 */
export function scoreCapacitySample(rawSample, {
  isCloud = false,
  kind = 'mesh',
  cloudReserveBytes = CLOUD_SERVER_RAM_RESERVE_BYTES,
  minPeerRamBytes = MIN_PEER_FREE_RAM_BYTES,
  minDiskFreeBytes = MIN_DISK_FREE_BYTES,
  maxLoadPerCore = MAX_LOAD_PER_CORE,
} = {}) {
  const sample = normalizeCapacitySample(rawSample);
  if (!sample) {
    return { eligible: true, observed: false, score: isCloud ? 1.5 : 1.0, reasons: [] };
  }
  const reasons = [];
  if (sample.online === false) reasons.push('node-offline');
  if (sample.verdict === 'hold' || sample.saturated) reasons.push('capacity-saturated');

  const ramFloor = isCloud ? Math.max(minPeerRamBytes, cloudReserveBytes) : minPeerRamBytes;
  if (sample.memoryFreeBytes !== null && sample.memoryFreeBytes < ramFloor) {
    reasons.push(isCloud ? 'cloud-ram-reserve-2gib' : 'memory-free-floor');
  }
  if (sample.diskFreeBytes !== null && sample.diskFreeBytes < minDiskFreeBytes) {
    reasons.push('disk-free-floor');
  }
  if (sample.loadPerCore !== null && sample.loadPerCore > maxLoadPerCore) {
    reasons.push('cpu-load-saturated');
  }
  if (sample.swapUsedRatio !== null) {
    if (sample.swapUsedRatio >= CRITICAL_SWAP_USED_RATIO) {
      reasons.push('swap-critical');
    } else if (
      sample.swapUsedRatio >= HIGH_SWAP_LOW_RAM_RATIO &&
      sample.memoryFreeBytes !== null &&
      sample.memoryFreeBytes < HIGH_SWAP_LOW_RAM_FLOOR_BYTES
    ) {
      reasons.push('swap-and-ram-pressure');
    }
  }

  if (reasons.length > 0) {
    return { eligible: false, observed: true, score: Infinity, reasons, sample };
  }

  const loadPenalty = (sample.loadPerCore ?? 0.5) * 2.0;
  const ramPenalty = (sample.memoryTotalBytes && sample.memoryTotalBytes > 0 && sample.memoryFreeBytes !== null)
    ? (1 - Math.min(1, sample.memoryFreeBytes / sample.memoryTotalBytes)) * 2.0
    : 0;
  const swapPenalty = (sample.swapUsedRatio ?? 0) * 1.5;
  const jobsPenalty = (sample.runningManagedJobs ?? 0) * 0.75;
  const kindBias = kind === 'cloudroom' ? -0.15 : (isCloud ? 0.35 : 0);
  const score = Number((loadPenalty + ramPenalty + swapPenalty + jobsPenalty + kindBias).toFixed(4));
  return { eligible: true, observed: true, score, reasons: [], sample };
}

/** Look up a peer's capacity entry across exact and lowercased name, hostname, or address keys. */
export function lookupPeerCapacity(capacities, peer) {
  if (!capacities || typeof capacities !== 'object' || !peer) return null;
  const map = capacities.byKey instanceof Map ? capacities.byKey : null;
  const candidates = [peer.name, peer.hostname, peer.ip, peer.id].filter(Boolean).map(v => String(v).trim());
  for (const key of candidates) {
    if (map) {
      if (map.has(key)) return map.get(key);
      if (map.has(key.toLowerCase())) return map.get(key.toLowerCase());
    } else {
      if (Object.hasOwn(capacities, key)) return capacities[key];
      const lower = key.toLowerCase();
      const match = Object.keys(capacities).find(k => k.toLowerCase() === lower);
      if (match) return capacities[match];
    }
  }
  return null;
}

/** Read System Monitor v2 fleet capacity (preserving valid per-node samples even when fleet status is stale). */
export async function readFleetCapacities({ tr = trJson } = {}) {
  try {
    const res = await tr(['system-monitor', 'capacity', '--fleet', '--json'], { timeout: 20_000 });
    const rows = Array.isArray(res?.data?.nodes) ? res.data.nodes : [];
    const byKey = new Map();
    let self = null;
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      if (row.self === true) self = row;
      const keys = [row.id, row.name, row.title, row.hostname, row.ip, row.sample?.hostname].filter(Boolean);
      for (const k of keys) {
        const clean = String(k).trim();
        if (!clean) continue;
        byKey.set(clean, row);
        byKey.set(clean.toLowerCase(), row);
        const short = clean.replace(/\.local$/i, '').split('.')[0];
        if (short && !byKey.has(short.toLowerCase())) byKey.set(short.toLowerCase(), row);
      }
    }
    return { ok: rows.length > 0, observedAt: res?.data?.observedAt ?? null, byKey, self, nodes: rows };
  } catch {
    return { ok: false, observedAt: null, byKey: new Map(), self: null, nodes: [] };
  }
}

/** Read local host telemetry sample without mutating history. */
export async function readLocalCapacity({ tr = trJson } = {}) {
  try {
    const res = await tr(['system-monitor', 'sample', '--no-record', '--json'], { timeout: 10_000 });
    if (res?.data && typeof res.data === 'object') return res.data;
  } catch { /* fall back to fleet cache if local sample fails */ }
  const fleet = await readFleetCapacities({ tr });
  return fleet.self;
}

/**
 * Acquire a crash-safe compute lease combining a Project Manager AIMD slot and optional
 * active MetaHarness `registerExternalLoad()` reservation. Always cleans up on release or process exit.
 */
export async function acquireComputeLease({
  repoRoot = process.cwd(),
  kind = 'gate',
  pid = process.pid,
  env = process.env,
  execSyncFn = execFileSync,
  loadPluginModuleFn = null,
  processObj = process,
} = {}) {
  const isolated = env?.TR_CODE_QUALITY_EXECUTION === 'cloudroom';
  let pmSlotId = null;
  let externalLease = null;
  let released = false;

  if (!isolated && env?.TR_CODE_QUALITY_SKIP_PM_COMPUTE !== '1') {
    const repoName = path.basename(repoRoot);
    try {
      const raw = execSyncFn('total-recall', [
        'project-manager', 'compute', 'acquire',
        '--kind', kind,
        '--repo', repoName,
        '--pid', String(pid),
        '--json',
      ], { encoding: 'utf8', timeout: 8000, stdio: ['ignore', 'pipe', 'ignore'] });
      const parsed = JSON.parse(raw);
      if (parsed?.admitted && parsed.slot?.id) pmSlotId = parsed.slot.id;
    } catch { /* isolated test harnesses without PM CLI fail open under local monitor */ }
  }

  if (!isolated) {
    try {
      let loader = loadPluginModuleFn;
      if (!loader) {
        const runtime = pathToFileURL(path.join(hostRoot(), 'src/core/plugin-runtime.mjs'));
        ({ loadPluginModule: loader } = await import(runtime.href));
      }
      const capacity = await loader('meta-harness', 'capacity', { projectRoot: repoRoot, activeRequired: true });
      if (typeof capacity?.registerExternalLoad === 'function') {
        const id = `code-quality-${kind}-${path.basename(repoRoot).replace(/[^a-zA-Z0-9._-]/g, '-')}-${pid}`.slice(0, 160);
        externalLease = await capacity.registerExternalLoad(id, { pid });
      }
    } catch { /* MetaHarness inactive or absent: skip advisory external load */ }
  }

  const releaseSync = () => {
    if (pmSlotId) {
      const id = pmSlotId;
      pmSlotId = null;
      try {
        execSyncFn('total-recall', ['project-manager', 'compute', 'release', '--id', id, '--json'], {
          encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'],
        });
      } catch { /* PID liveness pruning cleans up stale slots */ }
    }
  };

  const onExit = () => {
    if (released) return;
    released = true;
    releaseSync();
    try { externalLease?.release?.(); } catch { /* best-effort synchronous teardown */ }
  };

  if (typeof processObj?.on === 'function') processObj.on('exit', onExit);

  return {
    pmSlotId,
    hasExternalLease: Boolean(externalLease),
    async release() {
      if (released) return;
      released = true;
      if (typeof processObj?.off === 'function') processObj.off('exit', onExit);
      else if (typeof processObj?.removeListener === 'function') processObj.removeListener('exit', onExit);
      releaseSync();
      try { await externalLease?.release?.(); } catch { /* reservation expires with PID */ }
    },
  };
}
