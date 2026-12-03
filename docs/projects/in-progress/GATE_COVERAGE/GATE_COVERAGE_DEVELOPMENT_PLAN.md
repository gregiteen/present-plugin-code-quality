# GATE_COVERAGE — Development Plan

> **Project Prefix**: `GATE_COVERAGE`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude (Claude Code desktop session)
> **Date**: 2026-11-24
> **Based on audit**: GATE_COVERAGE_AUDIT.md (Complete, 42adfb2)

---

1. Detection (A-003, A-004): `core/detect.mjs`.
2. `core/ensure.mjs`, `core/coverage.mjs`, `core/provision.mjs`; CLI verbs `ensure`, `coverage`, `gate-status`; manifest entries and `startup_check`. Version 0.4.0.
3. Core: `src/core/project-provisioning.mjs`; calls from `init.mjs`, `brain.mjs` (ensure) and `plugin/create.mjs`; specs.
4. Sync the bundled copy of this plugin into core's scaffold.
5. Install the new plugin version on this machine.
6. Install Total Recall and SSSS where an active repository lacks them.
7. Run `code-quality ensure` across active registered repositories.
8. Run gates where dependencies exist; read the reports.
9. Commit, update the tracker, report.

## Node-local fleet status (A-022)

1. Reuse the coverage adapter and report state to expose a versioned summary and explicit local findings.
2. Declare the read operation, ship the matching Code Quality skill and expose it as an SSSS page block.
3. On the Mac mini, verify current registered evidence, degraded and missing states, privacy of the default payload and the existing owner gates. Keep master acceptance open for the authenticated global projection and repair loop.

## Mesh collection and repair (A-023)

1. Add a compact node census, authenticated collector and SSSS readback. Observe an unsupported peer, a stale heartbeat and a return without reclassifying cached evidence as current.
2. Declare selected-node placement. Deliver heartbeat changes with stable Operator Alerts IDs and use the collector receipt for state reconciliation.
3. Validate an observed, clean-worktree gate failure and reserve its repair record. Use Metaharness to repair in an isolated branch, then use Code Quality to run the original gate configuration independently. Confirm closure is refused until fresh evidence covers the resulting revision and original failed gates.
4. Run the owner gates and the real Mesh collection on the Mac mini. Record the installed peer versions, scheduled observation and managed repair outcome independently.

## Verified pilot and remaining rollout

The local collector and repair watcher both ran under Automations on the Mac mini. The repair watcher has an empty authorization list. Music Generator passed at the current revision, so its old failure did not justify dispatch. The owner release check remains blocked by the Total Recall shell search hook. After release, verify current receipts from the cloud and laptop, place the collector on the designated global node and exercise live alert delivery and one qualified repair.

## Primary skill release check (PLUGIN-SKILL-01)

1. Capture the 0.4.2 failure to reject an older primary skill through the actual Total Recall CLI with an isolated runtime plugin path. Add a regression that fails on that implementation.
2. Read the primary skill through the existing host parser and report a mismatch through the existing finding structure. Keep other reference validation and document legacy and imported skill behavior in the owner skill.
3. Bump the owner patch release in `plugin.json`, `package.json`, the root package-lock entries and the primary skill.
4. Rerun the real CLI matrix and join the owner suite on the Mac mini. Record outcomes in the tracker and leave commit recording to Metaharness. The installed link remains on 0.4.2 during verification.

## CQ-LOCAL-FULL — Remove the old tier from launch instructions

1. Audit the schema, selector, public CLI, installed skill and callers of the old tier.
2. Implement and test Code Quality's compatibility behavior. Migrate the Core gate configuration and release instructions to `full`.
3. On the Mac mini, verify that the public full command starts all configured checks locally and records the exact revision, host and suite outcome. Verify an existing older project gate still runs and an explicitly sanctioned-node mismatch remains enforced.
