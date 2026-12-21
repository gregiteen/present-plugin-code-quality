---
type: project_document
title: "Adaptive Evaluation plugin incubation — Architecture"
tags: [project-management, verifiable-intelligence, VI_ADAPTIVE_EVALUATION]
timestamp: 2026-12-12T02:07:00Z
---

# VI_ADAPTIVE_EVALUATION — Architecture

## CQ-ISOLATED-ADMISSION-01

The Cloudroom launcher marks its isolated runner process explicitly. That marker skips only optional MetaHarness load accounting, not gate admission or verdict checks. Local optional capacity imports require activeRequired:true.

## CQ-RELEASE-EVIDENCE-01

Use the existing committed-source inspection, dependency input checks and worker verifier. Resolve receipt only within the checkout's private reports directory. Return a redacted binding with receipt SHA256; never synthesize local latest.json. The successful run path writes the binding to a separate owner-native SSSS PluginStateStore ledger using the run ID as idempotency key. Report consumers require exact readback; legacy raw JSON is insufficient and no automatic backfill is allowed. Local evidence integrity is not a cryptographic remote attestation.

## Cross-owner AI control integration — 2026-12-17 (IC-v2)

**Proposed interfaces:** IC-07/08. Shared research design: `tr-plugin-ai-safety:research/ai-control-integration-20261217.md` (SHA-256 `f4eb1188083a6fad1fa4992cba21f0324352a68176a0368a95728a4e4e49bf98`).

Code Quality deterministic gates/snapshot/adaptive infrastructure incubation; Lab safety scoring, VI proof replay. Future adaptive plugin boundary remains explicit.


> **Project Prefix**: VI_ADAPTIVE_EVALUATION
> **Status**: In progress
> **Priority**: P1
> **Owner**: Future tr-plugin-adaptive-evaluation owns benchmark policy and datasets; Code Quality is incubation host and deterministic gate adapter; Metaharness owns execution
> **Intake**: 2026-12-11 (Denver); manual implementation authorized 2026-12-12.

## Proposed design

The raw report reader preserves bounded head/tail output, labels omitted content, and flushes stdout before exit. Existing repository identity checks remain intact.

Do not replace Code Quality or Metaharness runners. New plugin owns benchmark generation/selection policy, measurement schema, evaluation receipts and data export. Adapt existing runner/gate receipts; freeze holdout and budget, use stratified adaptive selection for development only; maintain a static held-out test for unbiased comparison.

## Contract boundary
Canonical SSSS records and immutable evidence, versioned receipts bound to exact subject/statement, dependencies, verifier and trust policy. Derived indexes and UI are disposable. Model output is untrusted until appropriate independent checks. Formal proof, empirical evidence, semantic fidelity, provenance and confidence are separate dimensions; never coerce unknown to verified.

## Dependencies and ownership
VI_UNIVERSAL_VERIFICATION_CONTRACT, VI_FORMAL_REASONING, existing Code Quality GATE_COVERAGE and Metaharness evaluation-batch; owner boundary approval before new plugin registration.

## Threat model and mitigations
Reward hacking, data leakage, benchmark poisoning, hidden holdout exposure, fabricated receipts, metric cherry-picking, untrusted code. Signed/pinned corpus, isolated checker, independent heldout, immutable negatives and failure categories; no automatic training or external data publication.

## Compatibility and failure behavior
Additive/versioned changes, explicit unsupported state, no silent promotion, backwards fixtures, idempotent replay, access control and revocation. Reconcile exact adapter capabilities and code paths during full audit before schema freeze.

## E6 calibration interface (2026-12-13)
Read only the frozen formal v2 corpus/results and retained evidence; pin source and corpus identities. Compare claimed outcome alone with independent JS/Python proof replay for intact controls and deterministic invalid-evidence variants. No reward export or execution integration; fixture-only calibration, not a fresh holdout.

## E6 diagnostic evidence
2026-12-13 UTC — E6 diagnostic completed, Node v26.15.0 exit 0. Frozen formal v2 corpus: 120 subjects, 296 variants. Label-only oracle accepted 176 invalid justifications on true UNSAT outcomes; JS and independent Python rejected all 176, accepted 44/44 intact proofs, rejected 76/76 SAT/missing-evidence controls, and agreed 296/296. No heldout, paid-model, signed reward export or production acceptance claim. Source SHA256 7f57ab1bd33c09a4f830d465e5ad9f0a30b339f915a9610079746e5a1d610317; raw result e6-calibration-results.json SHA256 d9ede5dbae8167d93b713f51ac42a86202bf46dc8e358c2a90bad82452a87dd1.

