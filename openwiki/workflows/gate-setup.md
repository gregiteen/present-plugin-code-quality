---
title: Gate setup and coverage
description: Detect and provision repository gates, then inspect configured coverage without starting a gate.
type: guide
tags: [code-quality, setup, coverage, configuration]
---

# Gate setup and coverage

## Preview and provision

Run the following from a checkout that has a Total Recall project brain. `detect --json` previews a proposal in `proposal.checks`, and `detect --apply` records it through the host's configuration CLI. `ensure` checks the existing state before deciding what to record. [CLI implementation](../../cli.mjs) · [Repository README](../../README.md) · [Gate setup implementation](../../core/ensure.mjs)

```sh
total-recall code-quality detect --json
total-recall code-quality ensure --dry-run --json
total-recall code-quality ensure
total-recall code-quality gate list
total-recall code-quality config check
```

The gate record lives in the project vault as `skill_config`, with `.agent/skills/code-quality/config.json` as its projection. The manifest exposes the `project-provision` hook. The published skill identifies `init --project`, `new`, `brain ensure`, `brain register`, and `plugin create` as the host paths that provision gates while the plugin is enabled. Plain `init` does not invoke this hook. [Gate setup implementation](../../core/ensure.mjs) · [Provisioning hook](../../core/provision.mjs) · [Plugin manifest](../../plugin.json) · [Code Quality skill](../../skills/code-quality/SKILL.md)

| Configuration state | `ensure` behavior |
| --- | --- |
| `configured` | Keeps the existing list. |
| `missing` | Detects and records a new list. |
| `unrecorded` | Imports the existing, valid `config.json`. |
| `unprojected` | Rebuilds `config.json` from the existing, valid record. |
| `drifted` | Reports the disagreement and points to `config rebuild`. |
| `invalid` | Reports the contract or read error. Symlinked state directories are refused. |
| `no-brain` | Points to `total-recall brain ensure <path>`. |

`--dry-run` exposes the proposed `would-create`, `would-import`, or `would-rebuild` action when applicable. A successful write or already-configured live setup adds missing `reports/` and `.check.lock` entries to the state directory's `.gitignore`. The CLI exits `1` when any result is `drifted`, `invalid`, or `no-brain`. [Gate setup implementation](../../core/ensure.mjs) · [CLI implementation](../../cli.mjs)

## Detection rules

The detector reads the checkout without executing the proposed gates. It recognizes TypeScript via `tsconfig.json` or a TypeScript dependency with a `typecheck` script, and uses a declared `lint` script when present. Python detection can propose flake8, Black, mypy, Ruff, or pytest from repository evidence. `go.mod` and `Cargo.toml` trigger checks and test proposals for Go and Rust, and a JavaScript `test` script produces a full-tier test gate. [Detector](../../core/detect.mjs) · [Detector tests](../../test/core.test.mjs) · [Setup tests](../../test/ensure.test.mjs)

SSSS verification scripts are recognized by an explicit verification name such as `ssss:validate`, or by the verification command they invoke, such as `ssss conformance --engine`. The detector excludes bare launchers and help or version invocations. A `plugin.json` triggers the fast `plugin-compliance` gate. If detection finds no gates, it proposes `conflict-markers`, a fast `grep-forbid` gate for unresolved merge conflict markers. [Detector](../../core/detect.mjs) · [Plugin validation](plugin-validation.md)

## Repository and registry coverage

- `ensure --repo <path>` can be repeated. `ensure --all [--active-days N]` adds active registered project brains and defaults to `30` days. If no repositories are selected, `ensure` uses the current repository. The active calculation uses the latest Git commit and excludes missing paths, folders without Git history, and checkouts with a `.git` file. Disabled registry entries are omitted. [CLI implementation](../../cli.mjs) · [Project registry reader](../../core/fleet.mjs)
- `coverage [--all | --here] [--active-days N] [--json]` defaults to registered projects. `--here` checks the current checkout. Coverage reports configuration state, gate IDs, and cached report state and age. Fleet output includes total and active counts plus the names of uncovered active projects. Configured coverage can coexist with a missing, stale, failed, or partial report. [CLI implementation](../../cli.mjs) · [Coverage implementation](../../core/coverage.mjs)
- `gate-status [--json]` returns a local summary for `startup check`. Its `outstanding` count flags missing or unusable gate lists and cached `failed`, `infrastructure`, or `unparsed-failure` results. The summary can have `ok: true` with outstanding work. [Plugin manifest](../../plugin.json) · [Coverage implementation](../../core/coverage.mjs) · [CLI implementation](../../cli.mjs)
