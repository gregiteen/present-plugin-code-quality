---
title: Plugin core and gate monitor
description: The one-shot runner selects and monitors repository gates, then saves results and a run receipt.
type: architecture
tags: [code-quality, gates, runtime, monitoring]
---

# Plugin core and gate monitor

## Selection and execution

The runner reads `.agent/skills/code-quality/config.json` from the resolved state directory. The configuration contract requires version `3`, `toolchain`, and a nonempty `checks` list. `fast` is the default and selects only fast gates. `full` selects all configured checks. The former `remote` tier is accepted on input and normalized to `full`, including for legacy gate declarations. `total-recall code-quality-check --only <id>` selects the named gate independently of its tier. [Gate runner](../../core/check.mjs) · [Config schema](../../core/config.schema.json) · [Tier normalization](../../core/tier.mjs) · [Check command](../../commands/check.mjs)

A full run or targeted full-tier gate checks `TR_CODE_QUALITY_NODE` first, then `remoteNode`. If set, the configured value must match the hostname or the local Mesh identity. A mismatch exits `2` before gate commands or report replacement. The runner works on the current host. `remoteRepo` and `remotePath` are configuration fields available to callers that manage transport. [Gate runner](../../core/check.mjs) · [Config schema](../../core/config.schema.json) · [Repository README](../../README.md)

The runner always takes the state directory's `.check.lock`. It takes `~/.agent/skills/code-quality/.global-check.lock` only when the repo config sets `"globalLock": true`, because that lock serializes every gate on one host and full gates are distributed across several machines and Cloudroom workers. It refuses protected locks with exit `3`. A verifiably live holder or a holder owned by another user stays protected, as does an unverifiable holder within the stale window. The window defaults to `45` minutes via `lock.staleAfterMinutes`. The standalone checker supports `--steal-lock` for unprotected locks; both the standalone checker and the namespaced `run` verb accept `--no-global-lock` to omit the machine lock for one run. Checks run sequentially after dependency readiness. [Gate runner](../../core/check.mjs) · [CLI implementation](../../cli.mjs)

## Gate kinds and scope

- **Command gates** use a `cmd` argument array, optional repository-relative `cwd`, and a parser. The parser choices are `tsc`, `eslint-stylish`, `eslint-compact`, `biome`, `flake8`, `mypy`, `black`, and `generic`. Repository and per-check `env` values expand `${REPO_ROOT}` and `${env:NAME}`, with per-check values applied last. `memory.maxOldSpaceMb` appends a Node heap setting through `NODE_OPTIONS`. [Gate runner](../../core/check.mjs) · [Config schema](../../core/config.schema.json)
- **`grep-forbid` gates** take a nonempty `patterns` list. Each rule supplies either `pattern` (a JavaScript regex) or `patternFile` (a repository-relative file of literal terms, one per line, with blank and `#` comment lines ignored). Both forms accept `flags`, `code`, and `message`. A missing terms file emits a note to stderr and raw output for that rule. An empty present file produces `CQ-EMPTY-LIST`. [Gate runner](../../core/check.mjs) · [Config schema](../../core/config.schema.json)
- **File selection** uses tracked source files of the configured extensions, filtered by `paths` and `ignorePaths`. `scope: changed` diffs against `baseline` (default `origin/HEAD`) and falls back to all eligible files if the baseline cannot be resolved. When Git inventory is unavailable, the runner walks the filesystem. In that mode a changed-scope gate can use `fallbackViolationBaseline`, relative to the state directory, to omit unchanged violation groups by count and snippet hash. A rule with zero eligible files produces `CQ-EMPTY-SCOPE`. A valid changed-scope gate can scan zero files on an empty diff and exit successfully, while the report adapter still flags zero scans. [Gate runner](../../core/check.mjs) · [Report adapter](../../core/report-data.mjs)

## Monitoring command gates

The runner checks timeout, stdout and stderr activity, and sustained host load while each command gate runs. An output chunk restarts the stall clock, and a sample at or below the load threshold resets the overload window. These settings come from the repository config. [Gate runner](../../core/check.mjs) · [Config schema](../../core/config.schema.json)

The overload limit is judged on **foreign load**, not raw host load. `os.loadavg()` is host-wide and unattributed, so comparing it directly with a threshold blames a gate for the load its own children create — which is exactly what a full test suite does, so the monitor used to stop the very gate it was measuring and report a working suite as a repository failure. Each gate is spawned detached, so it leads its own process group; the runner counts the processes in that group whose state is runnable or uninterruptible and subtracts them from the load average. What remains is the load belonging to anything else on the host. [Load attribution](../../core/load.mjs)

| Setting | Default | Scope |
| --- | --- | --- |
| `timeoutSeconds` | `900` | Per-check value overrides the repository value. |
| `stallSeconds` | `300` | Per-check value overrides the repository value. |
| `monitor.maxLoadPerCore` | `2` | A sample of foreign load above this value starts or continues the overload window. |
| `monitor.overloadSeconds` | `120` | Sustained overload triggers the stop. A value of `0` triggers on the first above-threshold sample. |
| `monitor.sampleSeconds` | `10` | Host-load sampling interval. |
| `monitor.maxHostLoadPerCore` | `max(8, maxLoadPerCore × 4)` | Host-survival ceiling on total load per core, ignoring attribution. Must be at least `maxLoadPerCore`. |

Attribution never disables the guard. A gate that prints nothing for the stall window is still stopped as stalled, and a gate still stops when foreign load is above the limit. The ceiling exists for the remaining case — a gate whose own tree is genuinely taking the host down — and it is deliberately far above the contention limit so it cannot fire on a suite that is merely working hard. If `ps` cannot be read, the gate's own contribution counts as zero and the monitor is as strict as it was before attribution existed. [Load attribution](../../core/load.mjs)

After locking, the runner attempts to register its PID with Metaharness through `registerExternalLoad` and releases the reservation when it finishes. If registration fails, the runner warns and continues. A timeout, stall, or overload signals the active child and yields run exit `2`. The runner records the global `monitor` settings and per-command `stalled`, `overloaded`, `overloadCause`, `peakLoadPerCore`, and `peakForeignLoadPerCore` fields in `latest.json`. `report --runs` exposes `stoppedGates` with reason `stalled` or `overloaded`. [Gate runner](../../core/check.mjs) · [Reporting](../workflows/reporting.md)
