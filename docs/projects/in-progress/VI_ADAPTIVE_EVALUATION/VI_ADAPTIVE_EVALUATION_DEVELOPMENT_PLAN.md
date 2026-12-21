---
type: project_document
title: "Adaptive Evaluation plugin incubation — Development Plan"
tags: [project-management, verifiable-intelligence, VI_ADAPTIVE_EVALUATION]
timestamp: 2026-12-12T02:07:00Z
---

# VI_ADAPTIVE_EVALUATION — Development Plan

## CQ-ISOLATED-ADMISSION-01

Test isolated launcher marker, no optional capacity import for isolated runs, and active-only local registration. Synchronize the reviewed owner release into the bundled Core runner after Core dependency maintenance passes; verify the real isolated worker before declaring the warning resolved in production.

## CQ-RELEASE-EVIDENCE-01

Implement report --release-receipt ID --json, regression-test valid and negative fixtures, then wire Git, Project Manager and Plugin Manager through this owner contract. Keep signed SSSS event-chain persistence and deployed consumer acceptance separate.

## Cross-owner AI control integration — 2026-12-17 (IC-v2)

**Proposed interfaces:** IC-07/08. Shared research design: `tr-plugin-ai-safety:research/ai-control-integration-20261217.md` (SHA-256 `f4eb1188083a6fad1fa4992cba21f0324352a68176a0368a95728a4e4e49bf98`).

G0/G1 exact-source local harness, G2 faults, read-only Lab intake, G4 approved study. Preserve current transfer work; no new engine or job.


> **Project Prefix**: VI_ADAPTIVE_EVALUATION
> **Status**: In progress
> **Priority**: P1
> **Owner**: Future tr-plugin-adaptive-evaluation owns benchmark policy and datasets; Code Quality is incubation host and deterministic gate adapter; Metaharness owns execution
> **Intake**: 2026-12-11 (Denver); manual implementation authorized 2026-12-12.

Deploy: manual development and testing authorized; automated dispatch remains disabled.

## Dependency gates

Raw report regression fixed and targeted tests pass. Full plugin test suite and versioned release verification required before publication.

VI_UNIVERSAL_VERIFICATION_CONTRACT, VI_FORMAL_REASONING, existing Code Quality GATE_COVERAGE and Metaharness evaluation-batch; owner boundary approval before new plugin registration.

## Ordered work (not scheduled)
1. Audit existing quality gates/evaluation batches/profile selection and heldout overlap.
2. Define experiment manifest, receipt schema, metrics, reward boundaries and benchmark split policy.
3. Implement offline benchmark adapter and reproducible export; validate adversarial and counterfactual cases.
4. Run pilot under explicit capped budget and produce full reproducibility package.

## Evaluation protocol
E6 invalid reasoning, E7 checker compatibility, E9 RLVR verified dataset; cross-cutting measurement protocol for E1–E8. At least 100 heldout cases per experiment.
Use same held-out corpus, seeds, allowed models, total inference/tool/verification budget and hardware where practical. Record exact commits, registry and verifier locks, prompt/corpus digests, attempts, token/cache counts, wall time, CPU/GPU time, dollars, infrastructure failures, confidence intervals and verified success. Preregister primary metric, test negative controls and report null/negative results. Avoid tuning on hidden holdout.

## Acceptance and release gate
Same manifest/seed yields same deterministic fixtures; cost/time/accuracy accounting complete; known reward exploits rejected by independent checks; no development/holdout overlap by content/near-duplicate audit; dataset entries carry independently reproducible reward receipts or are excluded.

## Estimated costs and authority
40–70 engineering hours; local deterministic tests; proposed $30 later capped model evaluation. No budget approval inferred. Manual work proceeds after owner repository preflight; production deployment requires verification and authorization.

