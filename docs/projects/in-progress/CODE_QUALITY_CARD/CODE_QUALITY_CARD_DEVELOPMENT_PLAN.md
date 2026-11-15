# CODE_QUALITY_CARD — Development Plan

> **Project Prefix**: `CODE_QUALITY_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Based on audit**: `CODE_QUALITY_CARD_AUDIT.md` (Complete, `3e658f716b7d8b8aa5f9a35b1eec874a2b9a27b2`)

---

## 1. Plan Overview
This plan implements the complete architectural overhaul of `tr-code-quality-card`, addressing all findings from `CODE_QUALITY_CARD_AUDIT.md` across four execution phases.

## 2. Phased Execution

### Phase 1: Tokenization & Shadow DOM Reset
- Eliminate all 20 raw hex color literals from `ui/card.js`.
- Bind standard dashboard custom properties (`--text-primary`, `--border`, `--card-accent`, `--tone-ok`, `--tone-danger`, `--tone-warn`).
- Implement `prefers-reduced-motion` media queries across all transitions.
- Enforce 44px minimum touch targets on all interactive buttons.

### Phase 2: Bespoke Gate Health Matrix
- Remove the copied `.telemetry-row` 3-metric strip.
- Build the bespoke Gate Health Matrix rendering individual check cards.
- Parse real gate status, duration, and exit codes directly from `reports/latest.json`.
- Render fail-closed `—` characters when no reports exist.

### Phase 3: Structured Violation Browser
- Delete `<pre id="card-out">` and `.terminal-readout` elements entirely.
- Implement expandable finding rows grouping violations by severity, file path, line numbers, and rule tags.
- Add an interactive filter toggle to isolate critical errors from warnings.

### Phase 4: Drift Detection & Execution Controls
- Implement worktree drift comparison displaying stale status when source files change after report generation.
- Implement interactive tier execution triggers (`Fast Tier`, `Full Suite`, `Remote Node`) wired directly to `host.run()`.
- Add unit tests verifying card parsing, error states, and DOM output.
- Validate via `record.mjs` ensuring 0 errors and 0 warnings.

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

### Review diagnostics
1. Add the flag and generator.
2. Test it with passing, failing and stale reports.

## Repository isolation repair (A-005, A-006)

1. Complete the source audit and background Mini baseline before changing the resolver.
2. Bound `stateDir` to the owning repository, handling worktree `.git` files, home boundaries, missing state and explicit overrides.
3. Add fixture regressions for ancestor contamination and native plugin initialization; initialize only test repositories through the existing SSSS configuration route.
4. Run the focused state/core tests in background on the Mini, inspect their real logs/exit codes, clean all fixtures, and record evidence. The parent Metaharness coordinator configures its actual repository and owns final ecosystem gates.

### Explicit verification detection (A-007)

1. Capture the current Metaharness detector output and verify the false launcher proposal.
2. Restrict SSSS discovery to verification names and reject help/version commands in the owning detector.
3. Test the detector with both a genuine validation script and misleading launcher/action scripts. Read back the current owner proposal without changing configuration.

## Code Quality CLI and runtime acceptance — 2026-11-05

1. Repair the flag/effect contract and implement the existing transferred review-diagnostics task through the cached reader.
2. Verify clean, failing, missing, stale, truncated-output and spawn-failure reports on the Mac mini, including nested repository/worktree isolation. Reproduce with the same CLI dispatch the host uses.
3. Run a one-shot background gate in an isolated checkout, verify lock cleanup and compare the card with the resulting report.

## SSSS UI chunks and Home — 2026-11-08

1. Write `test/chunks.test.mjs` and the new card assertions first (CQ-R3–R8).
2. Hand-author root `DESIGN.md` tokens.
3. Hand-author `ui/home.mjs`; declare it in `plugin.json` `ui.elements` and set `ui.home`.
4. Hand-author six chunks, one file at a time: `report`, `snapshot`, `gate`, `config`, `detect`, `init`.
5. Repair `ui/card.js` (A-008–A-012).
6. Add `DESIGN.md` to `package.json` `files`.
7. On the Mac mini, in this worktree: `npm install` (dev dependencies are absent here), `npm test`, then `total-recall code-quality report --json` and an SSSS chunk validation once the schema is available. Record raw results. Not run in the authoring session (no shell tool).

## CQ-RETIRE · Legacy card retirement

Remove the card registration, unused module and design, and tests that require the retired interface. Run the owner tests and candidate manifest and Home recorder. Check the offline package contents.

### CQ-RUN

Expose the existing checker through the owner command, bind the native report buttons and add its SSSS workflow. Exercise the real check and persisted report in a disposable repository, then run the owner suite and installed block validation.

Protect fresh unverifiable locks in the manual steal path and exercise the existing live-holder regression test.

## REPORT-BINDING-01 — Each report belongs to its own repository

1. Bind reports to root and revision. 2. Refuse foreign reports. 3. Configure gates for code repositories without them. 4. Run and read missing tiers.
## REPORT-BINDING-01
1. Add fixture specs for root ownership, ancestor refusal, explicit state overrides, nested directories, path aliases, linked worktrees, revision changes and missing identity.
2. Validate ownership in the cached reader before using report paths. Share this validation with human and raw views.
3. Capture the tested revision before checks start. Verify a revision change during a fixture check.
4. Add missing configuration guidance through `total-recall code-quality detect --apply`. Verify reads make no changes.
5. Run in-place `npm test` in the background. Inspect the results and exit code. Record evidence and other repository configuration work in the tracker. Do not commit or push.

## CQ-DEPS bounded execution (2026-11-15)

1. Record baseline and source audit in the existing five files before implementation.
2. Add generic host binding, propagate it through run-core, replace private dependency readiness with the shared owner adapter.
3. Extend focused tests for real missing-tree install/run, actual version drift and missing packages, host unavailable, running-package preservation and lock/authored-file integrity.
4. Run only focused background tests on the Mini, inspect actual output, clean owned fixtures/processes, review and commit the bounded owner change. Parent owns integration, full gates and publication.

### CQ-DEPS owner integration steps — 2026-11-15

1. Preserve baseline dirt and fast-forward reviewed 22d8bc9 to actual main (done).
2. Bump package/plugin/lock root versions to 0.3.2, stage only owned version hunks.
3. Run declared npm test in background in the integrated Mini checkout; inspect actual exit/results, manifest and white-label push checks.
4. Commit owned integration evidence/version, tag per owner protocol and push main; verify exact remote HEAD. Keep unrelated dirt and clean owned worktrees. Parent owns final core checker and publication.

Before push: replace the 22 existing forbidden lines identified by the exact owner pattern; retain historical meaning with generic consumer descriptions and root-relative owner paths. Change only the fixture address in snapshot specs, rerun npm test in background and re-scan the tracked file list. Retain actual scan/manifest outcomes in integration evidence.
