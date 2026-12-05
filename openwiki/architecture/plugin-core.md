---
type: architecture
title: Plugin Core Architecture
description: Core components and mechanisms of the code quality plugin
tags: [plugin, architecture, code quality]
sources:
  - id: openwiki-source-1d1d8c47c1b202de9562f6cc
    resource: repo://core/check.mjs
  - id: openwiki-source-4639a01ffe2751b4aef4b2d3
    resource: repo://core/config.schema.json
  - id: openwiki-source-d56268767a375ddc8fec189f
    resource: repo://core/dependencies.mjs
  - id: openwiki-source-e170d3f0af787bc9472c9500
    resource: repo://core/detect.mjs
  - id: openwiki-source-dc617407c046aa30f051e23a
    resource: repo://core/host.mjs
  - id: openwiki-source-71a8d54a794c4cb3fba0dd7d
    resource: repo://core/report-data.mjs
  - id: openwiki-source-012ab244335a711a53107739
    resource: repo://core/report.mjs
  - id: openwiki-source-1652c3049ac5c13c5ec98598
    resource: repo://core/state.mjs
  - id: openwiki-source-tier
    resource: repo://core/tier.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-07T21:30:52.563Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-15T10:20:52.690Z
---

## Overview

The core is a set of scripts under [core/](../../core/) that the plugin runs against any repository:

- **Check runner** ([core/check.mjs](../../core/check.mjs)): runs the configured gates once, monitors them, and writes the report and a run receipt.
- **Report reader** ([core/report.mjs](../../core/report.mjs), [core/report-data.mjs](../../core/report-data.mjs)): reads `reports/latest.json` and assigns an honest status.
- **Configuration contract** ([core/config.schema.json](../../core/config.schema.json)): the schema every gate-list write is validated against (`version` is the constant `3`).
- **Tier handling** ([core/tier.mjs](../../core/tier.mjs)): `normalizeTier` returns `fast` or `full`, and maps the former `remote` to `full`; anything else is `undefined`.

## One-shot execution

`check.mjs` runs the gates once and exits; it has no loop or daemon. Gates run strictly one child process at a time, every child is killed on exit (including SIGINT/SIGTERM), and locking is fail-closed ([core/check.mjs:1-27](../../core/check.mjs)).

Flags: `--tier fast|full` (default `fast`; `--tier` with an invalid value exits 2), `--only <id>` (run one gate whatever its tier), `--repo <path>`, `--steal-lock`, `--no-global-lock`.

## Tiers

- `fast` runs only checks whose `tier` is `fast` (the default when a check declares none).
- `full` runs **every** configured check. `remote` is only an accepted legacy spelling of `full` (schema enum `fast|full|remote`, "an existing remote declaration is read as full").
- A bounded run records what it skipped in `skippedChecks` and logs `tier=…: skipping N higher-tier check(s)`, so a partial run cannot read as a full one.
- If the run includes full-tier checks and a sanctioned host is configured (`TR_CODE_QUALITY_NODE` or `remoteNode`), the run exits 2 with "Full gates require the configured test host …" unless the current hostname matches or Mesh resolves the name to this node (`isSanctionedHost`, [core/check.mjs:747](../../core/check.mjs)). The check happens before any command starts and also applies to `--only <id>` when that gate is full-tier ([test/core.test.mjs](../../test/core.test.mjs)). `total-recall code-quality run` rejects `--no-global-lock` and other unknown flags with usage and exit 2; those flags are for direct `check.mjs` use.

## Built-in monitoring (no operator watching needed)

Each command gate is watched by the runner itself ([core/check.mjs:156-164](../../core/check.mjs), [core/check.mjs:661-701](../../core/check.mjs)):

| Setting | Default | Effect |
| --- | --- | --- |
| `stallSeconds` (config, or per check) | 300 | A gate printing nothing on stdout/stderr for this long is stopped and reported `stalled`. |
| `monitor.maxLoadPerCore` | 2 | One-minute load average per core above which the host counts as overloaded. |
| `monitor.overloadSeconds` | 120 | Overload must last this long before the gate is stopped and reported `overloaded`. |
| `monitor.sampleSeconds` | 10 | Load sampling interval. |
| `timeoutSeconds` (config or per check) | 900 | Hard per-check timeout, reported `timedOut`. |

