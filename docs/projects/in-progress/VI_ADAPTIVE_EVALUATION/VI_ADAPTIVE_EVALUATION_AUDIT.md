---
type: project_document
title: "Adaptive Evaluation plugin incubation — Audit"
tags: [project-management, verifiable-intelligence, VI_ADAPTIVE_EVALUATION]
timestamp: 2026-12-12T02:07:00Z
---

# VI_ADAPTIVE_EVALUATION — Audit

## CQ-ISOLATED-ADMISSION-01

The 0.4.11 Cloudroom full gate passed but emitted a MetaHarness admission import failure. The worker already holds independent host admission slots and Docker resource limits; the local runner loads MetaHarness capacity without requiring active status.

## CQ-RELEASE-EVIDENCE-01

Cloudroom stores separate cq-UUID receipts; existing report readers consume local latest.json and gate-runs.jsonl. Release consumers lack a source-bound read contract.

## Cross-owner AI control integration — 2026-12-17 (IC-v2)

**Proposed interfaces:** IC-07/08. Shared research design: `tr-plugin-ai-safety:research/ai-control-integration-20261217.md` (SHA-256 `f4eb1188083a6fad1fa4992cba21f0324352a68176a0368a95728a4e4e49bf98`).

Active adaptive evaluation incubation distinct from historical Code Quality project; transfer integrity does not prove benchmark validity.


> **Project Prefix**: VI_ADAPTIVE_EVALUATION
> **Status**: In progress
> **Priority**: P1
> **Owner**: Future tr-plugin-adaptive-evaluation owns benchmark policy and datasets; Code Quality is incubation host and deterministic gate adapter; Metaharness owns execution
> **Intake**: 2026-12-11 (Denver); manual implementation authorized 2026-12-12.

**Audit status**: Partial — targeted source review; full code/branch/test coverage pending.

## Evidence and current capabilities

Raw gate output previously omitted terminal diagnostics for noisy test runs; exact gate selection and bounded head/tail output now verified with 10/10 report-binding tests.

tr-plugin-code-quality/core/check.mjs implements one-shot, sequential, fail-closed locked quality checks and receipt reporting. tr-plugin-meta-harness/src/evaluation-batch.mjs already compares distinct full commits across two distinct mesh nodes with pinned corpus hash, dependency locks and explicit incomplete verdict; existing model-profile evals documented in TR openwiki/metaharness.md. Dec 3 preprint https://arxiv.org/abs/2612.06002 and Dec 7 https://arxiv.org/abs/2612.10679 motivate process checks. No dedicated adaptive-evaluation repo found in registered names.

## Gap and duplication controls
Existing quality and profile evaluation are not generic dynamic benchmark selection, semantic-equivalence or adversarial reward-hacking tests. Need inspect evaluation-cases, model-profile code and other relevant branches before designing shared interface.

## Dependencies and blockers
VI_UNIVERSAL_VERIFICATION_CONTRACT, VI_FORMAL_REASONING, existing Code Quality GATE_COVERAGE and Metaharness evaluation-batch; owner boundary approval before new plugin registration.

Existing work must not be replaced or duplicated. Audit all relevant branches, stashes, worktrees, source/tests and project documents; identify exact revision, classify overlap, and map each obligation to its existing owner. The current source and prior test receipts are evidence, not proof of live deployment. No test execution or implementation was authorized in this intake.

## Security
Reward hacking, data leakage, benchmark poisoning, hidden holdout exposure, fabricated receipts, metric cherry-picking, untrusted code. Signed/pinned corpus, isolated checker, independent heldout, immutable negatives and failure categories; no automatic training or external data publication.

## Research hypothesis
H5: process-level/adversarial verification lowers false acceptance of plausible invalid answers by >=30% relative to outcome-only checking at comparable budget; quantify false rejection and verifier overhead.

## Scope disposition
Active research workstream. Keep this dossier in progress until its acceptance criteria are verified. Reconcile overlapping owner tasks by reference, without duplicating execution or archiving unfinished work. New-plugin ownership and registration remain subject to approval.

## Targeted continuation audit (2026-12-13)
Code Quality check.mjs uses shared fail-closed locks; report-data.mjs distinguishes infrastructure and blocking findings. Metaharness evaluation-batch.mjs validates commit/lock/corpus and uses incomplete verdict on infrastructure failure; evaluation-cases.mjs and model-profile-evaluation.mjs already own execution/profile evaluation. Both owner worktrees contain concurrent modifications. Reuse formal v2 retained artifacts without modifying either runner; full branch/split reconciliation remains pending.

