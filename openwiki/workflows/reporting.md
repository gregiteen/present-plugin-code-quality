---
title: Saved reports and run receipts
description: Read saved gate output, establish freshness and coverage, and match a run to its durable receipt.
type: reference
tags: [code-quality, reports, receipts, verification]
---

# Saved reports and run receipts

## Commands

The report commands read saved evidence and start no checks. Use the view appropriate to the evidence you need. [CLI implementation](../../cli.mjs) · [Report reader](../../core/report.mjs) · [Report adapter](../../core/report-data.mjs)

| Command after `total-recall code-quality` | Output |
| --- | --- |
| `report` or `report worst [skip]` | Files ranked by findings count, four files per page. |
| `report type` | Findings grouped by code. |
| `report file <pattern>` | Findings whose file path contains the supplied string. |
| `report count` | Findings counts by gate and by code. |
| `report raw [<check-id>]` | Saved raw output, optionally filtered to a gate section. |
| `report --json` or `report json` | Structured report, including verdict, coverage, gate rows, and up to 200 findings. |
| `report --review-diagnostics [--json]` | Cached failed-gate rows and finding diagnostics, including a suggested fix when available. |
| `report --runs [--json]` | JSON object with `runs` containing up to 20 recent private run receipts. |

## Persisted evidence

The state directory's `reports/latest.json` is atomically replaced when a run writes results. The runner also writes `reports/latest.txt` with the raw output grouped by gate. The report includes the run ID, tier, executing host, tested Git revision, start and finish times, `ranChecks`, `skippedChecks`, the SHA-256 `configDigest` of the configuration read at launch, and `cleanSource`. `cleanSource` requires clean Git status at both ends of the run and the same HEAD at both points. The runner appends a receipt to `reports/gate-runs.jsonl` and logs the receipt through the host. The receipt stores the digest as `configuration` and includes the run exit status and failure counts. [Gate runner](../../core/check.mjs) · [Evidence stores](../../core/fleet-io.mjs)

Monitor stops appear in `latest.json` as `stalled` or `overloaded` on the command gate row, along with `overloadCause` (`foreign-load` when load belonging to something other than the gate tripped the contention limit, `host-ceiling` when the gate's own tree reached the host-survival ceiling), `peakLoadPerCore`, `peakForeignLoadPerCore`, and the report-level `monitor` settings and `infrastructureFailure` flag. The recent run receipt includes `stoppedGates` with IDs and reasons. The projected `report --json` gate rows omit those monitor fields and compute status from their existing failure and finding checks. A monitor-stopped run can therefore display as `unparsed-failure` or `failed` in that view. A dependency readiness failure can produce `zero-scope` there when no gates ran. [Gate runner](../../core/check.mjs) · [Report adapter](../../core/report-data.mjs) · [CLI implementation](../../cli.mjs)

## Verify the result

The report adapter requires the report's canonical repository root to match the caller's repository or worktree. It compares `gitHead` with the caller's current HEAD and checks modification times of tracked source files with supported extensions against `startedAt`. Older `remote` tier labels display as `full`, with the original skipped-gate coverage retained. Consult `reasons` as well as `status`, since a severe failure verdict can coexist with stale evidence or skipped gates. [Report adapter](../../core/report-data.mjs) · [Report binding tests](../../test/report-binding.test.mjs)

The one-shot runner exits `0` when all selected gates pass with no blocking findings, `1` for tool failures with parseable results or blocking findings, and `2` for infrastructure failures or opaque tool failures. Protected locks exit `3` before a run. The cached report view independently exits `0` for `clean` and `1` for non-clean evidence, including `missing`, `foreign`, `stale`, and `partial`. Invalid combinations of structured report modes exit `2`. A successful `fast` run can leave a `partial` report when checks were skipped. [Gate runner](../../core/check.mjs) · [Report reader](../../core/report.mjs) · [Report adapter](../../core/report-data.mjs)
