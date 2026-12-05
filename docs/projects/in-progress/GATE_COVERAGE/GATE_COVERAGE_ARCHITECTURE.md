# GATE_COVERAGE — Architecture

> **Project Prefix**: `GATE_COVERAGE`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude (Claude Code desktop session)
> **Date**: 2026-11-24
> **Based on audit**: GATE_COVERAGE_AUDIT.md (Complete, 42adfb2)

---

## Ownership

| Piece | Owner |
| --- | --- |
| Gate detection, `ensure`, `coverage`, startup check, provisioning of gates | this plugin |
| Generic hook: run `runtime.modules.project-provision` of every enabled plugin after a brain is created | Total Recall core |
| Records | `skill_config` SSSS document, written through the host's `skill-config` module |

## The hook

### Fleet status receipt

The Code Quality owner projects its existing registered-project coverage and cached gate reports into a node-local `code-quality.fleet-status/v1` receipt. The receipt reports observation time, inventory scope, health, counts and distinct anomaly kinds. The explicit private findings view includes project label, configuration state, report time, verdict and stored/current revisions. No gate, state write or network call is scheduled. Existing report and startup contracts keep their current behavior. Authenticated Mesh delivery and durable cross-node SSSS projection belong to the shared receipt pipeline under FIN-18.

The collector uses registered node identity and the existing authenticated Mesh command to request only a fixed data operation. The collector projects recognized IDs, versioned numeric counts and explicit coverage statuses. Plugin inventory and plugin-reported runtime status carry separate evidence. The selected Automations runner keeps one current projection and a transition ledger in its global brain's private Plugin State Store. Expected nodes are configured on that collector. An outage or recovery keeps a stable Operator Alerts event identity. Alerts send no agent for the transport failure.

Repository repair is local to the sanctioned verification node. The project registry and a current gate report from clean source establish target and failure. The case reserves the source revision and gate configuration digest before dispatch. The repair watcher advances one explicitly authorized repository case at a time. Metaharness dispatches the repair to an isolated branch. Code Quality runs the original tier independently from the reserved gate configuration. It verifies Git ancestry, a new clean revision and each originally failed gate. Capture aborts, failed checks and uncertain launch outcomes in the case.

The checker assigns each gate run a unique ID and correlates the cached report, private SSSS run ledger and native structured system log. The repair case retains the source and verification run IDs. Report readers keep existing gate exit semantics.

A plugin declares `runtime.modules["project-provision"]`, an ES module exporting `provisionProject({ projectRoot, dryRun })` that returns `{ ok, summary, ... }`. Core's `src/core/project-provisioning.mjs` runs each enabled plugin's hook in turn and reports the results. One failing hook never stops the others. Core knows nothing about gates.

Callers: `init --project` (so `new` inherits it), `brain ensure`, and `plugin create`.

## States of a gate list

| State | Meaning | `ensure` does |
| --- | --- | --- |
| `configured` | record and `config.json` agree | nothing |
| `unrecorded` | `config.json` exists, no record | imports it |
| `unprojected` | record exists, no `config.json` | rebuilds it |
| `drifted` | both exist and differ | reports it, changes nothing |
| `invalid` | does not satisfy the contract | reports it, changes nothing |
| `missing` | neither exists | detects and records |
| `no-brain` | no project brain | reports it |

## Fleet

`ensure --all` and `coverage` read the registered project list from the global brain, and the host's brain on/off toggles. Activity comes from git commit time, never from names or paths.

## Boundary

`ensure` writes only `.agent/skills/code-quality/config.json`, its `.gitignore` (reports and locks) and the project vault record. It does not run any gate.

## Primary skill release validation (A-024)

Code Quality checks the manifest-declared skill file after the existing referenced-file checks. It uses the Total Recall host's safe plugin file resolver and frontmatter parser. It selects `metadata.version` before top-level `version`, following the registry's precedence for explicit releases. A registry fallback such as `schema_version` or `0.0.0` for absent metadata supplies no release to compare. JSON findings and the generic gate's `file:line: error: message` output share the same diagnostic.

The manifest ID establishes release ownership. A declared primary skill with an explicit version follows its plugin's release, including one originally copied by `plugin create --from-skill`. An author keeping an imported skill's upstream version can declare it under a distinct skill ID. Legacy skills without an explicit release remain valid. Supporting skills retain their own release policy and participate in the existing referenced-file checks.

## CQ-LOCAL-FULL — Tier selection and host policy

Code Quality owns tier normalization, gate selection and report wording. Each project owns its declared test commands and sanctioned host configuration. Migrate Core's test declaration and release entry points to the full tier. Use compatibility handling for existing configurations or invocations that still say `remote`, so an old config cannot silently omit its tests. Host routing remains an explicit transport decision outside tier selection.

Normalize legacy tier values at selection and display boundaries, preserving stored gate declarations and skipped IDs. The checker records its actual hostname beside the tier and revision. For full selection, including a direct selection of a full gate, verify the configured node against the current OS or local Mesh identity before launching commands. Reuse `remoteNode` and the existing `TR_CODE_QUALITY_NODE` override. Keep the remaining snapshot settings and the Core wrapper's transport and source checks independent.

Declare the host-supported terminal execution allowance on `run`. The checker retains its per-gate timeouts and the Core plugin runner retains the scoped API and composition timeout.
## Gate procedure ownership

The canonical Code Quality skill describes when to request a full suite. Its durable receipt records the scope, source and host used to determine reuse. The Core release command uses the npm lifecycle once and leaves full-suite scheduling to the operator.

Skill Manager owns revision-checked edits of the canonical Code Quality skill. The gate runner acquires the machine-wide lock and records the exact source revision. The report reader marks evidence stale when the checkout changes. The skill links these parts through the supported command path.

## Run monitor — 2026-12-04

`runCheck` in `core/check.mjs` owns the monitor, the child process group and the timeout. Each output chunk resets the stall timer. An interval samples external load every 10 seconds by default. A stall or sustained overload uses the existing timeout termination path, beginning with SIGTERM and allowing five seconds before SIGKILL. The check result carries `stalled` and `overloaded`, and the report includes the monitor settings. `infrastructureFailure` includes both reasons, so the runner exits 2. The checker validates `stallSeconds` and `monitor` from `config.json` at startup. `registerManagedLoad()` registers the run with Metaharness `registerExternalLoad` and releases it on exit.

## Overload accounting — 2026-12-04

`core/monitor.mjs` samples the macOS or Linux process table and attributes CPU time and scheduler state to the spawned child, its descendants and work outside the tree. The gate's process group retains attribution for reparented workers in that group. The meter calculates CPU cores from cumulative CPU time over the sample interval. External load is the greater of external CPU use in cores and external runnable thread count (including uninterruptible waits on Linux), divided by the host's logical core count. Both measurements exclude the sampler process. Queued workers can produce load above one per core even when their CPU use is low.

`createOverloadMonitor` uses monotonic elapsed time and stops the gate once sampled external load stays strictly above `maxLoadPerCore` for `overloadSeconds`. Recovery or an unavailable sample resets the window. The report's `peakLoadPerCore` records the highest observed external load. The output-driven stall timer uses its existing behavior.
