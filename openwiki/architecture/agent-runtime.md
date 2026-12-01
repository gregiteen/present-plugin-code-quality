---
type: runtime
title: Agent Runtime Architecture
description: Implements and manages agent lifecycle, execution, and integration with the platform and skills ecosystem.
tags: [runtime, agent]
verified:
  - by: openwiki/0.7.3
    at: 2026-11-15T10:20:52.690Z
sources:
  - id: openwiki-source-6e6e0516c7e2cc93dd718b69
    resource: repo://cli.mjs
  - id: openwiki-source-e79fc5138539ff27b6baa546
    resource: repo://commands/run-core.mjs
  - id: openwiki-source-4639a01ffe2751b4aef4b2d3
    resource: repo://core/config.schema.json
  - id: openwiki-source-1652c3049ac5c13c5ec98598
    resource: repo://core/state.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-15T10:20:52.690Z" }
---

## Overview

The Agent Runtime is the thin execution layer that runs this plugin's core scripts inside whatever repository the CLI was invoked from. The core itself is never copied into a repository; the repository keeps only its state directory (`.agent/skills/code-quality/`, holding `config.json` and `reports/`), and `commands/run-core.mjs` locates that directory and shells out to the core scripts in this plugin.

The runtime has three cooperating pieces:

- `commands/run-core.mjs` — state-directory validation plus subprocess dispatch to `core/*.mjs`
- `core/state.mjs` — the single owner of "where is state for this repository"
- `core/host.mjs` — binding to the installed Total Recall package that owns dependencies

## Entrypoints

### The plugin CLI (`cli.mjs`)

`cli.mjs` exports `run(argv)`, which strips the first three argv entries (`total-recall code-quality …`) and dispatches on the verb. Verbs split into two groups:

- Hosted here, executed through `runCore`: `report` (core/report.mjs) and `run` (core/check.mjs with `--tier fast|full`).
- Owned by the host CLI: `snapshot` (dynamic import of `commands/snapshot.mjs`) and the remaining config verbs (`get`, `set`, `unset`, `validate`, `schema`, `rebuild`, `import`, `check`, `gate`, `config`, `detect`, `init`).

Config verbs are not implemented locally. `skillConfigModule()` resolves the host install from `process.argv[1]` (when the executable is `total-recall.mjs`) or `TR_PACKAGE_ROOT`, imports `<host>/src/cli/skill-config.mjs`, and calls `runSkillConfig('code-quality', args, { repoRoot, prefix, coreDir: CORE_DIR })`. Shorthand verbs are rewritten to `config …` first via the `SHORTHAND` set. If no host install is found, the runtime fails with exit code 2 and the message "Run this through the total-recall CLI".

### Plugin commands (`commands/check.mjs`, `commands/report.mjs`)

These are the registration entrypoints named in `plugin.json` (`code-quality-check` and `code-quality-report`). Each is a one-line delegate to `runCore`, so both paths — CLI verb and background command — share identical state validation and exit-code semantics. `code-quality-check` is declared `background: true` with a 600000 ms timeout, which is how gate runs happen without blocking a dashboard.

## `runCore`: validation and subprocess dispatch

`runCore(script, args, { quiet })`:

1. Computes `stateDir()` and throws if it does not exist, with `error.exitCode = 2` and a remediation message pointing at `total-recall code-quality detect --apply`.
2. Resolves the host root as `process.env.TR_PACKAGE_ROOT || nativeHostRoot()`.
3. Runs `spawnSync(process.execPath, [CORE_DIR/script, ...args])` with `stdio` inherited, or `['ignore','ignore','inherit']` when `quiet` (used for `run --json` so child chatter does not corrupt the JSON payload).
4. Re-throws a spawn error, and otherwise returns `{ exitCode: result.status ?? 1, data: { state_dir, script } }`.

The host root is re-exported to the child as `TR_PACKAGE_ROOT` because the child's argv names a core script rather than `total-recall.mjs`; without that env var, `nativeHostRoot()` inside the child could not identify the package, and gate dependency resolution would fail. This is the invariant to preserve if you add a new core script.

