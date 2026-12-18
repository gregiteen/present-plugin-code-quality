---
type: project_document
title: CODE_QUALITY_PLUGIN — Project Tracker
description: Canonical project tracker and evidence-based correction reconciliation for the code-quality plugin.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, project-tracker, plugins, code-quality]
---

# CODE_QUALITY_PLUGIN — Project Tracker

> **Project Prefix**: `CODE_QUALITY_PLUGIN`  
> **Kanban State**: ✅ Completed  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## ✅ Phase 1: Core Consolidation
Goal: Single unified runner engine replacing four drifted scripts.

- [x] Merge runners from total-recall, two application consumers, and ssss
- [x] Eliminate destructive `--steal-lock` process-group termination
- [x] Fix empty-scope changed file filter misfires

## ✅ Phase 2: Schema & Two-Layer Support
Goal: Separation of plugin-owned core and repo-owned config.

- [x] Author `core/config.schema.json`
- [x] Connect SSSS `skill_config` records with SHA-256 schema tracking
- [x] Build atomic `config.json` sync

## ✅ Phase 3: CLI & Adoption
Goal: Composable CLI and multi-repo rollout.

- [x] Implement `cli.mjs` (`report`, `gate list`, `validate`, `check`)
- [x] Deploy to `ssss`, two application consumers, and `total-recall`
- [x] Verify all 26 gates across the four repos survive with identical IDs

## ✅ Phase 4: Remote Gates & Release
Goal: Full verification and release.

- [x] Full remote gate on Mac mini mesh node (full Vitest suite + linters) passing with zero findings
- [x] Plugin tests 9/9 passing
- [x] Released v0.2.0

---

## Verification Log
- 2026-09-26: Created `tr-plugin-code-quality` v0.2.0; adopted across 4 repos; 9/9 unit tests passing on Mac mini; 163/163 app specs passing.
- 2026-09-28: Canonical 5-file project management documentation completed and archived to `docs/projects/completed/CODE_QUALITY_PLUGIN/`. Project UUID confirmed: `d6151dc8-dc7f-44e9-8864-5b13b2bb7b15`.

## 2026-09-30 evidence and correction scope

This reconciliation supersedes earlier readiness claims wherever they conflict. The five canonical documents remain tracked in this repository. Source inspection covered the manifest, CLI, relevant modules and tests at HEAD `c5ffedb` plus the current worktree; pre-existing concurrent implementation edits were preserved. No implementation changed and no external-repository tests ran during this documentation review. An implementation checkbox means code exists, not that live behavior has been certified.

The Total Recall host owns discovery, installation and dispatch; this repository owns the capability implementation, extension declarations and functional UI. Central static previews are currently unwired; their fabricated displays must not be attributed to a working plugin runtime. No product mock, stub, placeholder, fixed success or simulated metric is an acceptable delivered capability. Synthetic fixtures remain appropriate inside tests. Missing configuration and unavailable services must report non-success explicitly.

Coordination: Total Recall's `PLUGIN_IMPLEMENTATION_CORRECTIONS` tracker owns the canonical cross-repository handoff; its `PLUGIN_SHOWCASE_UI` tracker coordinates host showcase UI ownership. Resolve both through the registered host repository.

### Active correction work

- [ ] **PIC-040 (P1)** Build a plugin-owned report UI from actual report data, exposing git revision, coverage, skipped gates, timestamps and infrastructure failures. Remove the central simulated preview or connect the real plugin surface. Verify: Missing/stale report never shows passing; real failed/skipped/empty-scope gates render accurately and links open the actual report.
- [ ] **PIC-041 (P2)** Correct architecture and CLI examples; verify installed host configuration delegation and runner/report commands on a clean brain. Verify: Install, configure one real gate, run in background, read report and re-run after source changes on the Mac mini; confirm SSSS skill_config remains canonical.

### Final verification and release closure

- [ ] Export this exact worktree to the Mac mini and run `npm test` plus configured conformance/quality gates as bounded background jobs; retain command, revision, counts and failure evidence.
- [ ] Install in a clean brain and verify declared commands/UI and extension registration against real host dispatch and persistence.
- [ ] Walk through actual UI actions, failure/recovery, state persistence after restart and real output provenance; eliminate central fake preview dependencies.
- [ ] Record any live provider probe separately from synthetic unit tests; verify durable records and remove synthetic runtime artifacts.
- [ ] Reconcile manifest/package/docs, document rollback and packaging excludes, and check each correction only after its acceptance evidence exists.

Verification log, 2026-09-30: source/doc inventory only; no fresh external HEAD suite or live certification.

Historical v0.2.0 runner scope remains in completed/; these UI and documentation corrections are open follow-up work, not a retroactive claim that the runner is fake. The prior Mac mini run of the installed Total Recall copy passed 9 core tests; it does not certify this external HEAD, SSSS conformance, or unfinished UI. The schema lives at `skills/code-quality/core/config.schema.json`; CLI `check` validates config, while `code-quality-check` runs gates.

## 2026-12-18 job routing

- Added `commands/route.mjs` and wired `run --route auto|mesh|cloudroom|local`; schema `route` object; tests in `test/route.test.mjs`. Commit 86a27c0.
- Verified: plugin full gate 4/4 pass (166 tests); `total-recall code-quality run --route mesh --tier fast --json` dispatched detached job 20261218051148-a4dc0c27 to MacBook Pro, 8/8 fast checks passed exit 0, receipt `.agent/skills/code-quality/reports/route-20261218051148-a4dc0c27.json`; `--route auto` selected the same peer; `--route cloudroom` without a prepared image fails closed.