## Manual E6 calibration (2026-12-13)
Before measuring, pin formal v2 corpus/results and replay sources. Compare label-only acceptance with existing JS and independent Python replay on intact controls, missing evidence, incorrect subject binding, invalid derivation and unsupported format. Record all denominators, disagreement and failure counts. Keep published runners untouched; no paid inference or dispatch.

## E6 diagnostic evidence
2026-12-13 UTC — E6 diagnostic completed, Node v26.15.0 exit 0. Frozen formal v2 corpus: 120 subjects, 296 variants. Label-only oracle accepted 176 invalid justifications on true UNSAT outcomes; JS and independent Python rejected all 176, accepted 44/44 intact proofs, rejected 76/76 SAT/missing-evidence controls, and agreed 296/296. No heldout, paid-model, signed reward export or production acceptance claim. Source SHA256 7f57ab1bd33c09a4f830d465e5ad9f0a30b339f915a9610079746e5a1d610317; raw result e6-calibration-results.json SHA256 d9ede5dbae8167d93b713f51ac42a86202bf46dc8e358c2a90bad82452a87dd1.

## Counterfactual evaluation v1 evidence
2026-12-13 UTC — Counterfactual evaluation v1 preregistered and frozen before evaluation; 60 paired synthetic groups (120 subjects, 5–8 variables), separate from the 240 prior v1/v2 subjects (9–12 variables). Exact and clause-order-normalized overlap: zero; structurally related implication families remain, so no general semantic contamination or external blindness claim. Python exhaustive oracle agreed on all 120 labels; JS/Python replay agreed on 240/240 variants. Outcome-only grading accepted 120/120 invalid justifications with correct conclusions; dual replay plus SSSS receipt gate rejected all 180 nonqualifying variants, accepted 60/60 intact proofs, and rejected 360/360 forged-signature, revoked-key/receipt, stale, missing-dependency and evidence-binding controls. 60 fixture-only reward examples exported with ephemeral public key and signed receipts; 180 excluded. No provider calls, production trust grant, training, or dispatch. Manifest SHA256 017642d1950a4308db84b5641f51f424e092d15fccd9cfd96dbdc35dc7591ef0; corpus aa4e1accb8d7eca7d2eae349e0cf3f2d25a8e302854b94b18e81ff03dd2fc105; source 677e4c0b12183ac57374966ac3d8b5edc39242abdd13af216491aab79e1b187c; results 5d928483114acb813bc2ba4d567d59ef16d40d2ff0c72fe4eaadd9e7f291d53c. See e6-counterfactual-*v1.*. Runtime-specific prototype; full schema/ownership review, semantic near-duplicate audit, production trust isolation and externally blinded matched-budget evaluation remain open.

- 2026-12-13T04:51:55.042501+00:00 — E6 structural audit: 360 pinned synthetic subjects inspected; eight recognizer controls passed. All 120 evaluation subjects reduce to eight length/endpoint chain signatures, and all share the broad implication-chain family with 80 development subjects; 60 share the contradictory-endpoint family. Zero exact length/endpoint signature overlap does not establish structural independence. Frozen artifacts unchanged. This is a targeted structural diagnostic, not general semantic equivalence or external blinding. Next: preregister multiple non-chain SAT/UNSAT families, segregate by generator family, include adversarial overlap controls, compare static and learned methods under matched budgets. Do not overwrite v1.

- 2026-12-13T06:54:07.720452+00:00 — E6 family evaluation v2: preregistered frozen 72 synthetic subjects (36 SAT/UNSAT pairs; 12 transformed pairs each for pigeonhole, K4 three-colorability, and XOR conflict). All 72 labels verified by exhaustive oracle; each of three methods independently verified 36/36 UNSAT and accepted 0/36 SAT; 144 candidate replays agreed. Exhaustive/fixed/adaptive verified proof bytes: 112620/13174/13438; fixed 88.3% smaller than exhaustive, adaptive 88.1% smaller, adaptive 2.0% larger than fixed. Equal coverage; no adaptive advantage established. Median worker wall milliseconds (including launch): {'exhaustive': 62.97, 'resolution': 62.82, 'adaptive': 63.22}. Three distinct generator templates, not 36 independent families; transforms are correlated. No exact/normalized overlap with pinned 360 earlier subjects; no general semantic independence, external blinding, learned model, or production trust claim. Prior artifacts preserved. Next: diversify base templates within each family; freeze family-level train/validation/test policy and compare learned versus static selection only with explicit inference budget.

