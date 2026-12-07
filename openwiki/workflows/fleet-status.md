---
title: Fleet quality status and Mesh collection
description: Inspect node-local quality evidence and read the collector's saved Mesh observations and heartbeat transitions.
type: reference
tags: [code-quality, fleet, mesh, status]
---

# Fleet quality status and Mesh collection

## Node-local status

`total-recall code-quality status --json` returns a `code-quality.fleet-status/v1` receipt with `scope: node-local`, a timestamp, and counts for registered, active and affected repositories and missing paths. The default active window is `30` days. `--findings` includes private project names, gate configuration state and report evidence such as verdict, revision and skipped count. Status reads cached reports and starts no gates. [CLI implementation](../../cli.mjs) · [Node status](../../core/fleet-status.mjs) · [Project registry reader](../../core/fleet.mjs)

Anomalies for active projects include `gates-uncovered`, `report-missing`, `report-unverified`, `report-stale`, `report-partial`, and `gate-failure`. A project may have more than one anomaly, including a failure at a stale revision. The receipt is `unobserved` when the active scope is empty, `degraded` when active projects are affected or paths are missing, and otherwise `healthy`. A degraded status is data and can be returned with a successful command exit. [Node status](../../core/fleet-status.mjs) · [Status tests](../../test/fleet-status.test.mjs) · [CLI implementation](../../cli.mjs)

`status --inventory [--probe] --json` emits a `code-quality.node-sample/v1` receipt. It includes aggregate quality data and Plugin Manager inventory, without the private `--findings` rows. `--probe` calls only eligible declared read-only status commands, classifying responses as `responded`, `failed`, or `unobserved`. `--findings` and `--inventory` are mutually exclusive. [CLI implementation](../../cli.mjs) · [Mesh sample](../../core/fleet-observations.mjs)

## Collector and report

```sh
total-recall code-quality fleet-watch --dry-run --json
total-recall code-quality fleet-watch --expect <host[,host]> --notify --json
total-recall code-quality fleet-report --json
```

`fleet-watch` reads the authenticated Mesh node inventory. It samples the local node and uses `mesh exec` to request inventory from accessible online peers. The collector validates peer identity, receipt age, count consistency, and plugin rows. Transport states include `observed`, `offline`, `no-access`, `unreachable`, `unsupported`, `invalid-sample`, `not-enrolled`, and `stale-sample`. Failed or replayed observations can retain the last sample with its original timestamp. Stored plugin probes can become `stale` after two 15-minute probe intervals. [Mesh collection](../../core/fleet-observations.mjs) · [Mesh collection tests](../../test/fleet-observations.test.mjs)

A live collector probes runtime status on the first collection and at intervals of at least 15 minutes. `--dry-run` collects inventory and computes the proposed result without probing individual plugin operations, saving the fleet projection, or sending alerts. Live collection writes `fleet.json` and appends transitions to `fleet-events.jsonl` under the global brain's private `config/code-quality/` directory. `fleet-report` reads the saved `code-quality.mesh-fleet/v1` projection and labels previously current heartbeats `collector-stale` when the projection is at least five minutes old. [Mesh collection](../../core/fleet-observations.mjs) · [Fleet stores](../../core/fleet-io.mjs)

## Expected heartbeats

`--expect <host[,host]>` replaces the expected host list. Omit it to reuse the saved list. Names must correspond to Mesh observations or previously expected hosts. After five minutes without a fresh observation, an expected host enters `missing`. A verified later observation closes the incident as `recovered`. `--notify` sends the transitions through Operator Alerts, using severity `high` for missing and `info` for recovery. Alert calls use `--no-respond` and an event ID. Transitions stay pending when delivery is deferred or lacks an accepted or duplicate result. [Fleet reconciliation](../../core/fleet-observations.mjs) · [Heartbeat tests](../../test/fleet-observations.test.mjs)

The manifest declares `fleet-watch --notify --json` as a one-minute `selected-node` task. The published skill directs operators to place it through Total Recall Automations. [Plugin manifest](../../plugin.json) · [Code Quality skill](../../skills/code-quality/SKILL.md)
