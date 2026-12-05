---
type: architecture
title: Agent Runtime Architecture
description: Implements and manages agent lifecycle, execution, and integration with the platform and skills ecosystem.
tags: [runtime, agent, cli]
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
  - id: openwiki-source-host-tier
    resource: repo://core/tier.mjs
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

`cli.mjs` exports `run(argv)`, which drops the first three argv entries (`total-recall code-quality …`) and dispatches on the verb ([cli.mjs:110](../../cli.mjs)). Verbs hosted by this plugin:

| Verb | What it does | Source |
| --- | --- | --- |
| `report [worst [skip]\|type\|file <pattern>\|count\|raw <checkId>\|json\|--json\|--review-diagnostics [--json]\|--runs [--json]]` | Reads the last report; never starts a check. `--runs` prints up to 20 durable run receipts from `reports/gate-runs.jsonl` (`readTail(20)`). | [cli.mjs:125](../../cli.mjs) |
| `run [--tier fast\|full] [--repo <path>] [--json]` | Runs `core/check.mjs` through `runCore`. Default tier is `fast`. | [cli.mjs:257](../../cli.mjs) |
| `snapshot` | Dynamic import of `commands/snapshot.mjs`. | [cli.mjs:114](../../cli.mjs) |
| `ensure [--repo <path>]… [--all [--active-days N]] [--dry-run] [--json]` | Sets up gates where there are none. | [cli.mjs:66](../../cli.mjs) |
| `coverage [--all\|--here] [--active-days N] [--json]` | Gate coverage and report age. | [cli.mjs:92](../../cli.mjs) |
| `gate-status [--json]` | One-line status used by `startup check`. | [cli.mjs:162](../../cli.mjs) |
| `status [--findings \| --inventory [--probe]] [--json]` | Node quality status. | [cli.mjs:173](../../cli.mjs) |
| `fleet-report`, `fleet-watch`, `repair`, `repair-watch` | Mesh fleet collection and automatic repair. | [cli.mjs:191-244](../../cli.mjs) |
| `plugin-check [--json]` | Validates the plugin in the current directory. | [cli.mjs:246](../../cli.mjs) |

See [Gate coverage and setup](coverage-and-setup.md) for `ensure`, `coverage`, `gate-status`, `status` and `plugin-check`, and [Fleet and repair](fleet-and-repair.md) for `fleet-*` and `repair*`.

`run` accepts `--repo <path>`: the check then runs with that directory as `cwd` and `--json` echoes the resolved `repo`. `--tier` goes through `normalizeTier` ([core/tier.mjs](../../core/tier.mjs)), which accepts `fast` and `full`, and maps the former `remote` to `full` without advertising it; any other value prints the usage line and exits 2.

All remaining verbs (`get`, `set`, `unset`, `validate`, `schema`, `rebuild`, `import`, `check` as shorthand for `config …`, plus `gate`, `config`, `detect`, `init`) are owned by the host CLI. `skillConfigModule()` resolves the host install from `process.argv[1]` (when the executable is `total-recall.mjs`) or `TR_PACKAGE_ROOT`, imports `<host>/src/cli/skill-config.mjs`, and calls `runSkillConfig('code-quality', args, { repoRoot, prefix, coreDir: CORE_DIR })`. With no host install the runtime fails with exit code 2 and "Run this through the total-recall CLI".

### Plugin commands (`commands/check.mjs`, `commands/report.mjs`)

[plugin.json](../../plugin.json) registers `code-quality-check` ("Run this repo's gates on this host and write reports/latest.json (--tier fast|full, --only <id>)", `background: true`) and `code-quality-report`. Each handler delegates to `runCore`, so the CLI verb and the background command share state validation and exit-code semantics. The manifest no longer declares a 600000 ms timeout on `code-quality-check`; the `run` subcommand declares `timeoutMs: 600000` and `cli_timeout_ms: 5400000`. Gate runs are monitored by the runner itself (stall and host-load watch), see [Plugin core](plugin-core.md).

The manifest also declares a `startup_check` (`gate-status --json`, 10 s), two scheduled `tasks` (`fleet-watch --notify --json` and `repair-watch --notify --json`, both `* * * * *` on a selected node) and a `runtime.modules["project-provision"]` hook (`core/provision.mjs`).

## `runCore`: validation and subprocess dispatch

`runCore(script, args, { quiet })`:

1. Computes `stateDir(cwd)` (`cwd` defaults to `process.cwd()` and is what `run --repo` overrides) and throws if it does not exist, with `error.exitCode = 2` and a remediation message pointing at `total-recall code-quality detect --apply`.
2. Resolves the host root as `process.env.TR_PACKAGE_ROOT || nativeHostRoot()`.
3. Runs `spawnSync(process.execPath, [CORE_DIR/script, ...args], { cwd })` with `stdio` inherited, or `['ignore','ignore','inherit']` when `quiet` (used for `run --json` so child chatter does not corrupt the JSON payload).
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

1. `cli.mjs run` validates the `--tier fast|full` argument shape itself and emits usage with exit code 2 on misuse.
2. `runCore('check.mjs', ['--tier', tier], { quiet: json })` validates state, then spawns the child.
3. The child (`core/check.mjs`) runs the configured gates for the repo state directory and writes `reports/latest.json`, `reports/latest.txt` and appends a receipt to `reports/gate-runs.jsonl`.
4. The parent returns the child's exit code; `--json` prints `{ ok, exitCode, tier[, repo] }` and otherwise nothing, so machine consumers get one JSON document on stdout.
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

The full test inventory is in [Testing workflow](../workflows/testing.md).