## E6 diagnostic evidence
2026-12-13 UTC — E6 diagnostic completed, Node v26.15.0 exit 0. Frozen formal v2 corpus: 120 subjects, 296 variants. Label-only oracle accepted 176 invalid justifications on true UNSAT outcomes; JS and independent Python rejected all 176, accepted 44/44 intact proofs, rejected 76/76 SAT/missing-evidence controls, and agreed 296/296. No heldout, paid-model, signed reward export or production acceptance claim. Source SHA256 7f57ab1bd33c09a4f830d465e5ad9f0a30b339f915a9610079746e5a1d610317; raw result e6-calibration-results.json SHA256 d9ede5dbae8167d93b713f51ac42a86202bf46dc8e358c2a90bad82452a87dd1.

## Counterfactual evaluation v1 evidence
2026-12-13 UTC — Counterfactual evaluation v1 preregistered and frozen before evaluation; 60 paired synthetic groups (120 subjects, 5–8 variables), separate from the 240 prior v1/v2 subjects (9–12 variables). Exact and clause-order-normalized overlap: zero; structurally related implication families remain, so no general semantic contamination or external blindness claim. Python exhaustive oracle agreed on all 120 labels; JS/Python replay agreed on 240/240 variants. Outcome-only grading accepted 120/120 invalid justifications with correct conclusions; dual replay plus SSSS receipt gate rejected all 180 nonqualifying variants, accepted 60/60 intact proofs, and rejected 360/360 forged-signature, revoked-key/receipt, stale, missing-dependency and evidence-binding controls. 60 fixture-only reward examples exported with ephemeral public key and signed receipts; 180 excluded. No provider calls, production trust grant, training, or dispatch. Manifest SHA256 017642d1950a4308db84b5641f51f424e092d15fccd9cfd96dbdc35dc7591ef0; corpus aa4e1accb8d7eca7d2eae349e0cf3f2d25a8e302854b94b18e81ff03dd2fc105; source 677e4c0b12183ac57374966ac3d8b5edc39242abdd13af216491aab79e1b187c; results 5d928483114acb813bc2ba4d567d59ef16d40d2ff0c72fe4eaadd9e7f291d53c. See e6-counterfactual-*v1.*. Runtime-specific prototype; full schema/ownership review, semantic near-duplicate audit, production trust isolation and externally blinded matched-budget evaluation remain open.

- 2026-12-13T04:51:55.042501+00:00 — E6 structural audit: 360 pinned synthetic subjects inspected; eight recognizer controls passed. All 120 evaluation subjects reduce to eight length/endpoint chain signatures, and all share the broad implication-chain family with 80 development subjects; 60 share the contradictory-endpoint family. Zero exact length/endpoint signature overlap does not establish structural independence. Frozen artifacts unchanged. This is a targeted structural diagnostic, not general semantic equivalence or external blinding. Existing v1 reward-safety measurements remain valid as fixture diagnostics, not evidence of unseen-family generalization.

- 2026-12-13T06:54:07.720452+00:00 — E6 family evaluation v2: preregistered frozen 72 synthetic subjects (36 SAT/UNSAT pairs; 12 transformed pairs each for pigeonhole, K4 three-colorability, and XOR conflict). All 72 labels verified by exhaustive oracle; each of three methods independently verified 36/36 UNSAT and accepted 0/36 SAT; 144 candidate replays agreed. Exhaustive/fixed/adaptive verified proof bytes: 112620/13174/13438; fixed 88.3% smaller than exhaustive, adaptive 88.1% smaller, adaptive 2.0% larger than fixed. Equal coverage; no adaptive advantage established. Median worker wall milliseconds (including launch): {'exhaustive': 62.97, 'resolution': 62.82, 'adaptive': 63.22}. Three distinct generator templates, not 36 independent families; transforms are correlated. No exact/normalized overlap with pinned 360 earlier subjects; no general semantic independence, external blinding, learned model, or production trust claim. Prior artifacts preserved.

- 2026-12-13T06:58:16.687201+00:00 — E6 selector v3: frozen 72 new synthetic subjects, 12 base templates in three generator families (cardinality, independent set, dependent XOR network); 36 SAT/UNSAT pairs. A fitted 1-nearest-neighbor selector trained only on the 36 verified UNSAT v2 cases, using prespecified syntax features and proof-byte objective, was evaluated without test tuning. Both static methods and offline selected outcomes verified 36/36 UNSAT, 0/36 false accepts; 72 independent candidate replays agreed. Fixed/adaptive/selector proof bytes 17790/17310/17790; adaptive 2.7% smaller than fixed. Training comparison counts {'tie': 22, 'fixed_smaller': 14}; test comparison counts {'tie': 22, 'fixed_smaller': 5, 'adaptive_smaller': 9}; retrospective per-case best-method lower bound 17202 bytes (not deployable baseline). All training labels chose fixed, so the fitted selector collapsed to fixed on all 72 test cases; no learning advantage demonstrated. Exact/order-normalized overlap excluded against 432 prior subjects. Graph and XOR themes remain related; transformations and templates are correlated. Offline counterfactual reuse, not measured end-to-end selector latency; no external blindness, LLM inference, production trust or generalization claim.