## Counterfactual evaluation v1 evidence
2026-12-13 UTC — Counterfactual evaluation v1 preregistered and frozen before evaluation; 60 paired synthetic groups (120 subjects, 5–8 variables), separate from the 240 prior v1/v2 subjects (9–12 variables). Exact and clause-order-normalized overlap: zero; structurally related implication families remain, so no general semantic contamination or external blindness claim. Python exhaustive oracle agreed on all 120 labels; JS/Python replay agreed on 240/240 variants. Outcome-only grading accepted 120/120 invalid justifications with correct conclusions; dual replay plus SSSS receipt gate rejected all 180 nonqualifying variants, accepted 60/60 intact proofs, and rejected 360/360 forged-signature, revoked-key/receipt, stale, missing-dependency and evidence-binding controls. 60 fixture-only reward examples exported with ephemeral public key and signed receipts; 180 excluded. No provider calls, production trust grant, training, or dispatch. Manifest SHA256 017642d1950a4308db84b5641f51f424e092d15fccd9cfd96dbdc35dc7591ef0; corpus aa4e1accb8d7eca7d2eae349e0cf3f2d25a8e302854b94b18e81ff03dd2fc105; source 677e4c0b12183ac57374966ac3d8b5edc39242abdd13af216491aab79e1b187c; results 5d928483114acb813bc2ba4d567d59ef16d40d2ff0c72fe4eaadd9e7f291d53c. See e6-counterfactual-*v1.*. Runtime-specific prototype; full schema/ownership review, semantic near-duplicate audit, production trust isolation and externally blinded matched-budget evaluation remain open.

- 2026-12-13T04:51:55.042501+00:00 — E6 structural audit: 360 pinned synthetic subjects inspected; eight recognizer controls passed. All 120 evaluation subjects reduce to eight length/endpoint chain signatures, and all share the broad implication-chain family with 80 development subjects; 60 share the contradictory-endpoint family. Zero exact length/endpoint signature overlap does not establish structural independence. Frozen artifacts unchanged. This is a targeted structural diagnostic, not general semantic equivalence or external blinding. Standalone read-only recognizer uses unit endpoints and binary implication edges; ignores extra clauses of length >=3 for broad family comparison. Source and result hashes bind the audit.

- 2026-12-13T06:54:07.720452+00:00 — E6 family evaluation v2: preregistered frozen 72 synthetic subjects (36 SAT/UNSAT pairs; 12 transformed pairs each for pigeonhole, K4 three-colorability, and XOR conflict). All 72 labels verified by exhaustive oracle; each of three methods independently verified 36/36 UNSAT and accepted 0/36 SAT; 144 candidate replays agreed. Exhaustive/fixed/adaptive verified proof bytes: 112620/13174/13438; fixed 88.3% smaller than exhaustive, adaptive 88.1% smaller, adaptive 2.0% larger than fixed. Equal coverage; no adaptive advantage established. Median worker wall milliseconds (including launch): {'exhaustive': 62.97, 'resolution': 62.82, 'adaptive': 63.22}. Three distinct generator templates, not 36 independent families; transforms are correlated. No exact/normalized overlap with pinned 360 earlier subjects; no general semantic independence, external blinding, learned model, or production trust claim. Prior artifacts preserved. Reused pinned formal worker and two independent checker implementations; same per-method CPU/wall/heap/evidence budgets, rotated method order.

- 2026-12-13T06:58:16.687201+00:00 — E6 selector v3: frozen 72 new synthetic subjects, 12 base templates in three generator families (cardinality, independent set, dependent XOR network); 36 SAT/UNSAT pairs. A fitted 1-nearest-neighbor selector trained only on the 36 verified UNSAT v2 cases, using prespecified syntax features and proof-byte objective, was evaluated without test tuning. Both static methods and offline selected outcomes verified 36/36 UNSAT, 0/36 false accepts; 72 independent candidate replays agreed. Fixed/adaptive/selector proof bytes 17790/17310/17790; adaptive 2.7% smaller than fixed. Training comparison counts {'tie': 22, 'fixed_smaller': 14}; test comparison counts {'tie': 22, 'fixed_smaller': 5, 'adaptive_smaller': 9}; retrospective per-case best-method lower bound 17202 bytes (not deployable baseline). All training labels chose fixed, so the fitted selector collapsed to fixed on all 72 test cases; no learning advantage demonstrated. Exact/order-normalized overlap excluded against 432 prior subjects. Graph and XOR themes remain related; transformations and templates are correlated. Offline counterfactual reuse, not measured end-to-end selector latency; no external blindness, LLM inference, production trust or generalization claim. Pinned source, training results, model and corpus; no test labels used by selector.

- 2026-12-13T07:17:29.053424+00:00 — E6 selector v4: frozen 48 new synthetic subjects (24 SAT/UNSAT pairs, 12 templates across cycle exact cover, circuit equivalence miters and strict ordering). Training combines frozen v2/v3 results: 63 fixed and 9 adaptive target labels. Each of three policies executed one separate worker attempt per case under identical worker limits; 144 invocations, 72 independent candidate replays agreed. All three verified 24/24 UNSAT and accepted 0/24 SAT. Fixed/adaptive/selector evidence bytes 6570/6500/6570; adaptive 1.1% smaller. Test comparison counts {'tie': 17, 'fixed_smaller': 3, 'adaptive_smaller': 4}. The fitted selector still chose fixed on all 48 cases, despite diverse targets. No selector benefit demonstrated. Median worker-plus-selection wall ms {'resolution': 86.28, 'adaptive': 80.66, 'selector': 84.45}; median selector choice overhead 0.12 ms. Exact/order-normalized overlap excluded against 504 prior subjects; related SAT/graph concepts and correlated transforms remain. Timing excludes independent batch replay and is not a controlled end-to-end latency claim. No external blinding, LLM inference, production trust or generalization claim. Prior artifacts preserved. Separate invocations, rotated order, pinned training/model/corpus and independent proof verification; no test feedback into policy.


