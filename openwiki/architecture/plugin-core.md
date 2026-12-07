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

By default the runner acquires `~/.agent/skills/code-quality/.global-check.lock`, then takes the state directory's `.check.lock`. It refuses protected locks with exit `3`. A verifiably live holder or a holder owned by another user stays protected, as does an unverifiable holder within the stale window. The window defaults to `45` minutes via `lock.staleAfterMinutes`. The standalone checker supports `--steal-lock` for unprotected locks and `--no-global-lock` to omit the machine lock. The namespaced `run` verb accepts neither lock flag. Checks run sequentially after dependency readiness. [Gate runner](../../core/check.mjs) · [CLI implementation](../../cli.mjs)

## Gate kinds and scope

- **Command gates** use a `cmd` argument array, optional repository-relative `cwd`, and a parser. The parser choices are `tsc`, `eslint-stylish`, `eslint-compact`, `biome`, `flake8`, `mypy`, `black`, and `generic`. Repository and per-check `env` values expand `${REPO_ROOT}` and `${env:NAME}`, with per-check values applied last. `memory.maxOldSpaceMb` appends a Node heap setting through `NODE_OPTIONS`. [Gate runner](../../core/check.mjs) · [Config schema](../../core/config.schema.json)
- **`grep-forbid` gates** take a nonempty `patterns` list. Each rule supplies either `pattern` (a JavaScript regex) or `patternFile` (a repository-relative file of literal terms, one per line, with blank and `#` comment lines ignored). Both forms accept `flags`, `code`, and `message`. A missing terms file emits a note to stderr and raw output for that rule. An empty present file produces `CQ-EMPTY-LIST`. [Gate runner](../../core/check.mjs) · [Config schema](../../core/config.schema.json)
- **File selection** uses tracked source files of the configured extensions, filtered by `paths` and `ignorePaths`. `scope: changed` diffs against `baseline` (default `origin/HEAD`) and falls back to all eligible files if the baseline cannot be resolved. When Git inventory is unavailable, the runner walks the filesystem. In that mode a changed-scope gate can use `fallbackViolationBaseline`, relative to the state directory, to omit unchanged violation groups by count and snippet hash. A rule with zero eligible files produces `CQ-EMPTY-SCOPE`. A valid changed-scope gate can scan zero files on an empty diff and exit successfully, while the report adapter still flags zero scans. [Gate runner](../../core/check.mjs) · [Report adapter](../../core/report-data.mjs)

## Monitoring command gates

The runner checks timeout, stdout and stderr activity, and sustained host load while each command gate runs. It samples one-minute load average divided by the logical CPU count. An output chunk restarts the stall clock, and a sample at or below the load threshold resets the overload window. These settings come from the repository config. [Gate runner](../../core/check.mjs) · [Config schema](../../core/config.schema.json)

| Setting | Default | Scope |
| --- | --- | --- |
| `timeoutSeconds` | `900` | Per-check value overrides the repository value. |
| `stallSeconds` | `300` | Per-check value overrides the repository value. |
| `monitor.maxLoadPerCore` | `2` | A sample above this value starts or continues the overload window. |
| `monitor.overloadSeconds` | `120` | Sustained overload triggers the stop. A value of `0` triggers on the first above-threshold sample. |
| `monitor.sampleSeconds` | `10` | Host-load sampling interval. |

After locking, the runner attempts to register its PID with Metaharness through `registerExternalLoad` and releases the reservation when it finishes. If registration fails, the runner warns and continues. A timeout, stall, or overload signals the active child and yields run exit `2`. The runner records the global `monitor` settings and per-command `stalled`, `overloaded`, and `peakLoadPerCore` fields in `latest.json`. `report --runs` exposes `stoppedGates` with reason `stalled` or `overloaded`. [Gate runner](../../core/check.mjs) · [Reporting](../workflows/reporting.md)
