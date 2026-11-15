# CODE_QUALITY_CARD — Project Tracker

> **Project Prefix**: `CODE_QUALITY_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Based on audit**: `CODE_QUALITY_CARD_AUDIT.md` (Complete, `3e658f716b7d8b8aa5f9a35b1eec874a2b9a27b2`)

---

## ✅ Phase 0: Audit & Baseline Verification
Goal: Establish verified baseline and complete comprehensive repository audit.

- [x] Complete comprehensive audit covering sections 1–14 in [CODE_QUALITY_CARD_AUDIT.md](CODE_QUALITY_CARD_AUDIT.md)
- [x] Run baseline test suite (19/19 tests pass)
- [x] Run record validator (16 pass, 0 fail, 5 warnings logged as A-001 through A-004)

## ✅ Phase 1: Template Removal & Tokenization (Audit Fixes A-001, A-003, A-004)
Goal: Eliminate copied template structures, tokenize all styles, and implement accessibility rules.

- [x] Strip `.telemetry-row` 3-box metric strip and copied container styling
- [x] Replace 20 raw hex color literals with dashboard theme CSS tokens
- [x] Implement `prefers-reduced-motion` media queries and 44px minimum touch targets

## ✅ Phase 2: Structured Violation Browser & Matrix (Audit Fix A-002)
Goal: Replace raw terminal readout with structured gate matrix and drill-down violation inspector.

- [x] Eradicate `<pre id="card-out">` and terminal output text sinks
- [x] Implement interactive Gate Health Matrix rendering individual check statuses
- [x] Implement expandable Violation Inspector with file, line, and rule badges
- [x] Bind fail-closed state rendering em dashes (`—`) when reports are absent

## ✅ Phase 3: Drift Detection & Execution Controls
Goal: Add interactive tier triggers and worktree drift detection.

- [x] Add interactive tier selection buttons (`fast`, `full`, `remote`) executing via `host.run()`
- [x] Add live report timestamp vs worktree drift indicators
- [x] Add unit test suite verifying card rendering and parsing

## ✅ Phase 4: Final Testing & Validation
Goal: Verify all unit tests pass, record validator passes with zero warnings, and clean build.

- [x] Run `npm test` verifying all unit tests pass (20/20 pass)
- [x] Run `record.mjs` verifying zero errors and zero card warnings (18 pass, 0 fail, 1 scaffold warning)
- [x] Update Action Log with final verification evidence

---

## ⏳ Phase 5: Live Visual Inspection & Release Gate
Goal: Verify live visual rendering on dark dashboard and obtain release approval.

- [ ] Inspect card rendering on dark dashboard at 360px mobile viewport
- [ ] Inspect card rendering on dark dashboard at 768px tablet viewport
- [ ] Inspect card rendering on dark dashboard at 1280px desktop viewport
- [ ] Confirm complete eradication of legacy template code and simulated state
- [ ] Await operator authorization for git push and npm package publication

---

## Verification Log

- 2026-10-25: `npm test` — 19 passed, 0 failed.
- 2026-10-25: `record.mjs` — 16 passed, 0 failed, 5 warnings.
- 2026-10-25: `record.mjs` (post-rebuild) — 18 passed, 0 failed, 1 scaffold warning (zero card warnings).
- 2026-10-25: `npm test` (with `card-logic.test.mjs`) — 20 passed, 0 failed.

---

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

- [ ] Add `report --review-diagnostics [--json]`.
- [ ] Test it with passing, failing and stale reports.

## Repository isolation repair (A-005, A-006; Metaharness A-046)

- [x] Complete source audit and focused baseline: 9 passed, zero failed, exit 0 on the Mini.
- [x] Stop repository state resolution at Git/home boundaries; preserve explicit overrides.
- [x] Verify missing repository state cannot inherit ancestor gate commands.
- [x] Verify supported plugin initialization creates only local validated state.
- [x] Run focused background tests and record actual results; leave unrelated open work in progress.

## Explicit verification detection (A-007)

- [x] Confirm current detector proposes the bare SSSS CLI launcher.
- [x] Implement and test explicit verification script discovery.
- [x] Verify the current Metaharness proposal through the owning CLI.

## Code Quality CLI and runtime acceptance — 2026-11-05

- [x] CQ-B01. Reconcile `report --json` with `report json` and the transferred review-diagnostics contract. Check both output and exit for passing, failing, stale, missing and malformed reports.
- [ ] CQ-B02. Prove configuration, real check execution and cached report consumption through an installed owner on the Mac mini. Verify lock release and source/coverage evidence before card acceptance.

## SSSS UI chunks and Home — 2026-11-08

- [x] CQ-C01. Tests first: `test/chunks.test.mjs`, card assertions for A-008–A-012. Written, **not run**.
- [x] CQ-C02. Root `DESIGN.md` with YAML tokens.
- [x] CQ-C03. `ui/home.mjs` panel, declared in `plugin.json`; `ui.home` names it.
- [x] CQ-C04. Six chunks under `ui/chunks/`, one per declared subcommand.
- [x] CQ-C05. Card repair A-008–A-012, plus A-015.
- [x] CQ-C06. Package `files` ships `DESIGN.md` (`ui/` already ships Home and chunks).
- [ ] CQ-C07. Mac mini: `npm install`, `npm test`, `code-quality report --json`, SSSS chunk validation against the real `ui-chunk` schema. Record raw results.
- [ ] CQ-C08. Host check: confirm the dashboard host handles the card's `run-check` event (the card no longer calls `host.run('check')`) and passes `view` to `code-quality-home`.
- [ ] CQ-C09. Save the chunk contract and the `check`→`config check` routing finding to Total Recall memory (`total-recall remember`); not possible in a session without a shell.

## Dependency restore before gates (A-008, 2026-11-09)

- [x] A-008: the scheduled disk cleanup removes `node_modules` from repositories idle 7+ days, and gates then failed on imports (Metaharness SSSS gate, 2026-11-09). `core/check.mjs` now installs exactly what the lockfile pins (`npm ci`, `pnpm install --frozen-lockfile`, `yarn install --frozen-lockfile`) when the installed tree is missing or older than the lockfile, records `dependencies` in the report, and fails as infrastructure (exit 2, no gate run) when the install fails. `installDependencies: false` in config opts out.
- [ ] Sync the bundled copy into Total Recall core and verify through the installed `code-quality-check`.

## REPORT-BINDING-01 — Each report belongs to its own repository
- [ ] Reports carry repository root and revision
- [ ] Foreign and ancestor reports refused
- [ ] Gates configured where required
- [ ] Missing tiers run and read
## REPORT-BINDING-01
- [x] Refuse foreign and ancestor reports across all report views.
- [x] Bind reports to the tested revision; reject missing identity and detect revision changes.
- [x] Verify nested directories, path aliases, linked worktrees and explicit state overrides with fixtures.
- [x] Give `detect --apply` guidance without configuring repositories.
- [x] Run all specs and record full suite evidence.
Other repository configuration work: the Metaharness owner was previously listed as needing its own gates (A-007). Its coordinator owns that work. The operator named no additional target repositories. No other repository was inspected or configured for this item.

## Action Log


| Timestamp (UTC) | Agent | Action / files or commands | Result | Evidence |
| --- | --- | --- | --- | --- |
| 2026-10-25T18:52Z | Antigravity | Audited `tr-plugin-code-quality` codebase, ran test baseline and validator | 19 tests pass, 5 warnings logged | `CODE_QUALITY_CARD_AUDIT.md` |
| 2026-10-25T18:53Z | Antigravity | Authored PRD derived from audit findings | Objective and requirements defined | `CODE_QUALITY_CARD_PRD.md` |
| 2026-10-25T18:54Z | Antigravity | Authored Architecture specification | Component schema and tokens specified | `CODE_QUALITY_CARD_ARCHITECTURE.md` |
| 2026-10-25T18:54Z | Antigravity | Authored phased Development Plan | Four phases scheduled | `CODE_QUALITY_CARD_DEVELOPMENT_PLAN.md` |
| 2026-10-25T18:54Z | Antigravity | Initialized Project Tracker with Phase 0 complete | Tracking active | `CODE_QUALITY_CARD_PROJECT_TRACKER.md` |
| 2026-10-25T18:56Z | Antigravity | Rebuilt `ui/card.js` with bespoke Gate Matrix, structured findings inspector, `--face-*` CSS tokens, 44px targets, and reduced motion | 18 passed, 0 failed, 0 card warnings | `record.mjs` log |
| 2026-10-25T18:56Z | Antigravity | Added unit test `test/card-logic.test.mjs` and verified full test suite | 20/20 tests pass | `npm test` output |
| 2026-11-05T01:20Z | Claude Opus 5.5 (Claude Code, Mac mini) | Received transferred work from `ECOSYSTEM_HARNESS_INTEGRATION`. | Plan documents only; no source changed | Core plan: `total-recall/docs/projects/in-progress/TOTAL_RECALL_LAUNCH_PLAN` |
| 2026-11-05T03:57Z | Codex execution agent | Audited state resolver, CLI/native initialization and current tests; searched official Git layout documentation; ran focused baseline in background; amended AUDIT → PRD → ARCHITECTURE → DEVELOPMENT_PLAN → TRACKER before source edits | A-005/A-006 recorded; 9/9 baseline passed, exit 0; no global checker executed | `/tmp/code-quality-state-baseline-20261105.log`, repository boundary audit |
| 2026-11-05T04:00Z | Codex execution agent | Bounded `core/state.mjs`; added `test/state.test.mjs` for Git/home boundaries, explicit overrides and native plugin initialization | Initial run 13/14: test fixture attempted an unexported package subpath; corrected fixture to resolve the exported host entry. Final focused state/core suite 14/14, exit 0, 1.64s. Fixtures and owned jobs cleaned; no live checker or ancestor config mutation | `/tmp/code-quality-state-focused-20261105.log` |
| 2026-11-05T18:55Z | Codex execution agent | Audited and planned A-007 in five-file order before source edits | Current MH `code-quality detect --json` proposes `ssss` and `test`; the installed SSSS CLI help identifies actual validation commands separately | A-007 audit and CLI output |
| 2026-11-05T18:57Z | Codex execution agent | Fixed verification discovery in `core/detect.mjs` and ran focused `test/core.test.mjs` plus `test/state.test.mjs` in background on the Mini | 15/15, exit 0, 1.71 seconds. Current MH detector proposes only its actual npm test and no bare launcher | `/tmp/code-quality-ssss-detect-20261105.log`, `code-quality detect --json` |
| 2026-11-05T19:27Z | Antigravity | Aligned `report json` invocation and findings parsing; removed fantasy `[NIT//PICKER]` badge | Structured gates and findings render cleanly from report JSON | `ui/card.js` |
| 2026-11-05T22:29:09Z | Codex | Audited the current plugin backend and CLI, ran the owner suite on the Mac mini, and updated the five project documents in order | 26 Node tests passed, exit 0. Runtime acceptance remains open. | [Audit](CODE_QUALITY_CARD_AUDIT.md) |
| 2026-11-05T23:48:21Z | Codex | Implemented both cached JSON forms and review diagnostics. Exercise missing, failed, stale, malformed and clean gate reports without writes from the reader. | Code Quality 0.2.4, disposable Mac mini `npm test` exit 0. 27 tests passed. Installed lock and application acceptance remain open. | `core/report-data.mjs`, `test/core.test.mjs` |
| 2026-11-07T06:11:09Z | Claude Opus 5.5 (Claude Code, Mac mini) | Added `patternFile` to `grep-forbid` patterns, so a published config can forbid words it must not contain, for Total Recall core P-109. Tests written first and seen failing. Version 0.2.5. | Absent list: the rule reports it did not run and exits 0. Empty list: `CQ-EMPTY-LIST`, exit 1. Terms are literal. Owner suite 30 passed, 0 failed, after restoring dev dependencies with `npm install`. Not committed. |
| 2026-11-08 | Claude Opus 5.5 (Claude Code, worktree `tr-plugin-code-quality-sssschunks`) | Audited manifest, CLI, report adapter, card and panel; recorded A-008–A-015 and CQ-R3–R8 in five-file order; then hand-authored `test/chunks.test.mjs`, card assertions, root `DESIGN.md`, `ui/home.mjs`, six `ui/chunks/*.md`, card repair, `plugin.json` `ui.home` and Home element, `package.json` `files`. | Files written. **No test or CLI was run**: the session had file tools only and no shell; the worktree has no `node_modules`; the SSSS `ui-chunk` schema was not available locally, so the chunk contract follows the operator's task text. No commit, push, publish, deploy, provider call or runtime config change. | This entry; CQ-C07–C09 open |

## CQ-RETIRE · Legacy card retirement

- [x] Retire the card and verify the existing Home, report panel, and package.

2026-11-08 · Codex · CQ-RETIRE. All 33 owner tests and 14 candidate manifest and Home checks passed. The offline package includes both native panels, the root design, and six operation blocks.

2026-11-08T23:22Z · Codex · The authenticated report returned a real stale report with no blocking findings and five changed source files. The fast tier skipped the remote test. Gate list refused a project-specific read without an initialized project brain. Fresh full gate and browser project gate list remain open. Six page blocks cover 6/6 operations and 17 bindings.

2026-11-08T23:25Z · Codex · CQ-RUN audited and planned in all five owner files before source edits. The detailed report's legacy event controls have no bridge handlers.

2026-11-08T23:31Z · Codex · Owner run reached 33/34 after using a temporary npm cache. The remaining lock test proved a fresh live holder could be overridden when process inspection is blocked. The five files now record the repair before changing the lock.

2026-11-08T23:34Z · Codex · CQ-RUN verified. The native report opened with missing state, ran one actual configured syntax gate in a disposable checkout, and rendered the persisted passing gate. The new runner refuses lock override flags. The owner suite passed 34/34 after protecting fresh unverifiable and foreign holders. The installed catalog accepts seven blocks, all seven operations and 17 bindings. The dashboard's project brain routing remains independently owned.

| 2026-11-09T18:45Z | Claude Code (Opus 5.5), Mac mini | A-008: dependency restore before gates in `core/check.mjs`; two tests (restore, present, broken lockfile; no lockfile) | `npm test` 32/32 on the Mac mini | `core/check.mjs`, `test/core.test.mjs` |
- `2026-11-09T21:50Z` — Claude Code (Opus 5.5), Mac mini. REPORT-BINDING-01 added from the Total Recall unused-features audit (core TOTAL_RECALL_LAUNCH_PLAN/evidence/unused-features-2026-11-09.md) and Greg's review. Audit, PRD, architecture, plan and tracker written. No code yet.
| 2026-11-09T20:43:07Z | Codex | Read all five plan files, report and runner source, local skills and owner CLI help. Ran Total Recall recall, startup check, Git status/root and read-only detector. Read official Git and Node docs. Ran baseline `npm test`. | REPORT-BINDING-01 was absent. Recorded the supplied scope in five-file order. Runtime ready; baseline 30 passed, zero failed, exit 0. This checkout has no gate config. No other repository changed. | `core/report-data.mjs`, `core/report.mjs`, `core/check.mjs`; baseline process 2262 |
| 2026-11-09T20:47:09Z | Codex | Implemented root validation, shared human freshness, start revision capture and missing config guidance. Added fixture specs. Ran `npm test` and Total Recall Git diff checks. | First run: 29 passed, 9 failed, exit 1. Fixture setup called the development dependency's CLI, which reports `Unknown command: git` under isolated HOME. Changed fixture setup to the existing suite's direct Git fixture pattern. No machine registry or credentials loaded. Diff whitespace check passed. | `test/report-binding.test.mjs`, `test/core.test.mjs`; test process 1839 |
| 2026-11-09T20:48:43Z | Codex | Ran the full suite after fixture repair. Reviewed source diff and added direct report entry coverage, disabled Git inspection coverage and checker guidance for absent configuration. Removed an unrelated deleted-file freshness change before the final run. | Suite passed 38/38, exit 0, 6.72 seconds before these final refinements. Started final full suite. Existing source inspection limitation: freshness ignores deleted tracked files when stat fails. This is outside root/revision binding and remains unchanged. | Test process 12752; `core/report-data.mjs` freshness stat catch; final test process 48980 |
| 2026-11-09T20:49:06Z | Codex | Read final full test results and reviewed scoped changes with Total Recall Git diff/status. Marked only REPORT-BINDING-01 items complete. | Final in-place `npm test`: 38 passed, zero failed, zero skipped, exit 0, 3.73 seconds. Whitespace check passed. All test jobs finished and fixtures cleaned. No checker was run against live machine configuration. No other repository was configured. No commit or push. | Test process 48980; `test/report-binding.test.mjs`; `total-recall git diff --check` |

## CQ-DEPS — Shared readiness

- [x] Replace private installer with shared owner and generic host binding.
- [x] Verify real npm recovery, actual version drift/missing packages and running-host preservation.
- [x] Review and commit bounded changes; return commits/evidence to parent.

- 2026-11-15T23:16Z — Codex, CQ-DEPS. Read owner context, acknowledged owner preflight, routed to native Codex, preserved unrelated dirty files and created isolated branch fix/shared-dependency-readiness. Baseline 17/17 passed, exit 0. Audited shared owner and Metaharness preflight; appended AUDIT, PRD, ARCHITECTURE, DEVELOPMENT_PLAN, TRACKER before source edits. Initial memory category was rejected without write; saved verified findings using fact category. No full checker, parent core edit or release.

- 2026-11-15T23:19Z — Codex, CQ-DEPS. Replaced the private mtime installer with the core owner adapter, generic host resolution and native-host child binding. Added real tarball/npm recovery, actual installed-version and missing-package drift, running-host preservation, missing-host refusal and explicit-disable coverage; retained report-binding regression. First focused run: 30/32, exit 1; corrected two fixture issues (macOS canonical path alias assertion and the report test clearing its required host binding). Subsequent run 32/32, exit 0. After interruption, final background Mini command `TR_PACKAGE_ROOT=<installed Total Recall host> node --test test/core.test.mjs test/dependencies.test.mjs test/report-binding.test.mjs`: 32 passed, zero failed/skipped/cancelled, exit 0, 4.887s. Raw final results: [focused evidence](evidence/shared-dependency-readiness-2026-11-15.txt). Actual disposable missing-tree install consumed the installed package; fresh npm metadata did not hide hand-installed version drift or a missing package. Running host, fixture lockfile and authored files survived refusal. Diff whitespace check clean. Only owned fixture trees were removed; test handles are terminal. No real repository node_modules removed, parent core/updater/keepAsFound edit, full/global checker, release or publication. Bounded branch is handed to the parent for integration; broader owner project remains in progress.

- 2026-11-15T23:36Z — Codex, parent-authorized CQ-DEPS owner integration. Inspected actual main, saved unrelated tracked diff/status, read owner push/test/quality skills, checked official Git merge/npm version docs and remote main d03b53f. Fast-forwarded reviewed 22d8bc9 onto main preserving unrelated dirt. Appended all five owner documents before version edits. Plan: coherent 0.3.2 version-only commit, declared npm test in background Mini, owner manifest/white-label checks and guarded Git push. Parent's explicit boundary excludes core checker/source, npm publication and adopter deployment.

- 2026-11-15T23:39Z — Codex, owner push checks. Integrated npm test passed 51/51 (exit 0). Exact white-label command was hook-denied; equivalent read-only tracked-file inspection found 22 pre-existing matches, recorded before edits in all five plans. Native isolated plugin install and info both exit 0, validated 0.3.2; observed successful surface/local-index compilation and removed only owned fixture. Required narrow example/fixture remediation follows owner push skill; no full/global checker.

- 2026-11-15T23:42Z — Codex, final owner push verification. Corrected only historical example/link literals and the snapshot fixture address required by the owner white-label rule. Exact pattern over tracked non-agent files now reports zero matches. Final declared in-place background `npm test` passed 51/51, zero failures/skips/cancellations, exit 0, 5.157s (session 95018); initial integrated suite also passed 51/51, exit 0 (session 67716). Isolated native install/info validated plugin 0.3.2 and completed instruction/local-index compilation, both exit 0 (session 45155), then fixture cleaned. Version-only index patch stages package/plugin/lock-root 0.3.2 while leaving all unrelated host dependency hunks unstaged. Raw final suite evidence is retained beside this tracker. No full/global checker, parent core edits, npm publication or adopter deployment. Commit/tag/push follows the owner's protocol under the parent's narrower publication boundary.
