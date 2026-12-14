# GATE_COVERAGE — PRD

> **Project Prefix**: `GATE_COVERAGE`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude (Claude Code desktop session)
> **Date**: 2026-11-24
> **Based on audit**: GATE_COVERAGE_AUDIT.md (Complete, 42adfb2)

---

## Requirement

Every active repository has configured code-quality gates, SSSS and a Total Recall brain, and it stays that way: creating a repository sets them up, and a session started in a repository without gates is told so.

## Functional requirements

1. `code-quality ensure` sets up the gate list for one repository or for every registered active project brain. It never overwrites an existing list. It imports an unrecorded `config.json`, rebuilds a missing one from its record, and otherwise detects gates from the repository. (A-001, A-004, A-005, A-010)
2. `code-quality coverage` reports, for every registered project brain, whether gates are configured, whether the list is recorded, and how old the last report is. (A-002)
3. The plugin declares a `startup_check`, so `startup check` and `brief` report a repository with no gates. (A-002)
4. Detection finds `ssss` verification scripts by command, non-eslint lint scripts, Go, Rust and pytest, and gives a repository with nothing else a conflict-marker check. (A-003, A-004)
5. `total-recall init --project`, `new`, `brain ensure` and `plugin create` run the provisioning hook of every enabled plugin that declares one. (A-001, A-006)
6. `plugin create` also gives the new repository a project brain, so it is SSSS and Total Recall from the start. (A-006)
7. The gate list is tracked in git where the repository ignores `.agent/`. (A-005)
8. Code Quality exposes a versioned, read-only status operation for the current node's registered estate. It counts inventory and evidence gaps, lists active anomalies for authorized local use and reports an empty active scope as unobserved. Failed, stale, invalid and missing evidence remain distinguishable. The default receipt excludes private repository paths, repository names and raw report text. (A-022, FIN-17 and FIN-18)
9. Collect authenticated node summaries and plugin inventory through Mesh. Persist redacted current status and significant transitions with native SSSS. Track five-minute heartbeat gaps only for named expected nodes. Keep old, offline, unplaced and unsupported peers visible. Reuse Operator Alerts for outage escalation and verified return. (A-023, FIN-16 to FIN-18)
10. Open one repair case for a fresh software gate failure in an explicitly selected registered repository. Bound Metaharness to an isolated repair and independent gates. Record the dispatch receipt and keep the case open until a newer, clean report for the current revision has passed every originally failed gate. (A-023, FIN-19)
11. `code-quality plugin-check` compares the explicit release in a declared primary skill (the skill ID matches the plugin ID) with the manifest release. It reports the skill path and both versions in JSON and text and exits 1 on mismatch. Legacy primary skills without an explicit release still pass the version check. Independently versioned imports can retain their version under a distinct skill ID. All declared skill files still have to exist. (A-024, PLUGIN-SKILL-01)

## Acceptance

- Unit tests prove each of 1 to 6, including that an existing list is never changed.
- Every active repository has a valid gate list, confirmed by `code-quality coverage --json` after the rollout.
- Fast gates are run where dependencies are present. Every result is reported from the saved report.
- Repositories that could not be covered are listed with the reason.
- The status operation succeeds with a readable degraded receipt. An unavailable inventory exits nonzero. Exercise both JSON output and the private findings view.
- The real CLI accepts matching releases in both supported frontmatter locations, rejects stale releases, and still rejects a missing declared skill. The owner regression covers legacy and independent versions.

## Out of scope

Copying skills out of repositories; shrinking plugin dependencies (A-008); changing the disk-cleanup job (A-007).

## CQ-LOCAL-FULL — A predictable full gate

`total-recall code-quality run --tier full` must run the complete configured suite on the configured test machine. Host choice and tier selection must be independently observable. The launch-facing word for the complete suite is `full`. Preserve enforcement of a configured sanctioned host and keep existing projects' test gates active during migration.

Existing `remote` gate declarations remain valid and participate in `full`. Explicit `fast` and single-gate selections continue to disclose skipped coverage. A historical report with omitted gates keeps that coverage evidence. A full run on a different host from the configured node must fail before running gates.

The terminal full command must allow the configured suite to finish within the host's terminal execution allowance. Keep the existing limits for composed and API runs.
## Gate procedure ownership

Use focused checks for routine changes. Obtain explicit operator approval before any full test suite, whether it is the first release check or a rerun. Reuse an applicable passing receipt when the clean revision, gate configuration and execution host match.

The Code Quality skill teaches agents to run a finite background gate on the sanctioned machine, respect the existing lock, join the run and verify the verdict against current source before using it. The Core capsule can defer this procedure to the owning skill.

## Monitored full suites — 2026-12-04

This replaces the approval requirement under "Gate procedure ownership". Agents start full suites and full gates without asking Greg. The runner guarantees the monitoring:

- It counts itself as Metaharness managed load while it runs.
- It stops a gate that produces no output for the stall window (default 300 seconds, configurable as `stallSeconds` globally or per gate) and records `stalled`.
- It samples the one-minute load per core while a gate runs. When the load that the gate's own process tree does not account for stays above the overload limit (default 2.0 per core, `monitor.maxLoadPerCore`) for the configured sustained window (default 120 seconds, `monitor.overloadSeconds`), it stops the gate and records `overloaded`.
- Load the gate's own children create is excluded, because a full suite raises host load by design and judging the raw host figure stops the gate being measured (2026-12-07: `test: host load 3.20 per core stayed above 2 for 120s; stopping it as overloaded`). A gate whose own tree still drives the host past `monitor.maxHostLoadPerCore` (default `max(8, maxLoadPerCore × 4)`) is stopped anyway, so the runaway protection survives.
- A stalled or overloaded gate is an infrastructure failure: exit 2, never a pass. The report names the reason and `overloadCause`.

The agent still starts the run in the background on the sanctioned node, joins it and reads the real report and exit status. Reuse an applicable passing receipt when the clean revision, gate configuration and host match.
## CLI help in a fresh home

Both `--help` and `-h` must describe the namespace and affected commands before fetching repository state, preparing a snapshot, or invoking the host config handler. Existing non-help behavior must continue through the same handlers.

Snapshot inventory must accept a single valid npm pack inventory in either the array or package-keyed object format. It must fail before preparing a transfer if the inventory is malformed.
