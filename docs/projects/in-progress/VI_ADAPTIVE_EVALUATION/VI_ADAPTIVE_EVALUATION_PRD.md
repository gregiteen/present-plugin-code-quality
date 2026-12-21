---
type: project_document
title: "Adaptive Evaluation plugin incubation — PRD"
tags: [project-management, verifiable-intelligence, VI_ADAPTIVE_EVALUATION]
timestamp: 2026-12-12T02:07:00Z
---

# VI_ADAPTIVE_EVALUATION — PRD

## CQ-ISOLATED-ADMISSION-01

Cloudroom workers must not load or depend on MetaHarness. Local runners may register advisory external load only when the plugin is active. Keep all gate locks, admission limits, monitoring and release evidence unchanged.

## CQ-RELEASE-EVIDENCE-01

Provide an explicit read-only verifier for a named repository-owned Cloudroom receipt. Reject dirty or different revisions, tree/config/lock mismatch, partial scope, wrong sanctioned node/policy, invalid worker verdict or missing evidence. Return no private raw diagnostics.

## Cross-owner AI control integration — 2026-12-17 (IC-v2)

**Proposed interfaces:** IC-07/08. Shared research design: `tr-plugin-ai-safety:research/ai-control-integration-20261217.md` (SHA-256 `f4eb1188083a6fad1fa4992cba21f0324352a68176a0368a95728a4e4e49bf98`).

Exact source/lock/artifact, nonempty required gates, isolated runner, reproducibility, reviewed holdouts and missing/failed/stale receipts. Reuse Lab benchmark semantics.


> **Project Prefix**: VI_ADAPTIVE_EVALUATION
> **Status**: In progress
> **Priority**: P1
> **Owner**: Future tr-plugin-adaptive-evaluation owns benchmark policy and datasets; Code Quality is incubation host and deterministic gate adapter; Metaharness owns execution
> **Intake**: 2026-12-11 (Denver); manual implementation authorized 2026-12-12.

## Objective and requirements

Failed gates must retain visible final diagnostic detail, even when raw output is truncated, and exact gate IDs must select only the requested gate.

Versioned benchmark and split manifest, hidden holdout, counterfactual pairs, adversarial and metamorphic tests, semantic equivalence and independent proof checks; separate infrastructure failures; reproducible token/cost/latency/accuracy; RLVR dataset export with verified rewards, provenance, negative examples and contamination controls.

## Non-goals
Manual implementation and local testing are authorized. No model training, new scheduler, unrestricted weight modification, unapproved production deployment, automatic paid inference, or physical actuation. Do not duplicate existing core/plugin responsibilities.

## Dependencies
VI_UNIVERSAL_VERIFICATION_CONTRACT, VI_FORMAL_REASONING, existing Code Quality GATE_COVERAGE and Metaharness evaluation-batch; owner boundary approval before new plugin registration.

## Acceptance criteria (proposed, not measured)
Same manifest/seed yields same deterministic fixtures; cost/time/accuracy accounting complete; known reward exploits rejected by independent checks; no development/holdout overlap by content/near-duplicate audit; dataset entries carry independently reproducible reward receipts or are excluded.

## Research hypothesis and experiment
H5: process-level/adversarial verification lowers false acceptance of plausible invalid answers by >=30% relative to outcome-only checking at comparable budget; quantify false rejection and verifier overhead.
E6 invalid reasoning, E7 checker compatibility, E9 RLVR verified dataset; cross-cutting measurement protocol for E1–E8. At least 100 heldout cases per experiment.

## Estimated cost
40–70 engineering hours; local deterministic tests; proposed $30 later capped model evaluation. Estimates are planning assumptions, not authorized budget or vendor pricing; log actual compute, labor and token spend.

## Calibration subtask (2026-12-13)
Measure false acceptance of invalid justification separately from incorrect outcome. Include intact positive controls and mutated evidence; independently replay against the pinned subject. This is a diagnostic on a previously used synthetic corpus, not a fresh holdout, model improvement result or pilot acceptance.

## E6 diagnostic evidence
2026-12-13 UTC — E6 diagnostic completed, Node v26.15.0 exit 0. Frozen formal v2 corpus: 120 subjects, 296 variants. Label-only oracle accepted 176 invalid justifications on true UNSAT outcomes; JS and independent Python rejected all 176, accepted 44/44 intact proofs, rejected 76/76 SAT/missing-evidence controls, and agreed 296/296. No heldout, paid-model, signed reward export or production acceptance claim. Source SHA256 7f57ab1bd33c09a4f830d465e5ad9f0a30b339f915a9610079746e5a1d610317; raw result e6-calibration-results.json SHA256 d9ede5dbae8167d93b713f51ac42a86202bf46dc8e358c2a90bad82452a87dd1.