## Release and consumer boundary (0.4.8)
Plugin Manager resolves the shared linked checkout; the plugin owns runner, detection, reporting, machine-wide admission and receipts. Project brains retain independent gate configuration records. Version 0.4.8 synchronizes CLI help handling, package inventory validation and owner dependency contract tests. Deploy by verified fast-forward of existing linked checkouts, not copied runners. Legacy repository skill files must be migrated by reference and configuration audit, preserving project-specific gate utilities. Store publication and a local pass are not proof of mesh-wide deployment.

## Managed creation provisioning receipt
Keep gate configuration and reconciliation in Code Quality's existing ensureGates owner; provisionProject validates state and gate IDs and preserves explicit dry-run semantics. No independent gate engine.

Keep one snapshot command and existing inventory contract. Distinguish versionless private workspace from publishable package; preserve root manifest bytes. Resolve frozen remote install command from manifest/lock, and bind manifest to actual staged bytes. Keep linked-repo source-relative deny checks. Tests use isolated fixtures and injected remote transport.

Snapshot now deduplicates destination paths, checks linked plugin source-relative live state, rejects unsafe parent destination names, computes the manifest from staged bytes and compares against source before transport. Explicit omission flags preserve default deny behavior; gate configuration and curated scaffold seeds retained. Installer command derives from pinned matching manager. CLI help and owner skill updated. This is path-based selection, not a comprehensive content-secret scan or proof of remote isolation.

Extend existing snapshot inventory with normalized exact path-or-descendant inclusion/exclusion filters before copy. Do not include app data merely because Git tracks it. Keep denied-file checks for selected paths, and omit live application state outside the explicit source scope. No global file mutations.

Snapshot command now declares a bounded 1200000ms CLI allowance, bounded transport subprocess, fresh private source-only destination, and receiving SHA-256 check. Source-only avoids rsync --delete and preserves destination owner. Explicit scoped selection does not prove absence of secrets in file contents. Cloud install must use separately isolated pinned runtime, not the shared host.

## Cloudroom test backend boundary
Use the Cloudroom owner runtime module through Total Recall plugin resolution and Auth. Introduce a separate readiness/smoke command with two independently opened terminal receipts; require overlap, unique scratch directories, pass/fail controls and closure. A subsequent source-bound execution path must use verified scoped snapshots, separate resource-limited containers and existing Code Quality verdict/receipt contracts; no global-lock bypass on the shared agent host.


### 2026-12-17 — Isolated concurrent repository gates
The Code Quality run backend validates authenticated Cloudroom placement and uses the existing snapshot transfer over Mesh. Operator-owned Docker on the self-hosted Linux Core host provides two flock-admitted workers, private tmpfs, unprivileged identity, no network/capabilities/host brain/Docker socket, resource caps and cleanup. Existing bundled runner executes unchanged gates; separate source-bound receipts preserve full coverage and runtime digest without overwriting canonical release receipts.


### 2026-12-17 — Persistent isolated execution policy and npm image preparation
Repository config schema accepts an explicit cloudroom object with node, pinned image and reviewed include/exclude paths. The normal run CLI resolves it; explicit backend remains supported. Preparation transfers only the two npm inputs and runs a bounded nonroot network-enabled registry install without lifecycle scripts or host mounts. A separate offline gate worker validates image labels and both input hashes, copies the bounded dependency tree into private tmpfs, and uses the existing dependency owner's version check. Large prepared workers reserve both slots, 1536 MiB memory and 1024 MiB scratch; lightweight workers retain two-slot concurrency. No host lock bypass, secret forwarding or agent execution. Other package managers need their own qualification.


### 2026-12-17 — Current dependency image and full-gate qualification repairs
Preparation now tags its immutable image by package, lock and base digest; image metadata includes all three hashes. Gate worker scratch /tmp explicitly permits executable fixtures without setuid or device access. Private bounded raw report output is persisted with the corresponding per-run JSON; do not conflate it with canonical clean-revision evidence.


### 2026-12-17 — Committed Cloudroom qualification
Committed mode transfers a SHA-256-verified minimal Git pack of the chosen commit/tree/blob objects, not the host .git directory. Worker reconstructs a shallow checkout, verifies revision/tree and clean state before and after all configured gates. Local source must still match on return.

D3 adapter: plugin.json owns wrapper effects. Report reads evidence; check writes reports and test runs repository code. Match the corresponding namespace operations.
