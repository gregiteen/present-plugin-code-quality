---
title: Testing workflow
description: Run this checkout's configured gates on the test host and verify the saved evidence.
type: guide
tags: [code-quality, testing, verification]
---

# Testing workflow

## Running this repository's gates

At the documented revision, the tracked gate list contains `ssss-validate` (`npm run validate`) and `plugin-compliance` (`total-recall code-quality plugin-check`) at tier `fast`, plus `test` (`npm run test`) at tier `full`. `validate` runs `ssss conformance --engine`, and `test` runs `node --test test/*.test.mjs`. [Tracked gate configuration](../../.agent/skills/code-quality/config.json) · [Package scripts](../../package.json)

The repository workflow runs the full tier in place on the configured test host. Start the one-shot command in the background, join the process, and record its exit status. The published skill calls for focused tests during development. Run a needed full suite through the monitored runner without requesting operator approval. A matching full receipt carries the clean revision, gate configuration digest, host, and coverage. [Repository README](../../README.md) · [Code Quality skill](../../skills/code-quality/SKILL.md) · [Gate runner](../../core/check.mjs)

```sh
total-recall code-quality run --tier full
total-recall code-quality report --json
total-recall code-quality report --runs --json
total-recall code-quality report raw test
```

Check that the latest report and the receipt identify the same `runId`, the intended Git revision and host, tier `full`, and zero skipped checks. For a monitor stop, use the run's stderr, the `stoppedGates` receipt, or the saved JSON file. See [Saved reports and run receipts](reporting.md) for the difference between a runner exit and a cached report verdict. [Gate runner](../../core/check.mjs) · [CLI implementation](../../cli.mjs)

## Snapshot for a separate test node

`total-recall code-quality snapshot --dry-run --json` lists the proposed transfer count and warnings without resolving a destination or copying files. To transfer, use `snapshot --node <name>` with recorded Mesh access or `snapshot --host <user@host> [--port N] [--identity <file>]`. The destination is `~/tr-checks/<name>/`, where `--name` defaults to the repository basename and the UTC date. The transfer preserves source timestamps, writes `source.sha256`, and uses `rsync --delete` with `node_modules` excluded. `--install` requests `npm ci --include=dev --no-audit --no-fund` at the destination. This command copies source and can install dependencies. Gate execution is a separate invocation. [Snapshot command](../../commands/snapshot.mjs) · [Snapshot tests](../../test/snapshot.test.mjs)

## What the repository tests exercise

- Gate execution, dependency preparation, full-tier and host selection, locking, forbidden patterns, and stall and overload stops. [Core tests](../../test/core.test.mjs) · [Dependency tests](../../test/dependencies.test.mjs)
- Checkout state isolation, report repository binding, legacy tiers, and revision freshness. [State tests](../../test/state.test.mjs) · [Report tests](../../test/report-binding.test.mjs)
- Gate provisioning, detector results, and plugin manifest, skill and UI validation. [Setup tests](../../test/ensure.test.mjs) · [Plugin validation tests](../../test/plugin-check.test.mjs) · [UI chunk tests](../../test/chunks.test.mjs)
- Node anomaly counts, Mesh sample and heartbeat transitions, and source-bound repair eligibility and verification. [Node status tests](../../test/fleet-status.test.mjs) · [Mesh collection tests](../../test/fleet-observations.test.mjs) · [Repair tests](../../test/fleet-repair.test.mjs)