- 2026-12-13T06:58:16.687201+00:00 — E6 selector v3: frozen 72 new synthetic subjects, 12 base templates in three generator families (cardinality, independent set, dependent XOR network); 36 SAT/UNSAT pairs. A fitted 1-nearest-neighbor selector trained only on the 36 verified UNSAT v2 cases, using prespecified syntax features and proof-byte objective, was evaluated without test tuning. Both static methods and offline selected outcomes verified 36/36 UNSAT, 0/36 false accepts; 72 independent candidate replays agreed. Fixed/adaptive/selector proof bytes 17790/17310/17790; adaptive 2.7% smaller than fixed. Training comparison counts {'tie': 22, 'fixed_smaller': 14}; test comparison counts {'tie': 22, 'fixed_smaller': 5, 'adaptive_smaller': 9}; retrospective per-case best-method lower bound 17202 bytes (not deployable baseline). All training labels chose fixed, so the fitted selector collapsed to fixed on all 72 test cases; no learning advantage demonstrated. Exact/order-normalized overlap excluded against 432 prior subjects. Graph and XOR themes remain related; transformations and templates are correlated. Offline counterfactual reuse, not measured end-to-end selector latency; no external blindness, LLM inference, production trust or generalization claim. Next: preregister diversified training set with both methods winning, preserve v3 as a diagnostic, and evaluate on a new untouched test corpus with actual one-attempt execution.

- 2026-12-13T07:17:29.053424+00:00 — E6 selector v4: frozen 48 new synthetic subjects (24 SAT/UNSAT pairs, 12 templates across cycle exact cover, circuit equivalence miters and strict ordering). Training combines frozen v2/v3 results: 63 fixed and 9 adaptive target labels. Each of three policies executed one separate worker attempt per case under identical worker limits; 144 invocations, 72 independent candidate replays agreed. All three verified 24/24 UNSAT and accepted 0/24 SAT. Fixed/adaptive/selector evidence bytes 6570/6500/6570; adaptive 1.1% smaller. Test comparison counts {'tie': 17, 'fixed_smaller': 3, 'adaptive_smaller': 4}. The fitted selector still chose fixed on all 48 cases, despite diverse targets. No selector benefit demonstrated. Median worker-plus-selection wall ms {'resolution': 86.28, 'adaptive': 80.66, 'selector': 84.45}; median selector choice overhead 0.12 ms. Exact/order-normalized overlap excluded against 504 prior subjects; related SAT/graph concepts and correlated transforms remain. Timing excludes independent batch replay and is not a controlled end-to-end latency claim. No external blinding, LLM inference, production trust or generalization claim. Prior artifacts preserved. Next: report stratified class imbalance and feature collisions, establish a preregistered family-grouped validation protocol and compare calibrated abstention with static routing before further test spending.


## Code Quality release and consumer consolidation
- [x] Verify four owner gates, push commit 039cbf0 and tag v0.4.8, publish and share through Plugin Manager.
- [x] Verify linked Mac mini and cloud runtime; audit twelve registered local consumers for duplicate plugin installs.
- [x] Repair missing/unrecorded gate configurations in PAT, CarbonX DNA, Documenso and Hedgehog; verify readback.
- [x] Remove Portfolio Site's duplicate runner, detector and reporter; update all five owning project documents and preserve gate configuration.
- [ ] Verify Portfolio Site full gates and integrate the scoped cleanup; migrate other legacy executables only after dependency/reference audit and owner documentation.
- [ ] Reconcile Festech configuration drift without losing authored changes; resolve remaining active coverage gaps with the owning projects.
- [ ] Verify cloud inventory refresh and remaining mesh peers; reconcile the core bundle and every registered consumer before declaring fleet completion.