## Counterfactual evaluation v1 evidence
2026-12-13 UTC — Counterfactual evaluation v1 preregistered and frozen before evaluation; 60 paired synthetic groups (120 subjects, 5–8 variables), separate from the 240 prior v1/v2 subjects (9–12 variables). Exact and clause-order-normalized overlap: zero; structurally related implication families remain, so no general semantic contamination or external blindness claim. Python exhaustive oracle agreed on all 120 labels; JS/Python replay agreed on 240/240 variants. Outcome-only grading accepted 120/120 invalid justifications with correct conclusions; dual replay plus SSSS receipt gate rejected all 180 nonqualifying variants, accepted 60/60 intact proofs, and rejected 360/360 forged-signature, revoked-key/receipt, stale, missing-dependency and evidence-binding controls. 60 fixture-only reward examples exported with ephemeral public key and signed receipts; 180 excluded. No provider calls, production trust grant, training, or dispatch. Manifest SHA256 017642d1950a4308db84b5641f51f424e092d15fccd9cfd96dbdc35dc7591ef0; corpus aa4e1accb8d7eca7d2eae349e0cf3f2d25a8e302854b94b18e81ff03dd2fc105; source 677e4c0b12183ac57374966ac3d8b5edc39242abdd13af216491aab79e1b187c; results 5d928483114acb813bc2ba4d567d59ef16d40d2ff0c72fe4eaadd9e7f291d53c. See e6-counterfactual-*v1.*. Runtime-specific prototype; full schema/ownership review, semantic near-duplicate audit, production trust isolation and externally blinded matched-budget evaluation remain open.

- 2026-12-13T04:51:55.042501+00:00 — E6 structural audit: 360 pinned synthetic subjects inspected; eight recognizer controls passed. All 120 evaluation subjects reduce to eight length/endpoint chain signatures, and all share the broad implication-chain family with 80 development subjects; 60 share the contradictory-endpoint family. Zero exact length/endpoint signature overlap does not establish structural independence. Frozen artifacts unchanged. This is a targeted structural diagnostic, not general semantic equivalence or external blinding. Require a family-disjoint evaluation partition and report family-level denominators in addition to raw subject counts before claiming held-out performance.

- 2026-12-13T06:54:07.720452+00:00 — E6 family evaluation v2: preregistered frozen 72 synthetic subjects (36 SAT/UNSAT pairs; 12 transformed pairs each for pigeonhole, K4 three-colorability, and XOR conflict). All 72 labels verified by exhaustive oracle; each of three methods independently verified 36/36 UNSAT and accepted 0/36 SAT; 144 candidate replays agreed. Exhaustive/fixed/adaptive verified proof bytes: 112620/13174/13438; fixed 88.3% smaller than exhaustive, adaptive 88.1% smaller, adaptive 2.0% larger than fixed. Equal coverage; no adaptive advantage established. Median worker wall milliseconds (including launch): {'exhaustive': 62.97, 'resolution': 62.82, 'adaptive': 63.22}. Three distinct generator templates, not 36 independent families; transforms are correlated. No exact/normalized overlap with pinned 360 earlier subjects; no general semantic independence, external blinding, learned model, or production trust claim. Prior artifacts preserved. Require multiple structurally different templates per family and a separate unseen-family partition for generalization claims.

- 2026-12-13T06:58:16.687201+00:00 — E6 selector v3: frozen 72 new synthetic subjects, 12 base templates in three generator families (cardinality, independent set, dependent XOR network); 36 SAT/UNSAT pairs. A fitted 1-nearest-neighbor selector trained only on the 36 verified UNSAT v2 cases, using prespecified syntax features and proof-byte objective, was evaluated without test tuning. Both static methods and offline selected outcomes verified 36/36 UNSAT, 0/36 false accepts; 72 independent candidate replays agreed. Fixed/adaptive/selector proof bytes 17790/17310/17790; adaptive 2.7% smaller than fixed. Training comparison counts {'tie': 22, 'fixed_smaller': 14}; test comparison counts {'tie': 22, 'fixed_smaller': 5, 'adaptive_smaller': 9}; retrospective per-case best-method lower bound 17202 bytes (not deployable baseline). All training labels chose fixed, so the fitted selector collapsed to fixed on all 72 test cases; no learning advantage demonstrated. Exact/order-normalized overlap excluded against 432 prior subjects. Graph and XOR themes remain related; transformations and templates are correlated. Offline counterfactual reuse, not measured end-to-end selector latency; no external blindness, LLM inference, production trust or generalization claim. Require diverse verified training targets and genuine family-held-out evaluation before any learned-policy claim.

