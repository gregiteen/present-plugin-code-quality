---
title: Agent runtime
description: The Code Quality CLI resolves repository state and dispatches shared runner, report, and host operations.
type: architecture
tags: [code-quality, cli, runtime]
---

# Agent runtime

## Entry points

`cli.mjs` exports `run(argv)` and dispatches the arguments after `total-recall code-quality`. `run [--tier fast|full] [--repo <path>] [--json]` calls `runCore` with `core/check.mjs`. With `--repo`, the supplied path is resolved and used as the subprocess working directory and the starting point for state discovery. The CLI parser accepts the legacy `remote` tier as `full`. `--json` prints the runner result as `{ ok, exitCode, tier }` with `repo` when supplied, and reports dispatch or argument errors with `error`. Child stdout is suppressed for JSON output, and stderr stays available for progress. [CLI implementation](../../cli.mjs) · [Tier normalization](../../core/tier.mjs) · [Subprocess dispatch](../../commands/run-core.mjs)

`report` uses the cached adapter for `json`, `--json`, and `--review-diagnostics`. `report --runs [--json]` reads the gate run log directly. Human views delegate to `core/report.mjs` through `runCore`. `snapshot` loads its own command implementation. The setup, coverage, status, fleet and repair verbs, plus `plugin-check`, dispatch to plugin-owned modules. [CLI implementation](../../cli.mjs) · [Reporting](../workflows/reporting.md)

The manifest also registers `code-quality-check` as a background command and `code-quality-report` as a report reader. Both delegate to `runCore`. The namespaced `run` verb has a manifest `timeoutMs` of `600000` and a terminal `cli_timeout_ms` of `5400000`. Command gates have their own timeouts in the runner. The checkout's historical `.agent/skills/code-quality/scripts/check.mjs` and `report.mjs` entry points change to the checkout root and import the same core modules. [Plugin manifest](../../plugin.json) · [Check command](../../commands/check.mjs) · [Report command](../../commands/report.mjs) · [Checker shim](../../.agent/skills/code-quality/scripts/check.mjs) · [Report shim](../../.agent/skills/code-quality/scripts/report.mjs)

## State and process dispatch

`stateDir(start)` gives `TR_CODE_QUALITY_STATE` first priority. Otherwise it searches upward for `.agent/skills/code-quality`. A `.git` file or directory stops the search, including in a linked worktree or submodule with no gate state of its own. The search also stops before inheriting state from an ancestor home directory. `runCore` requires the state directory to exist and reports exit `2` with `detect --apply` guidance if it is missing. [State resolver](../../core/state.mjs) · [Subprocess dispatch](../../commands/run-core.mjs)

`runCore` spawns the selected core script with Node and passes the host package root as `TR_PACKAGE_ROOT` when known. It propagates a spawn error and returns the child status, using `1` when the child returns no exit status. The runner owns lock cleanup and handles `SIGINT` and `SIGTERM` by signaling its active child and releasing its locks. [Subprocess dispatch](../../commands/run-core.mjs) · [Gate runner](../../core/check.mjs)

## Host-owned operations

The configuration verbs locate the native Total Recall CLI from its executable or `TR_PACKAGE_ROOT` and import `src/cli/skill-config.mjs`. `get`, `set`, `unset`, `validate`, `schema`, `rebuild`, `import`, and `check` expand to `config` subcommands. The CLI passes the target repository root and the plugin's `coreDir` to the host config handler. [CLI implementation](../../cli.mjs) · [Config schema](../../core/config.schema.json)

For dependency preparation, `hostRoot()` checks `TR_PACKAGE_ROOT`, the native CLI location, and then module resolution of `total-recall-brain`. The selected package must declare the name `total-recall-brain`. `dependencyOwner()` loads the host's `ensureDependencies` export. The plugin maps the result to `disabled`, `none`, `present`, `installed`, or `failed`. A failed preparation skips the gate commands and is recorded in the report. [Host binding](../../core/host.mjs) · [Dependency adapter](../../core/dependencies.mjs) · [Gate runner](../../core/check.mjs)

## UI bindings

The Home and report panels consume the structured cached report and show missing data explicitly. The report panel can run the selected fast or full tier through the host and reload the report. The Home shows report verdict, freshness, coverage, and findings. The manifest declares the elements, and operation chunks in `ui/chunks/` cover commands including gate setup, node and fleet status, and repairs. [Plugin manifest](../../plugin.json) · [Home panel](../../ui/home.mjs) · [Report panel](../../ui/code-quality-report.mjs) · [Chunk contract test](../../test/chunks.test.mjs)
