---
type: project_document
title: "Adaptive Evaluation plugin incubation — Project Tracker"
tags: [project-management, verifiable-intelligence, VI_ADAPTIVE_EVALUATION]
timestamp: 2026-12-12T02:07:00Z
---

# VI_ADAPTIVE_EVALUATION — Project Tracker

> **Project Prefix**: VI_ADAPTIVE_EVALUATION
> **Status**: In progress
> **Priority**: P1
> **Owner**: Future tr-plugin-adaptive-evaluation owns benchmark policy and datasets; Code Quality is incubation host and deterministic gate adapter; Metaharness owns execution
> **Intake**: 2026-12-11 (Denver); manual implementation authorized 2026-12-12.

Deploy: manual development and testing authorized; production release remains subject to verification and approval.

## Intake
- [x] Create scoped five-document research intake dossier using observed source and Project Manager discovery convention.
- [ ] Complete full source/test/project/branch audit; reconcile overlapping existing owner tasks and record exact receipts.
- [ ] Resolve ownership and dependencies; reconcile intake with one-master-project policy before implementation of dependent tasks.

## Implementation (manual; no automated dispatch)
- [ ] VI_ADAPTIVE_EVALUATION-1: Audit existing quality gates/evaluation batches/profile selection and heldout overlap.
- [ ] VI_ADAPTIVE_EVALUATION-2: Define experiment manifest, receipt schema, metrics, reward boundaries and benchmark split policy.
- [ ] VI_ADAPTIVE_EVALUATION-3: Implement offline benchmark adapter and reproducible export; validate adversarial and counterfactual cases.
- [ ] VI_ADAPTIVE_EVALUATION-4: Run pilot under explicit capped budget and produce full reproducibility package.

## Verification and acceptance
- [ ] Preregister experiment, compare controlled baselines, and record actual measurements.
- [ ] Verify acceptance criteria: Same manifest/seed yields same deterministic fixtures; cost/time/accuracy accounting complete; known reward exploits rejected by independent checks; no development/holdout overlap by content/near-duplicate audit; dataset entries carry independently reproducible reward receipts or are excluded.
- [ ] Independently review, record source identity and gate evidence, and update all five documents; no release without authorization.

## Action Log
| Timestamp (UTC) | Actor | Action | Result | Evidence |
| --- | --- | --- | --- | --- |
| 2026-12-12T02:07:00Z | ChatGPT | Scoped research intake | Held; partial source audit, no implementation or jobs | Audit and program register; Project Manager readback required |

- 2026-12-12T02:12:17+00:00: Project Manager status readback verified: blocked / on-hold; all five required documents present; missing=[]; job=null. No implementation executed.

- 2026-12-12T19:10:34+00:00: Greg explicitly authorized continuation of all seven workstreams manually. Restored active lane; no automated dispatch or paid calls. Existing unchecked tasks remain outstanding; do not archive unfinished work.

- 2026-12-13 — Manual continuation: scoped E6 calibration in the existing dossier, reusing frozen formal v2 artifacts and existing independent replay. No owner approval, holdout claim, or runner changes. Results pending.

- 2026-12-13 UTC — E6 diagnostic completed, Node v26.15.0 exit 0. Frozen formal v2 corpus: 120 subjects, 296 variants. Label-only oracle accepted 176 invalid justifications on true UNSAT outcomes; JS and independent Python rejected all 176, accepted 44/44 intact proofs, rejected 76/76 SAT/missing-evidence controls, and agreed 296/296. No heldout, paid-model, signed reward export or production acceptance claim. Source SHA256 7f57ab1bd33c09a4f830d465e5ad9f0a30b339f915a9610079746e5a1d610317; raw result e6-calibration-results.json SHA256 d9ede5dbae8167d93b713f51ac42a86202bf46dc8e358c2a90bad82452a87dd1. Existing task checkboxes unchanged; independent fresh holdout, manifest/reward policy, overlap audit and ownership pending.