- 2026-12-13T07:17:29.053424+00:00 — E6 selector v4: frozen 48 new synthetic subjects (24 SAT/UNSAT pairs, 12 templates across cycle exact cover, circuit equivalence miters and strict ordering). Training combines frozen v2/v3 results: 63 fixed and 9 adaptive target labels. Each of three policies executed one separate worker attempt per case under identical worker limits; 144 invocations, 72 independent candidate replays agreed. All three verified 24/24 UNSAT and accepted 0/24 SAT. Fixed/adaptive/selector evidence bytes 6570/6500/6570; adaptive 1.1% smaller. Test comparison counts {'tie': 17, 'fixed_smaller': 3, 'adaptive_smaller': 4}. The fitted selector still chose fixed on all 48 cases, despite diverse targets. No selector benefit demonstrated. Median worker-plus-selection wall ms {'resolution': 86.28, 'adaptive': 80.66, 'selector': 84.45}; median selector choice overhead 0.12 ms. Exact/order-normalized overlap excluded against 504 prior subjects; related SAT/graph concepts and correlated transforms remain. Timing excludes independent batch replay and is not a controlled end-to-end latency claim. No external blinding, LLM inference, production trust or generalization claim. Prior artifacts preserved. Require a measured improvement over the strongest static baseline before adopting learned routing.


## Canonical quality ownership and release acceptance
Maintain one Code Quality implementation per node, with repository-owned recorded gate configurations and project-specific checks. Remove obsolete local runner, reporter and detector implementations once live references are migrated; never overwrite or weaken authored checks. For every plugin change, require full quality verification, owner documentation, authorized Git push, Store publication and mesh propagation with independent consumer readback. Report unreachable consumers and unverified stages explicitly. Update the owning five-document Project Manager set for every code change.

## Managed creation provisioning receipt
A live provisioning receipt may report success only for a configured, nonempty gate list. Dry runs may report valid proposed operations, but must not claim installation. Drift and invalid state fail closed.

Snapshot support: versionless private workspace roots use Git inventory without npm pack; publishable package inventory remains fail-closed. Remote install must use the declared supported manager and matching lock, not silently switch to npm. Refuse ambiguous managers, unsafe destination names and secrets in linked repositories. No cloud transfer until dry-run evidence.

Implemented explicit --source-only and --omit-env, the latter requires the former. Only known live brain roots and environment files are omitted, with count and env-relative-path receipt; unrelated denied paths still fail. Private workspace root manifest remains unchanged; explicit declared manager selects matching lock even if another lock is retained. Package inventory remains required outside private versionless workspace exception.

Add explicit source-root selection and exclusions, only in source-only mode. Reject absolute, traversal, duplicate/missing argument and unmatched inclusion roots. Report excluded counts and selected scopes. Preserve default refusal and manifest validation. Require reviewed source scopes before any real transfer for FESTECH.

Source-only transfer requires explicit include roots, with optional exact descendant exclusions; receipts enumerate selection scope and omissions. Scoped installation requires manifest, selected lockfile and workspace config. Verify receiver checksums before any installer. No default broad source-only upload.

## Cloudroom concurrent testing
Code Quality owns gate selection and verdicts; Cloudroom provides deterministic terminal transport and isolated execution placement, not LLM prompts. Run independent fixtures concurrently and require actual exit, timing and cleanup evidence. Full remote execution requires exact source/config identity, independent workspace and resource isolation, approved pinned runtime and dependency lock, complete results and fail-closed aggregation. Preserve the existing sanctioned-host and lock rules; never mark probe results as repository gate passes. No MetaHarness or local daemon.


### 2026-12-17 — Isolated concurrent repository gates
Concurrent repository gates must execute actual configured checks with independent isolated workers, bounded admission and exact input/config binding. Explicit approved node, pinned local image and reviewed source scope are required. Busy slots, resource exhaustion, unsupported dependencies and incomplete evidence fail closed. Preserve local lock for shared-host execution.


### 2026-12-17 — Persistent isolated execution policy and npm image preparation
The ordinary run verb must select saved repository Cloudroom policy, refuse invalid policy without fallback, and preserve configured gate list. Standalone public npm dependency preparation accepts a pinned base and exact manifest/lock, refuses nonpublic, linked or unverified packages, disables lifecycle scripts, and returns a pinned prepared image. The actual gate container must verify both input hashes, have no network access, and refuse omitted lockfiles. Larger dependency workloads reserve capacity explicitly; unsupported lock formats are not qualified.


### 2026-12-17 — Current dependency image and full-gate qualification repairs
Prepared images retain a deterministic owner tag but execution remains pinned to immutable image ID and exact package/lockfile digest. Dependency drift fails closed with actionable diagnostics. Temporary test fixture executables are allowed only within the unprivileged network-isolated container. Each declared CLI operation needs its real SSSS UI chunk.


### 2026-12-17 — Committed Cloudroom qualification
Clean release verification must use the exact tracked tree and gate config, with no omitted tracked paths, and never misrepresent scoped tests as release qualification.

D3 adapter: Distinguish reading evidence from running checks or tests in command discovery.