- 2026-12-13T07:17:29.053424+00:00 — E6 selector v4: frozen 48 new synthetic subjects (24 SAT/UNSAT pairs, 12 templates across cycle exact cover, circuit equivalence miters and strict ordering). Training combines frozen v2/v3 results: 63 fixed and 9 adaptive target labels. Each of three policies executed one separate worker attempt per case under identical worker limits; 144 invocations, 72 independent candidate replays agreed. All three verified 24/24 UNSAT and accepted 0/24 SAT. Fixed/adaptive/selector evidence bytes 6570/6500/6570; adaptive 1.1% smaller. Test comparison counts {'tie': 17, 'fixed_smaller': 3, 'adaptive_smaller': 4}. The fitted selector still chose fixed on all 48 cases, despite diverse targets. No selector benefit demonstrated. Median worker-plus-selection wall ms {'resolution': 86.28, 'adaptive': 80.66, 'selector': 84.45}; median selector choice overhead 0.12 ms. Exact/order-normalized overlap excluded against 504 prior subjects; related SAT/graph concepts and correlated transforms remain. Timing excludes independent batch replay and is not a controlled end-to-end latency claim. No external blinding, LLM inference, production trust or generalization claim. Prior artifacts preserved. Class imbalance and syntax-only nearest neighbor do not justify production routing.


## Code Quality 0.4.8 release and consumer audit (2026-12-16 UTC)
The owner release fixes CLI help without a brain, npm snapshot inventory parsing and dependency-test fixtures, and aligns SSSS 0.17.0 / Total Recall 3.52.27. Full gates passed with external scratch (receipt ae790e2e-4e81-45e1-9200-cda51cc3f97f); the internal volume failed five restoration fixtures because of disk protection. No protection was disabled. GitHub main and tag v0.4.8 resolve to 039cbf0; Plugin Store publish/share and linked cloud fast-forward passed. Cloud inventory refresh timed out; three peers were offline. Twelve local consumers resolve the shared plugin, but repository-local skill executables still require reference-aware cleanup. PAT, CarbonX DNA, Documenso and Hedgehog gate configurations were repaired and read back; Portfolio Site removed 934 duplicate runner lines and retained five valid gates. Fleet completion is not established.

## Managed creation provisioning receipt
Provision hook previously classified drifted gate configuration as successful. Repaired owner core/provision.mjs to require nonempty gate IDs and configured state, or a matching explicit dry-run plan. Drifted, invalid and no-brain states now fail; both config layers remain intact. 14/14 ensure/provision tests passed, PID 26430 exit 0; plugin-check passed. Runtime version advanced 0.4.10.

## Source snapshot infrastructure correction (2026-12-17)
FESTECH snapshot dry run failed because npm pack requires name and version even for a private versionless workspace. commands/snapshot.mjs additionally always invokes npm ci remotely, incompatible with pnpm frozen lockfiles. Existing tests establish git inventory, package extras, linked plugins, path deny and timestamps. Fix in Code Quality owner as shared evaluation infrastructure, not a new project or manifest workaround.

Snapshot repair verified: 24/24 snapshot and CLI-help tests pass; plugin-check and git diff --check pass. Real FESTECH dry run: 5804 files, 205051415 bytes, 3214 live-state paths excluded, four environment paths omitted, no warnings, pnpm install --frozen-lockfile. Explicit pnpm pin controls selection despite retained package-lock.json; absent/ambiguous pin or missing matching lock still fails closed. Default refusal preserved. Cloud capacity observed 46.72GB, Mac mini 19.57GB. No actual transfer or remote installation. Fast owner gate refused machine-wide active PID 43072 (exit 3), not stolen.

Snapshot transfer follow-up: fast owner gate 3/3 passed. 30-second wrapper interrupted actual transfer; received checksum inventory incomplete and exposed application vault and generated database directories in the selected inventory. Removed only the new remote test directory and verified absence. No code ran there. Path-based Git inventory alone is insufficient for application source privacy.