- 2026-12-13 UTC — Counterfactual evaluation v1 preregistered and frozen before evaluation; 60 paired synthetic groups (120 subjects, 5–8 variables), separate from the 240 prior v1/v2 subjects (9–12 variables). Exact and clause-order-normalized overlap: zero; structurally related implication families remain, so no general semantic contamination or external blindness claim. Python exhaustive oracle agreed on all 120 labels; JS/Python replay agreed on 240/240 variants. Outcome-only grading accepted 120/120 invalid justifications with correct conclusions; dual replay plus SSSS receipt gate rejected all 180 nonqualifying variants, accepted 60/60 intact proofs, and rejected 360/360 forged-signature, revoked-key/receipt, stale, missing-dependency and evidence-binding controls. 60 fixture-only reward examples exported with ephemeral public key and signed receipts; 180 excluded. No provider calls, production trust grant, training, or dispatch. Manifest SHA256 017642d1950a4308db84b5641f51f424e092d15fccd9cfd96dbdc35dc7591ef0; corpus aa4e1accb8d7eca7d2eae349e0cf3f2d25a8e302854b94b18e81ff03dd2fc105; source 677e4c0b12183ac57374966ac3d8b5edc39242abdd13af216491aab79e1b187c; results 5d928483114acb813bc2ba4d567d59ef16d40d2ff0c72fe4eaadd9e7f291d53c. See e6-counterfactual-*v1.*. Runtime-specific prototype; full schema/ownership review, semantic near-duplicate audit, production trust isolation and externally blinded matched-budget evaluation remain open.

- 2026-12-13T04:51:55.042501+00:00 — E6 structural audit: 360 pinned synthetic subjects inspected; eight recognizer controls passed. All 120 evaluation subjects reduce to eight length/endpoint chain signatures, and all share the broad implication-chain family with 80 development subjects; 60 share the contradictory-endpoint family. Zero exact length/endpoint signature overlap does not establish structural independence. Frozen artifacts unchanged. This is a targeted structural diagnostic, not general semantic equivalence or external blinding. Source: e6-template-audit-v1.py SHA256 47311bb8d30d3e3b1c5acbc3d52167769f88159a57022a64c2ef0e9a87ed45c6; result: e6-template-audit-results-v1.json SHA256 105f5c4a2397ba0a91bd0c90123a05eb60c0b7394f0787b7f555ba90f8a97cf7. Repeat output matched byte-for-byte. Acceptance remains open; no provider, training, dispatch or production changes.

- 2026-12-13T06:54:07.720452+00:00 — E6 family evaluation v2: preregistered frozen 72 synthetic subjects (36 SAT/UNSAT pairs; 12 transformed pairs each for pigeonhole, K4 three-colorability, and XOR conflict). All 72 labels verified by exhaustive oracle; each of three methods independently verified 36/36 UNSAT and accepted 0/36 SAT; 144 candidate replays agreed. Exhaustive/fixed/adaptive verified proof bytes: 112620/13174/13438; fixed 88.3% smaller than exhaustive, adaptive 88.1% smaller, adaptive 2.0% larger than fixed. Equal coverage; no adaptive advantage established. Median worker wall milliseconds (including launch): {'exhaustive': 62.97, 'resolution': 62.82, 'adaptive': 63.22}. Three distinct generator templates, not 36 independent families; transforms are correlated. No exact/normalized overlap with pinned 360 earlier subjects; no general semantic independence, external blinding, learned model, or production trust claim. Prior artifacts preserved. Source SHA256 51aa3a0ea9da1c4ad332bcfea1ffe5b0048346f3f331701e9b2b3c84cedb256f; manifest f3a1fb43d74a920f12ff9d403def7751e07813f9e28a6ffae033f226b13c193c; corpus 5cf20e23dad08b16c7ffa58a27af5aa0ac26c0dd973f86a29c71cb1f3d78e7e1; result aab10cfa3b6079ad6fb4d3657bdbbc791c660bfc9c3170c03a7bae38071557b9. Exit 0. Existing acceptance milestones remain open; no new repository, provider calls, dispatch or production changes.

- 2026-12-13T06:58:16.687201+00:00 — E6 selector v3: frozen 72 new synthetic subjects, 12 base templates in three generator families (cardinality, independent set, dependent XOR network); 36 SAT/UNSAT pairs. A fitted 1-nearest-neighbor selector trained only on the 36 verified UNSAT v2 cases, using prespecified syntax features and proof-byte objective, was evaluated without test tuning. Both static methods and offline selected outcomes verified 36/36 UNSAT, 0/36 false accepts; 72 independent candidate replays agreed. Fixed/adaptive/selector proof bytes 17790/17310/17790; adaptive 2.7% smaller than fixed. Training comparison counts {'tie': 22, 'fixed_smaller': 14}; test comparison counts {'tie': 22, 'fixed_smaller': 5, 'adaptive_smaller': 9}; retrospective per-case best-method lower bound 17202 bytes (not deployable baseline). All training labels chose fixed, so the fitted selector collapsed to fixed on all 72 test cases; no learning advantage demonstrated. Exact/order-normalized overlap excluded against 432 prior subjects. Graph and XOR themes remain related; transformations and templates are correlated. Offline counterfactual reuse, not measured end-to-end selector latency; no external blindness, LLM inference, production trust or generalization claim. Source 241ccb47be71ea00e8bb4e520e352152bd4faf5e57b03d182225271417046236; manifest 8ed1b9a78eaf1eec39c1df21b2f88bb1c937201c3f2da12bce30645632e1d73e; corpus e644d71211839b867634690c991319d5b6851a9fab7cf5843148d71292872194; model aeaf32221d88d9d865ee2766e77a1d2615d049859e8429aac65439226b7ab2d8; result f0ba9b2220127a1894f3a6d2376a23f3e69f19aa20497899d0c5f43044754828. Exit 0. No paid calls, new repo, dispatch or deployment; milestones remain open.

