---
type: architecture
title: Gate Coverage and Setup
description: How the plugin gives repositories a gate list, measures coverage across registered projects, reports node quality status and validates the plugin itself.
tags: [coverage, ensure, status, plugin-check, provisioning]
---

## Overview

These modules read or create the per-repository gate list; none of them runs a gate. Sources: [core/ensure.mjs](../../core/ensure.mjs), [core/coverage.mjs](../../core/coverage.mjs), [core/fleet.mjs](../../core/fleet.mjs), [core/fleet-status.mjs](../../core/fleet-status.mjs), [core/provision.mjs](../../core/provision.mjs), [core/plugin-check.mjs](../../core/plugin-check.mjs), [core/detect.mjs](../../core/detect.mjs) and the verbs in [cli.mjs](../../cli.mjs).

## `ensure`: give a repository gates

`total-recall code-quality ensure [--repo <path>]… [--all [--active-days N]] [--dry-run] [--json]`. With no `--repo` and no `--all` it acts on the current repository. `--all` covers registered, switched-on project brains whose last commit is within `--active-days` (default `DEFAULT_ACTIVE_DAYS` = 30); inactive ones are listed as skipped with a reason (`worktree`, `missing path`, `no git history`, or `no commit for N days`). `--active-days` must be a whole number, otherwise exit 2. It exits 1 if any result is `drifted`, `invalid` or `no-brain`.

`ensureGates` records the list as a `skill_config` document in the project vault; `.agent/skills/code-quality/config.json` is its projection. It never overwrites an existing list. States and actions:

| State | Meaning | Action |
| --- | --- | --- |
| `configured` | record and `config.json` agree | `none` (or `created`/`imported`/`rebuilt` after a change) |
| `unrecorded` | `config.json` with no record | `imported` (`would-import` on dry run) |
| `unprojected` | record with no `config.json` | `rebuilt` (`would-rebuild`) |
| `missing` | neither exists | detected by `core/detect.mjs` and recorded, `created` (`would-create`) |
| `drifted` | both exist and differ | reported only; fix with `total-recall code-quality config rebuild` |
| `invalid` | unreadable or breaks the schema, or the skill directory is a symlink | reported only |
| `no-brain` | no `.agent/skills/total-recall/SKILL.md` in the repository | reported; run `total-recall brain ensure <repo>` |

`NEEDS_ENSURE` = `missing`, `unrecorded`, `unprojected`; `NEEDS_ATTENTION` = `drifted`, `invalid`, `no-brain`. A configured repository also gets a `.gitignore` in its state folder listing `reports/` and `.check.lock`.

`core/provision.mjs` exposes `provisionProject`, registered as `runtime.modules["project-provision"]` in [plugin.json](../../plugin.json); the host calls it when a project brain is created or ensured so a new repository gets gates from the start.

## `coverage`

`total-recall code-quality coverage [--all | --here] [--active-days N] [--json]`. The default (and `--all`) is the fleet view over registered projects; `--here` covers only the current repository. Per project it reports the ensure state, the gate ids, and `reportState`: last report status, `ageDays`, blocking count, tested and current revision, files changed since the run, and skipped-gate count. The text view prints `ok`, `idle` or `MISS` per project and a summary of active repositories without gates. `reportState` uses the same `buildReportView` as the report (see [Plugin core](plugin-core.md)), so a stale report is not shown as clean.

`registeredProjects` reads the host's brain registry and git commit times only; it holds no repository list of its own. A project is `active` when it has git history, is not a linked worktree (`.git` is a file), and its last commit is newer than `activeDays`.

## `gate-status`

`gate-status [--json]` is the plugin's `startup_check` (10 s timeout). It always returns `ok: true` and reports `outstanding` > 0 when the repository has no gates, has a `drifted`/`invalid` list, or the last run is `failed`, `infrastructure` or `unparsed-failure`. A repository without a project brain or without `.git` reports nothing outstanding. If the check itself throws, it prints "gate status unavailable: …".

## `status`

`total-recall code-quality status [--findings | --inventory [--probe]] [--json]` (`--findings` and `--inventory` are mutually exclusive; `--probe` needs `--inventory`; anything else exits 2).

Without `--inventory`, `fleetStatus` returns a `code-quality.fleet-status/v1` document with `scope: node-local`: `counts` (`registered`, `active`, `affected`, `missingPaths`) and `anomalies`, evaluated only for active projects:

- `gates-uncovered`, `report-missing`, `report-unverified` (verdict unknown, no full revisions, or a future/invalid time), `report-stale` (stale verdict, tested revision differs from current, or files changed since the run), `report-partial` (partial verdict or skipped gates), `gate-failure` (`failed`, `unparsed-failure`, `infrastructure`).

Overall `status` is `healthy`, `degraded` (any affected project or missing path) or `unobserved` (no active projects). `--findings` adds per-project details; `--inventory` prints the node sample used by [Fleet and repair](fleet-and-repair.md).

## `plugin-check`

`total-recall code-quality plugin-check [--json]` validates the plugin in the **current directory** and exits 1 on a problem ([core/plugin-check.mjs](../../core/plugin-check.mjs)). It checks that:

- `plugin.json` parses and passes the host's `validatePluginManifest`;
- every file the manifest names exists inside the repository (cli handler, compile generator, design tokens, capability entry, logo, `runtime.modules`, `runtime.routers`, UI element modules, skill paths, command handlers);
- the primary skill's frontmatter version (`metadata.version`, else `version`) equals the `plugin.json` version;
- `package.json` `version` equals the `plugin.json` version;
- every `ui/chunks/*.md` passes the host's `validateUiChunkFile`.

Findings print as `file:1: error: message`, which the runner's generic parser reads, so the check can be a gate. See [test/plugin-check.test.mjs](../../test/plugin-check.test.mjs).
