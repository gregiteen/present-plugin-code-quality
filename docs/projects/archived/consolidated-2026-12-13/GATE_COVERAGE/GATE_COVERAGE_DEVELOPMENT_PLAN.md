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
2. Implement Code Quality's compatibility behavior through the shared runner, report and documented entry points. Record the Core config, bundled plugin sync and release instructions that require a separate Core change.
3. On the Mac mini, verify that the public full command starts all configured checks locally and records the exact revision, host and suite outcome. Verify the legacy gate spelling and invocation, old partial report evidence and an explicit sanctioned-node mismatch. Run the owner gates in the existing checkout and record their exit status.

### Core release handoff

- Core commit `6de2ec7f` put its Vitest gate under `full`, kept `npm test` and the 1,800-second timeout, and updated `README.md`. Core's `code-quality config validate` still detects drift from `system/skills/code-quality.md`. In Core, write the approved tracked `checks` array using `total-recall code-quality config set checks '<approved checks array JSON>'`, then verify validation. Bind the sanctioned Mini in private configuration using `remoteNode` or the existing `TR_CODE_QUALITY_NODE` override.
- Update the pre-release push checklist to invoke `total-recall code-quality run --tier full` on the Mini. Core's `scripts/code-quality-gate.mjs` currently selects fast in both branches. If the release uses that wrapper, require `full` in its release path and run it directly when already on the sanctioned node. For off-host invocation, retain Mesh routing, the snapshot path and the source-identity comparison before running gates.
- Sync the approved Code Quality owner into Core's bundled scaffold with `npm run sync:scaffold-plugins -- --plugin code-quality --source ../tr-plugin-code-quality`. This updates the bundled plugin and `scripts/scaffold-plugins.json` together. Verify the bundle and the release gate on Core's actual candidate. Regenerate installed standalone command metadata during normal plugin registration so its help reflects the owner manifest.

- Verify the terminal execution allowance passes manifest validation. Rerun the Core suite through the public full command to test the path that previously timed out.
## Gate procedure ownership

- [x] Save the operator approval and focused-check workflow through Skill Manager, check live readback and replace the older Core-scoped direction.

- [x] Compare the legacy direction with the current CLI, runner and report reader. Apply the reviewed update through Skill Manager and verify its new revision, rejection of a stale request, and plugin conformance.

## Monitored full suites — 2026-12-04

- [x] Add stall and sustained-overload stopping to `runCheck`, with report fields and exit 2.
- [x] Keep `registerManagedLoad()` so a gate counts as Metaharness managed load.
- [x] Add focused tests in `test/core.test.mjs`: a silent gate is stopped as stalled; an overload limit of 0 stops a gate as overloaded; a gate that keeps printing passes.
- [x] Replace the approval paragraph in the canonical skill through Skill Manager, and in `skills/code-quality/SKILL.md`.
- [x] Run the full gate on the Mac mini (monitored by the runner itself) and record the receipt: `3dd72346`.

## Load attribution — 2026-12-07

- [x] Prove the defect from the source: the sampler compared `os.loadavg()[0] / os.cpus().length` with `monitor.maxLoadPerCore`, and `os.loadavg()` is host-wide, so the gate's own children counted against the gate.
- [x] Add `core/load.mjs`: read the gate's process group, count the processes in load-average states, and subtract them, leaving `foreignPerCore`.
- [x] Judge `monitor.maxLoadPerCore` on foreign load, and add the `monitor.maxHostLoadPerCore` host-survival ceiling so a gate's own runaway tree is still stopped.
- [x] Add `test/load.test.mjs` and monitor cases in `test/core.test.mjs` for the three behaviours: own-tree load does not stop, foreign load still stops, a silent gate still stops as stalled — plus the ceiling case and startup validation.
- [x] Verify the new tests fail against the restored defect (mutation run) before trusting them.
- [x] Run `npm test` and the full gate through the repo's own runner on the Mac mini.
## CLI help in a fresh home

Reproduce the seven cases, add the early help paths, then verify both flags with no project brain. Run the owner checks on the Mac mini and verify the aligned Core projection.

Verify the inventory normalization with both formats and an invalid inventory. Rerun the existing real npm pack fixture and the owner suite.