- 2026-12-13T07:17:29.053424+00:00 — E6 selector v4: frozen 48 new synthetic subjects (24 SAT/UNSAT pairs, 12 templates across cycle exact cover, circuit equivalence miters and strict ordering). Training combines frozen v2/v3 results: 63 fixed and 9 adaptive target labels. Each of three policies executed one separate worker attempt per case under identical worker limits; 144 invocations, 72 independent candidate replays agreed. All three verified 24/24 UNSAT and accepted 0/24 SAT. Fixed/adaptive/selector evidence bytes 6570/6500/6570; adaptive 1.1% smaller. Test comparison counts {'tie': 17, 'fixed_smaller': 3, 'adaptive_smaller': 4}. The fitted selector still chose fixed on all 48 cases, despite diverse targets. No selector benefit demonstrated. Median worker-plus-selection wall ms {'resolution': 86.28, 'adaptive': 80.66, 'selector': 84.45}; median selector choice overhead 0.12 ms. Exact/order-normalized overlap excluded against 504 prior subjects; related SAT/graph concepts and correlated transforms remain. Timing excludes independent batch replay and is not a controlled end-to-end latency claim. No external blinding, LLM inference, production trust or generalization claim. Prior artifacts preserved. Source 69fe5381f4ae50830a0b3f0e7cc8e1074f56a7d08d18740c57bc041313d94ed9; manifest 1b8a12a88e6f1b92dd7cbde6b7bc98a7aa36805b20c7a14492f00e075b6fc0a1; corpus 77593beacda18682c055e0af53e8ae0f46cb2f84f8ba71ba30d4603329447ad9; model 7e732a8007d3540fb97441c593d0b8a37f5e0fedacf66d169ea972ec27f3b905; result 2f9958a4d2f86f5e05954ba70079481f675c52f4e2301dbd954b53fb6bd8a03a. Exit 0. No paid calls, new repo, dispatch or deployment; acceptance remains open.


## Consolidated Open Tasks (Merged 2026-12-13)

> Merged from archived sibling folders in `docs/projects/archived/consolidated-2026-12-13/` to enforce one active project per repository without losing open tasks.

### From `CODE_QUALITY_CARD` (16 open)
- [ ] Inspect card rendering on dark dashboard at 360px mobile viewport
- [ ] Inspect card rendering on dark dashboard at 768px tablet viewport
- [ ] Inspect card rendering on dark dashboard at 1280px desktop viewport
- [ ] Confirm complete eradication of legacy template code and simulated state
- [ ] Await operator authorization for git push and npm package publication
- [ ] Add `report --review-diagnostics [--json]`.
- [ ] Test it with passing, failing and stale reports.
- [ ] CQ-B02. Prove configuration, real check execution and cached report consumption through an installed owner on the Mac mini. Verify lock release and source/coverage evidence before card acceptance.
- [ ] CQ-C07. Mac mini: `npm install`, `npm test`, `code-quality report --json`, SSSS chunk validation against the real `ui-chunk` schema. Record raw results.
- [ ] CQ-C08. Host check: confirm the dashboard host handles the card's `run-check` event (the card no longer calls `host.run('check')`) and passes `view` to `code-quality-home`.
- [ ] CQ-C09. Save the chunk contract and the `check`→`config check` routing finding to Total Recall memory (`total-recall remember`); not possible in a session without a shell.
- [ ] Sync the bundled copy into Total Recall core and verify through the installed `code-quality-check`.
- [ ] Reports carry repository root and revision
- [ ] Foreign and ancestor reports refused
- [ ] Gates configured where required
- [ ] Missing tiers run and read