## Managed creation provisioning receipt
Provisioning regression tests passed. Synchronize the versioned owner bundle and verify Core integration. Full owner and exact Core release gates remain required.

Implement and test private pnpm workspace inventory and frozen install selection, invalid/public package rejection, linked path protection and staged manifest binding. Run focused snapshot tests and real FESTECH dry-run. Cloud test capacity and actual remote execution are separate acceptance; do not publish or deploy.

Private source snapshot repair and real dry-run acceptance complete; full plugin gate and remote transfer/installation not verified. Next: verify exact source receipt and sanctioned cloud destination isolation, remote capacity and package-manager availability, then transfer source-only snapshot with omitted environment files and verify SHA-256 on receiving host before lifecycle-enabled tests. Resolve FESTECH Code Quality config drift without removing gates. Preserve local checkout/cache; do not deploy or start MetaHarness.

Implement scope filtering with regression tests and repeat dry-run for a narrow FESTECH source inventory. Repair bounded transport deadline and independently verify received manifest before execution. Use isolated runtime with pinned pnpm; never install on shared root host. Preserve production workloads and avoid MetaHarness.

Scoped transfer complete and checksum verified. Next provision a resource-limited isolated test environment with pinned pnpm and safe test fixtures; run lifecycle-enabled frozen install there and verify source receipt before REL-02 tests. Owner full gate remains outstanding; fast gate passed before scope/transport follow-up. No deploy or MetaHarness.

## Cloudroom concurrency acceptance
1. Add deterministic concurrent remote fixture and isolation-readiness probe; unit-test invalid/missing/serial receipts.
2. Verify actual simultaneous remote terminal execution and cleanup; record live evidence and resource capacity.
3. Integrate reviewed scoped source snapshot into a pinned isolated runtime; retain complete gate verdicts, immutable receipts, admission and failure handling. Verify two actual independent repo gate runs before enabling the fleet default. No release until verified.

- [x] Implement and live-verify concurrent Cloudroom deterministic terminal controls, expected failure handling and cleanup (18/18 focused tests).
- [ ] Provision verified isolated runtime on the approved Cloudroom execution node; bind source/configuration identity, dependency lock and resources, then run actual repository gates concurrently and integrate receipts. Current Docker/user namespace probes fail, podman/bwrap absent. Preserve the shared host lock and do not expose harness login state.


### 2026-12-17 — Isolated concurrent repository gates
Implemented and proved two concurrent full Cloudroom plugin gate runs. Next qualification: pinned dependency-prepared images for locked dependency projects, canonical clean-revision report binding, release packaging and fleet rollout; maintain explicit source-review boundary. No MetaHarness or local lock stealing.


### 2026-12-17 — Persistent isolated execution policy and npm image preparation
Saved policy and public npm dependency preparation implemented; 25 focused tests passed, owner plugin compliance and diff checks passed. Prepared image verified. Full owner gate currently requires failure diagnosis, clean revision/report binding and deployment qualification. Do not automatically enable on every project without reviewed source scope and a compatible image.


### 2026-12-17 — Current dependency image and full-gate qualification repairs
Repaired tagged image retention, scratch execution, current-lock binding, reviewed starter-vault fixture scope and missing UI chunks; verify full rerun before release. Resolve the lifecycle audit's existing .mjs Home false positive in its owner rather than creating a duplicate Home. Preserve user work and MetaHarness disabled.


### 2026-12-17 — Committed Cloudroom qualification
Commit-source reconstruction and refusal tests passed; qualify the committed candidate on the actual Cloudroom host before publication.

D3 adapter: Test effects against the real manifest, verify owner gates and distinguish generated wrappers from existing migrated records.