## State resolution (`core/state.mjs`)

`stateDir(start = process.cwd(), env = process.env)` is the only place repository state is located:

- `TR_CODE_QUALITY_STATE` overrides everything and is resolved absolutely.
- Otherwise it walks upward from `start` looking for `.agent/skills/code-quality`.
- A `.git` entry (file or directory) stops the walk even when no state directory was created there, so linked worktrees and submodules get their own state directory instead of inheriting a parent's.
- The home directory is never treated as an ancestor source of configuration: when the walk reaches `$HOME` and `$HOME` was not the starting point, it returns `stateAt(origin)` instead of the home skill's state, so one project's config cannot leak into another.

`findSkillDir(start)` is a thin alias used by `cli.mjs` for report paths and repo-root derivation (`repoRoot = path.resolve(skillDir, '..', '..', '..')`).

## Host binding (`core/host.mjs`)

`hostRoot()` resolves the owning `total-recall-brain` package from `TR_PACKAGE_ROOT`, from `nativeHostRoot()`, or from module resolution of `total-recall-brain/src/core/ensure-dependencies.mjs`. It then validates that the resolved root's `package.json` `name` is `total-recall-brain` and returns the realpath; anything else throws "Total Recall dependency owner unavailable". `dependencyOwner()` imports the host's `ensure-dependencies.mjs` and requires an `ensureDependencies` export. `core/dependencies.mjs` sits on top: `ensureGateDependencies(root, { enabled })` maps the host result onto plugin-local `action` values (`disabled`, `none`, `present`, `installed`, `failed`) and converts any thrown error into `failed`, keeping dependency readiness a report-only concern of this plugin.

## Lifecycle of one gate run

1. `cli.mjs run` validates `--tier fast|full` argument shape itself and emits usage with exit code 2 on misuse.
2. `runCore('check.mjs', ['--tier', tier], { quiet: json })` validates state, then spawns the child.
3. The child (`core/check.mjs`) runs the configured gates for the repo state directory and writes `reports/latest.json`.
4. The parent returns the child's exit code; `--json` prints `{ ok, exitCode, tier }` and otherwise nothing, so machine consumers get one JSON document on stdout.
5. `report` never starts a check: `wantsStructuredReport(rest)` reads `reports/latest.json` directly through `core/report-data.mjs`, while other views delegate to `core/report.mjs`. Missing or stale report data must render as missing, never as passing.

## Failure semantics

- Absent state directory: thrown error with `exitCode = 2`; CLI verbs catch it and set `process.exitCode` from `err.exitCode || 1`.
- Missing host install for config verbs: message plus exit code 2, no partial writes.
- Unknown/incorrect `run` arguments: usage on stderr (or in JSON), exit code 2, no child spawned.
- Spawn failure (e.g. missing script path): the `result.error` is re-thrown; a non-zero or signalled child yields exit code `1` when `status` is null.
- No cleanup or termination hooks exist — the runtime is stateless between invocations and persists nothing itself; all persistence belongs to the core scripts and the repo state directory.

## Configuration and UI wiring

`core/config.schema.json` is passed to the host as `coreDir` so config verbs validate every write against the schema and record it in the project vault. UI wiring lives entirely in `plugin.json`: the `code-quality-home` and `code-quality-report` panels receive the JSON emitted by `total-recall code-quality report --json` as their `view` prop, and both are specified to render absent data as "no data" rather than as passing.

## Focused tests

- `test/state.test.mjs` covers state-directory resolution: override, walk-up, `.git` boundary, and home-directory exclusion.
- `test/core.test.mjs` exercises core script behavior and exit codes reached through `runCore`.
- `test/report-binding.test.mjs` covers the structured report path and the never-passing-on-missing-data rule.
- `test/snapshot.test.mjs` and `test/dependencies.test.mjs` cover the snapshot verb and host dependency mapping respectively.
