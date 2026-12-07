---
title: Source-bound quality repairs
description: Inspect a current gate failure, dispatch a scoped repair, and verify the resulting revision against the original gates.
type: guide
tags: [code-quality, repairs, verification, metaharness]
---

# Source-bound quality repairs

## Eligibility and dispatch

```sh
total-recall code-quality repair --repo <path> --json
total-recall code-quality repair --repo <path> --execute --json
total-recall code-quality repair --verify <case-id> --json
```

The checkout must be active and registered on the executing node, with a clean working tree. The cached report must be `failed` or `unparsed-failure`, finished within the last 30 minutes, and bound to the current clean revision with no tracked source timestamp changes. The report needs at least one failed, unskipped gate without a spawn error or timeout. Its configuration digest must match the checkout's current gate configuration. An inspection without `--execute` returns the existing case or an `eligible` result. [Repair implementation](../../core/fleet-repair.mjs) · [Report adapter](../../core/report-data.mjs) · [Eligibility tests](../../test/fleet-repair.test.mjs)

A case ID binds the checkout path, failing revision, and sorted failed gate IDs. `--execute` reserves the case, stores a copy of the original gate configuration, creates a Git worktree from the failing revision, and dispatches a bounded Codex job through Metaharness. The job is asked to commit the fix in the isolated worktree and preserve the gate configuration. It has no send or destructive permissions. A subsequent request for the same case returns the saved record. [Repair implementation](../../core/fleet-repair.mjs) · [Fleet stores](../../core/fleet-io.mjs)

## Independent verification

`repair --verify <case-id>` reads Metaharness job status. After a successful terminal result, it requires a clean repair worktree descended from the failing revision and an intact reserved gate configuration. It reruns the original tier using `code-quality-check` with the reserved configuration in a separate state directory. The case reaches `verified` only after a successful gate command and a fresh report on a new clean revision, with the original digest and every originally failing gate passing. The case records the verification exit, revision, and run ID. Verified worktree changes remain available for owner integration. [Repair implementation](../../core/fleet-repair.mjs) · [Verification tests](../../test/fleet-repair.test.mjs) · [Code Quality skill](../../skills/code-quality/SKILL.md)

## Automatic repair

`repair-watch --allow <path[,path]>` saves a list of up to 50 explicit absolute paths to active registered checkouts. `repair-watch --json` advances a pending case or checks the allow list for one eligible case. An empty allow list prevents new dispatches. The watcher tracks one pending case per collector, uses a ten-minute lock window, and spaces new attempts at least one hour apart. A reserved, unconfirmed, or dispatched case that remains unresolved for more than 15 minutes can require attention. With `--notify` the watcher escalates case failures or attention states through Operator Alerts. [Repair watcher](../../core/fleet-repair.mjs) · [CLI implementation](../../cli.mjs)

The global brain's private `config/code-quality/` directory holds `repair-queue.json`, case records in `repairs/`, isolated worktrees in `worktrees/`, and reserved state under `repair-gates/`. The manifest declares `repair-watch --notify --json` as a one-minute `selected-node` task. [Fleet stores](../../core/fleet-io.mjs) · [Plugin manifest](../../plugin.json)
