---
type: architecture
title: Fleet Status, Heartbeats and Automatic Repair
description: How the plugin samples quality on each Mesh node, records heartbeat transitions, and dispatches and verifies bounded repairs of failing gates.
tags: [fleet, mesh, heartbeat, repair, metaharness]
---

## Overview

Four verbs form the fleet layer: `fleet-report`, `fleet-watch`, `repair` and `repair-watch` ([cli.mjs:191-244](../../cli.mjs)). [plugin.json](../../plugin.json) schedules `fleet-watch --notify --json` and `repair-watch --notify --json` (both `* * * * *`, placement `selected-node`). Their state lives in the global brain under `config/code-quality/` ([core/fleet-io.mjs](../../core/fleet-io.mjs), `globalFleetStores`): `fleet.json`, `fleet-events.jsonl`, `repair-queue.json`, `repairs/<id>.json`, plus the directories `worktrees/` and `repair-gates/`.

## Node sample

`total-recall code-quality status --inventory [--probe] --json` returns a `code-quality.node-sample/v1` ([core/fleet-observations.mjs](../../core/fleet-observations.mjs), `sampleNode`): the node's `fleetStatus()` (see [Gate coverage and setup](coverage-and-setup.md)) plus a plugin inventory from `plugin-manager list --json`. Per plugin it records `id`, `version`, `presence` (`installed`/`invalid`), whether a read-only status operation is declared (`manifest.status.command`, else `status`, `health` or `gate-status`) and `runtime`. With `--probe`, up to six declared status operations run at once with a 3.5 s timeout and set `runtime` to `responded`, `failed` (with reason `timeout`, `nonzero`, `unavailable` or `negative-result`) or `unobserved`.

`validateSample` rejects samples that are over 5 minutes old or in the future, have the wrong schema/scope/plugin, or have inconsistent counts. Plugin `runtime` is reset to `unobserved` unless the sample says it was probed and the plugin declares a status operation.

## `fleet-watch`

`total-recall code-quality fleet-watch [--expect <host[,host]>] [--notify] [--dry-run] [--json]`.

1. `collectMesh` lists nodes with `mesh nodes --json` and requires the self node online. Nodes that are vault-only or have invalid hostnames are dropped; at most 100 nodes, six queried at a time. A peer is queried with `mesh exec <node> --timeout 16 total-recall code-quality status --inventory --json` (`--timeout 50` plus `--probe` on a probing run). Each node's `transport` is `observed`, `offline`, `no-access`, `unreachable`, `unsupported` (peer lacks the `status` subcommand) or `invalid-sample`.
2. Plugin probes run at most every 15 minutes (`PROBE_INTERVAL`) and never in `--dry-run`; between probes earlier results are carried forward and become `stale` after 30 minutes.
3. `reconcileFleet` compares with the prior `fleet.json`. `--expect` names hosts that must report; missing ones get transport `not-enrolled`. For expected nodes the `heartbeat` is `current`, `waiting`, or `missing` (no fresh sample for 5 minutes, `AGE_LIMIT`); unexpected nodes are `unobserved`. A replayed (not newer) sample becomes transport `stale-sample`.
4. Changes append events to `fleet-events.jsonl` (idempotent by event id). Transitions to `missing` and back (`recovered`) with `--notify` send `total-recall alerts send --severity high|info --source code-quality --no-respond`; an event stays pending until an alert is `accepted` or `duplicate`. `--dry-run` writes nothing.

`fleet-report [--json]` reads the stored fleet without collecting. If it is over 5 minutes old, current nodes are shown as `collector-stale`.

## `repair`

`total-recall code-quality repair [--repo <path> [--execute] | --verify <case-id>] [--json]` ([core/fleet-repair.mjs](../../core/fleet-repair.mjs)). Exactly one of `--repo` or `--verify` is required.

**Eligibility** (`--repo`, without `--execute`, reports an `eligible` case): the repository must be an active registered project on this node with a clean checkout; the report must be `failed` or `unparsed-failure`, recorded on the current `HEAD` with a clean source, finished within 30 minutes, tier `fast`/`full`/`remote`, with safe gate ids and at least one failed gate that did not time out or fail to spawn; and the report's `configDigest` must match the current `config.json`. The case id is the first 24 hex characters of a SHA-256 over repository, revision and failing gates.

**Execute** (`--execute`): reserves the case, stores a copy of the gate configuration in `repair-gates/<id>/config.json`, creates a worktree `worktrees/<id>` on branch `codex/quality-<id>` at the failing revision, then dispatches a Metaharness job (`meta-harness dispatch --stdin --background --max-turns 20 --max-tokens 24000`) with read and write permission but no send or destructive permission, an 480 s `timeoutMs`, and a task that forbids pushing, deploying, credential changes, spending and touching other checkouts. States: `reserved`, `worktree-failed`, `dispatched`, `dispatch-unconfirmed`.

**Verify** (`--verify <case-id>`): polls the job with `meta-harness watch`; terminal failures (`failed`, `cancelled`, `interrupted`) set `repair-failed`. When the job is done it requires a clean worktree, the unchanged reserved gate configuration, and that the original revision is an ancestor of the worktree `HEAD`, then runs `code-quality-check --repo <worktree> --tier <original tier>` with `TR_CODE_QUALITY_STATE` pointing at the reserved copy (480 s). The case is `verified` only if the new report is `clean` or `partial` on a new revision, with a clean source, the same configuration digest, a start time after the case opened, and every originally failing gate now passing; otherwise `verification-failed`. The CLI exits 1 for `*-failed` states and `dispatch-unconfirmed`.

## `repair-watch`

`total-recall code-quality repair-watch [--allow <path[,path]>] [--notify] [--json]` is the scheduled driver. `--allow` records up to 50 absolute paths, each of which must be an active registered checkout; with no allow list and no pending case it reports `unconfigured`. Otherwise it keeps one pending case per collector (`busy` while a 10-minute lock is held), verifies a pending case, and starts at most one new attempt per hour (`cooldown`). A case still `reserved`, `dispatched` or `dispatch-unconfirmed` after 15 minutes becomes `attention-required`. With `--notify`, `attention-required`, `repair-failed`, `verification-failed` and `worktree-failed` send one high-severity `alerts send` per case and status.

## Tests

[test/fleet-status.test.mjs](../../test/fleet-status.test.mjs), [test/fleet-observations.test.mjs](../../test/fleet-observations.test.mjs) and [test/fleet-repair.test.mjs](../../test/fleet-repair.test.mjs).