Stopped gates get SIGTERM, then SIGKILL after 5 s. A stalled, overloaded or timed-out gate sets `infrastructureFailure`, so the exit code is 2. The receipt lists them in `stoppedGates` with reason `stalled` or `overloaded`. The config validator rejects non-integer or sub-minimum values up front.

## Locks and admission

- A machine-wide lock at `~/.agent/skills/code-quality/.global-check.lock` (disable with config `globalLock: false` or `--no-global-lock`) plus a per-repo `.check.lock` in the state directory. Holder liveness is checked with `kill -0` and `ps`; an unreadable holder is honored, and one older than `lock.staleAfterMinutes` (default 45) is cleared. Contention exits 3. `--steal-lock` is refused when the holder is verified live.
- The run registers itself with Metaharness admission (`meta-harness` plugin module `capacity`, `registerExternalLoad`) so fewer agent jobs are admitted while it runs; if that fails the run continues and logs "Metaharness admission does not count this run" ([core/check.mjs:910-926](../../core/check.mjs)). The reservation is released at the end.
- Dependencies are restored through the host before gates run (`ensureGateDependencies`, disable with `installDependencies: false`); a failed restore means no gate runs and `infrastructureFailure` is true.

## Check kinds and parsers

- `command` (`cmd` array, optional `cwd`, `env`, `parser`). `pnpm` falls back to `npx --yes <packageManager>` when it is not on `PATH`. Parsers: `tsc`, `eslint-stylish`, `eslint-compact`, `biome` (use `--reporter=github --max-diagnostics=none`), `flake8`, `mypy`, `black`, `generic`. A non-zero exit with no parsed finding becomes an `opaque` `<ID>-FAIL` finding, which yields exit code 2.
- `grep-forbid` (`patterns` with exactly one of `pattern` or `patternFile`, `flags`, `code`, `message`; `extensions`, `paths`, `ignorePaths`; `scope: all|changed` with `baseline` default `origin/HEAD`; `fallbackViolationBaseline`). A missing `patternFile` is noted as "did not run", an empty one yields `CQ-EMPTY-LIST`, and a rule that could match zero files yields `CQ-EMPTY-SCOPE`. Without `.git` the file list falls back to a filesystem walk.

## Report and receipt

`reports/latest.json` is `schema: 3` and records `runId`, `tier`, `host`, `ranChecks`, `skippedChecks`, `gitHead`, `configDigest`, `cleanSource`, `dependencies`, the effective `monitor` values, per-check metadata (including `stalled`, `overloaded`, `peakLoadPerCore`), `infrastructureFailure` and `findings`. It is written through a temp file and renamed; `latest.txt` holds raw output.

Exit code: `0` all gates passed, `1` findings or a failing tool, `2` infrastructure failure (spawn error, timeout, stall, overload, dependency failure) or an unparsed failure. Warnings and infos do not fail a run on their own.

Each run also appends a receipt to `reports/gate-runs.jsonl` (host `PluginStateStore`) with `runId`, times, `revision`, `tier`, `host`, `exitCode`, `configuration`, `cleanSource`, `ran`, `skipped`, `blocking`, `failedGates` and `stoppedGates`, and writes a log line "Recorded repository gate run". Read the last 20 with `total-recall code-quality report --runs`.

## Report statuses

`buildReportView` ([core/report-data.mjs](../../core/report-data.mjs)) returns, most severe first: `infrastructure`, `unparsed-failure`, `failed`, `zero-scope`, `stale` (a tracked source file is newer than the run start, or `HEAD` moved), `unknown-freshness`, `partial` (higher-tier gates skipped), `clean`. Non-run states are `missing`, `unreadable` and `foreign` (report belongs to another repository root). Only `clean` sets `clean: true`. `findings` is truncated to 200 rows (`findingsTruncated`).

## Related pages

- [Agent runtime](agent-runtime.md): CLI verbs, `runCore`, state resolution.
- [Gate coverage and setup](coverage-and-setup.md) and [Fleet and repair](fleet-and-repair.md).
- [Testing workflow](../workflows/testing.md).