Scoped retry: 1236 files, 55894443 bytes, 3214 brain-state omissions, 4 environment omissions, 4568 further scope omissions. Owner timeout metadata corrected; 27 snapshot/help tests, plugin-check and diff check pass. Scoped fresh destination transfer exit 0 in 18.66s; receiving manifest verification passed, digest 4714be980b9d0fd65c395f0d052106e696fc84e5e32ec6e011cd7754dc5043d6. Prior partial copy removed. No host install. Cloud has 44GiB free, Docker available, host pnpm 10.34.4 incompatible with project pin 12.29.0. Shared production host memory available ~3GiB; use resource-limited separate container.

## Cloudroom concurrent gate execution (2026-12-17)
Core health and terminal workspace probe succeed; local hosted room-cli status fails. The agent has about 3.3 GB free memory and 42 GB free disk, Node 26.15.0, pnpm 10.34.4 and SSSS 0.15.0. Owner checkout is absent in /code and /repos. Existing run command executes serial gates under a host-wide lock. Cloudroom owner exports authenticated terminal transport and confirms terminal closure; it does not yet expose a source-bound concurrent gate backend. Verify two deterministic terminal fixtures and runtime isolation readiness before allowing repository code. Existing source snapshot selection and checksum controls must remain intact.

Live Cloudroom evidence: Code Quality CLI smoke returned ok:true with two separately identified Node test fixtures, expected exit codes 0 and 1, 3180 ms measured overlap, both terminal closures and scratch removal verified. IDs 813a9642-6ba8-4bc2-9461-e976a1f57d8f and afa6d283-e22c-454e-87c5-c7a17ef5b44b. Docker server probe exit 1; podman and bwrap missing; unshare namespace control exit 1. Core terminal docs explicitly describe shared harness logins. Repository gate readiness remains false; no source or credentials transferred and no privileges changed. Focused CLI/adapter 18/18 passed, plugin-check and diff check passed.


### 2026-12-17 — Isolated concurrent repository gates
Live Cloudroom plugin snapshot: first full gate run passed 2/2; two simultaneous full runs passed 4/4 total with zero findings, gate overlap 5011 ms, independent run IDs cq-1eb9f561-aa91-42b2-a771-8fcf31f42750 and cq-e0975770-23a3-4cd4-b2de-32f616b29607; both snapshots and containers absent after cleanup. Source manifest 1150d6a1d78575ca0929944a75a24c83699690d146edef90c1c765adcbca7fcc. 13 focused tests passed. Evidence is scoped source snapshot, not committed release qualification.


### 2026-12-17 — Persistent isolated execution policy and npm image preparation
Live saved Cloudroom policy on owner plugin resolves through ordinary run command: receipt cq-dbffacce-4166-4a61-a725-24ef8595396d, both configured gates exit 0, config digest 202c61bcd57a37b034f52da655e98dc7911046d85d34f5db920bc337f15fafdf. Prepared public npm lock image validated: 429 platform packages installed, 474 MiB dependency tree, exact package/lock hashes and image ID recorded by the preparation command. First preparation rejected duplicate npm config paths; fixed to distinct empty paths. Full Code Quality owner gate pending; do not claim release. Docker docs https://docs.docker.com/engine/storage/tmpfs/ and https://docs.docker.com/reference/cli/docker/container/commit/ confirm tmpfs counts toward memory and commit excludes mounted volumes; npm docs https://docs.npmjs.com/cli/commands/npm-ci/ define frozen install and ignore-scripts.


### 2026-12-17 — Current dependency image and full-gate qualification repairs
Prepared image from the earlier 3.52.27 lock remained tagged after cleanup. Core upgraded to 3.52.28 and the exact input check correctly refused the stale image; new preparation installed 427 platform packages. On corrected source including the four starter vault fixtures and executable private tmpfs, actual SSSS validation, plugin-compliance and white-label passed; suite 143/144, only missing UI chunks for the two new declared verbs. Added both chunks; 30 focused tests pass. Full scoped rerun is required. Plugin Manager lifecycle audit confirms package, skills, brain, gates, project docs and remote; its hard-coded ui/home.js expectation flags the existing declared ui/home.mjs, and dirty checkout is accurately flagged. No canonical release evidence yet.


### 2026-12-17 — Committed Cloudroom qualification
The ordinary local clean gate was refused because another live SSSS run took the machine lock. A focused Git pack test reconstructs the exact candidate without parent history and rejects dirty or incomplete source and escaping symlinks.

D3 adapter (2026-12-19): Both generated gate wrappers lack effects. Migration labels report as write. The test operation also lacks an effect.