### From `GATE_COVERAGE` (13 open)
- [ ] Bundled plugin copy synced (held: syncing it alone makes core refuse mixed SSSS pins, see A-014)
- [ ] Commits recorded
- [ ] Release: SSSS 0.14.6 in core and every bundled plugin together, then code-quality 0.4.0 and SSSS plugin 0.2.3 in core's bundle (A-013, A-014)
- [ ] Commit and push: plugin, core hook, and each repository's `config.json`
- [ ] Owners to fix the four red gates
- [ ] a product web app: 6 of 869 tests and `ssss-bridge` fail, all from the uncommitted SSSS 0.11.2 → 0.14.6 pin in the working tree: four core types missing from the registry (`resource`, `role`, `trigger`, `thread`), four files importing SSSS by a non-physical path (`routers/pages.ts`, `routers/pwa.ts`, `SsssKernelBridge.ts`, `SsssSqlAdapters.ts`), and `asset` writes missing `name` and `encoding` (ai and brand integration tests)
- [ ] A-020: at source, tests run under `full` on the Mini; `run` refuses unreachable gates; `coverage` reports skipped tests as a failure
- [ ] A-020: run tests in a modular product app, a chat product app, openwiki and deepseek-harness
- [ ] Complete the release checks and publish the owner change.
- [ ] Verify current peer receipts after rollout and move the fleet collector to the designated global node.
- [ ] Observe live delivery and recovery for an expected heartbeat outage.
- [ ] Verify one genuine eligible failure through managed dispatch, independent gates and owner integration. Leave the repair watcher unconfigured until a scoped checkout is authorized.
- [ ] Reconcile Core's recorded gate list, sync the scaffold bundle, and update the release checklist. Core commit `6de2ec7f` changed the tracked gate and README.

| 2026-12-14T04:51:58.779Z | Antigravity | Thoughtfully merged 29 open task(s) from archived sibling project folders into VI_ADAPTIVE_EVALUATION | Verified zero open tasks lost during one-project-per-repo consolidation |
- 2026-12-16T03:51:18.503Z — ChatGPT: Align owner release identity for Core SSSS 0.16.0 dependency cohort (105/111; dependency fixtures and disk protection failures; release pending; no standalone plugin publication or deployment.)
- 2026-12-16T04:03:26.646Z — ChatGPT: Repair stale atomic-installer fixtures for owner contract changes (Standalone offline npm ci synthetic tarball proved successful. First external-drive run isolated four local dependency layout refusals and confirmed 3/7; corrected fixtures under retest. No live dependency policy changes.)
- 2026-12-16T04:17:47.767Z — Antigravity: Release verification of pending 0.4.8 changes; reran full gates on approved external scratch storage after five dependency tests hit disk protection (All four configured gates passed; zero findings, receipt ae790e2e-4e81-45e1-9200-cda51cc3f97f; disk safeguard unchanged. Commit, publication and propagation remain pending.)
- 2026-12-16T04:19:16.931Z — Antigravity: Released Code Quality 0.4.8 through guarded Git and Plugin Manager; fast-forwarded the live linked cloud checkout (Full four gates passed on external scratch, commit 039cbf0 pushed and verified against origin main, Store publish and mesh share succeeded; cloud checkout same commit and plugin-check passed. Cloud checkout lacks project gate configuration; offline peers and legacy skill consumers not verified.)
- 2026-12-16T04:23:03.711Z — Antigravity: Reconciled 0.4.8 propagation with Plugin Manager copy audit, local inventory refresh and mesh reachability; inspected legacy skill wrappers and deployment refusal (All 12 audited repositories resolve shared plugin, no duplicate installations. Origin main/tag both 039cbf0; local refresh and plugin-check passed. Cloud linked checkout already 039cbf0 and runtime check passed; cloud inventory refresh stopped by 30-second runner timeout. Three peers offline. Legacy repo-scoped skills refused sync; preserve local config, migrate obsolete runner shims through owner tooling. Coverage reports 16 active projects without coverage; separate owner remediation needed.)
- 2026-12-16T04:31:29.799Z — Antigravity: Reconciled all five owner documents for 0.4.8 release and consumer cleanup (Audit, PRD, architecture and development plan record actual release receipts, one shared implementation, four consumer configuration repairs, Portfolio Site migration, and unverified stages. EDDIE excluded. No runtime changes.)
- 2026-12-16T04:32:35.712Z — ChatGPT: Verify offline registry dependency recovery fixture (1/1 passed, 73.0s on external volume. Seven-case integration batch exceeded 100s timeout; full verification remains open.)
- 2026-12-16T04:33:04.401Z — ChatGPT: Preserve raw gate failure tail and exact gate selection in report reader (Pending verification)
- 2026-12-16T04:54:15.756Z — ChatGPT: Prepare Code Quality 0.4.9 release after full suite pass (npm test; pack dry run; manifest and skill version 0.4.9.)
