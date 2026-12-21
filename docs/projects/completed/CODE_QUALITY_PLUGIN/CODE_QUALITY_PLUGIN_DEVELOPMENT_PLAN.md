---
type: project_document
title: CODE_QUALITY_PLUGIN — Development Plan
description: Canonical development plan and evidence-based correction reconciliation for the code-quality plugin.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, development-plan, plugins, code-quality]
---

# CODE_QUALITY_PLUGIN — Development Plan

> **Project Prefix**: `CODE_QUALITY_PLUGIN`  
> **Kanban State**: ✅ Completed  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## Phase 1: Core Consolidation
- [x] Merge runners from total-recall, two application consumers, and ssss.
- [x] Remove aggressive process killing in `--steal-lock`.
- [x] Add empty-scope diff guards.

## Phase 2: Schema & Two-Layer Support
- [x] Create `core/config.schema.json`.
- [x] Integrate with SSSS `skill_config` record persistence.

## Phase 3: CLI & Adoption
- [x] Implement `cli.mjs` supporting report, gate list, and validate.
- [x] Adopt in `total-recall`, two application consumers, and `ssss`.

## Phase 4: Remote Gates & Release
- [x] Pass remote gates on Mac mini with 0 findings.
- [x] Tag and publish v0.2.0.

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


## Cloudroom contention follow-up — 2026-12-17
Verify new admission behavior under live overlapping preparation/worker contention, run full owner qualification, publish and verify Code Quality. Roll out reviewed Cloudroom source scope and pinned images per repository; workspace lockfile support and prepared image admission require separate validation. Do not transfer secrets or claim all fleet gates migrated from the two passing MediaMix runs.

Zero-entry dependency preparation is fixed with focused regression coverage. Verify real SSSS empty-lock preparation and isolated gates; preserve the current concurrent owner edits and publish only after clean qualification.
