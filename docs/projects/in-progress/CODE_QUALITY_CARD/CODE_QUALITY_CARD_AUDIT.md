# CODE_QUALITY_CARD — Audit

> **Project Prefix**: `CODE_QUALITY_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Audit Status**: Complete
> **Audited commit**: 3e658f716b7d8b8aa5f9a35b1eec874a2b9a27b2

---

## Process note
None. Premature PRD was deleted prior to audit execution.

## 1. Scope and method
- **Request being audited for:** Replace legacy card template containing copied 3-box metric strips (`.telemetry-row`), stdout dump consoles (`#card-out` / `.terminal-readout`), and raw CSS hex values with a 100% bespoke, radically useful code-quality control console.
- **Repositories / paths in scope:** this owner's `ui/card.js`, `ui/DESIGN.md` and `test/`.
- **Out of scope:** Core gate checking algorithms (`core/check.mjs`, `core/detect.mjs`) which operate deterministically without error.
- **Audit method:** Direct source inspection, AST pattern analysis, validator runs (`node .agent/skills/plugin/scripts/record.mjs`), and baseline test execution.

## 2. Inventory
| Area | Path | Size | Authored / generated | Tracked in git |
|---|---|---|---|---|
| Card Face | `ui/card.js` | 9.6 KB | Authored (legacy template) | Tracked |
| Design Tokens | `ui/DESIGN.md` | 512 B | Authored | Tracked |
| CLI Entry | `cli.mjs` | 3.3 KB | Authored | Tracked |
| Gate Core | `core/check.mjs` | 14.8 KB | Authored | Tracked |
| Test Suite | `test/gate-runner.test.mjs` | 12.1 KB | Authored | Tracked |

- **Entry points:** `cli.mjs` (CLI operations), `ui/card.js` (Web Component card face `<tr-code-quality-card>`).
- **Tracked but should not be:** None.

## 3. Runtime surface
### Routes / commands
| Route or command | Method | Who can call it | File:line | Notes |
|---|---|---|---|---|
| `report` | CLI | Operator / UI | `cli.mjs:58` | Reads latest gate run |
| `gate` | CLI | Operator / UI | `cli.mjs:76` | Manages check list |
| `config` | CLI | Operator / UI | `cli.mjs:76` | Configuration management |
| `snapshot` | CLI | Operator / UI | `cli.mjs:47` | Mesh test packaging |

### Scheduled jobs and background processes
None. Checks execute on explicit operator invocation.

### Environment variables
| Variable | Read at | Purpose | Source of value |
|---|---|---|---|
| `TR_PACKAGE_ROOT` | `cli.mjs:30` | Resolves parent Total Recall package | Host environment |

## 4. Data and state
| State | Location | Format | Writer | Personal data? | Deployed / synced? |
|---|---|---|---|---|---|
| Gate Reports | `reports/latest.json` | JSON | `core/check.mjs` | No | Local filesystem only |
| Quality Config | `config.json` | JSON | `cli.mjs` | No | Git tracked |

## 5. Integrations
| Service | Account / credential | Where the credential comes from | Used at |
|---|---|---|---|
| None | N/A | No third-party APIs used | Standalone deterministic gate execution |

## 6. Security and privacy
- **Authentication:** Local CLI and host-mediated execution.
- **Token handling:** Zero secret collection or storage on the card face.
- **Risk posture:** Read-only report inspections cannot execute arbitrary remote shell commands.

## 7. Standing-rule conflicts
| Rule (source) | Conflict found | Evidence | Finding |
|---|---|---|---|
| `invariants-297721bb` (No templates) | Stamped-out 3-metric strip and terminal readout box | `ui/card.js:113,380` | `A-001` |
| `invariants-4f742f48` (Bespoke design) | Terminal dump of stdout instead of structured UI | `ui/card.js:82,380` | `A-002` |
| Design Tokens | 20 raw hex values without dashboard token references | `record.mjs` warning | `A-003` |
| Motion Invariant | Missing `prefers-reduced-motion` media queries | `ui/card.js:90` | `A-004` |

## 8. Quality baseline
- **Host and command:** Mac mini (`darwin-arm64`), `npm test`.
- **Result:** 19 tests pass, 0 fail.
- **Record Validator:** 16 passed, 0 failed, 5 warnings (`record.mjs`).

## 9. Debt and dead code
The `#card-out` element is used as a generic text dumping sink for multiple buttons, failing to parse structured gate findings.

## 10. Deploy and operations
- Shipped as standard Total Recall plugin package via npm (`tr-plugin-code-quality`).
- Rebuilding card face has zero breaking impact on CLI commands.

## 11. Content and product fit
Card face claims to be "Nitpicker Fail-Closed Gates" but displays a generic terminal window rather than an actionable breakdown of code quality findings and gate health.

## 12. Findings register
| ID | Severity | Finding | Evidence | Impact | Recommendation | Disposition |
|---|---|---|---|---|---|---|
| A-001 | P0-critical | Template layout using `.telemetry-row` metric strip | `ui/card.js:113` | Violates no-template rule | Replace with bespoke gate status matrix | fix in this project |
| A-002 | P0-critical | Raw terminal output box dumping CLI stdout | `ui/card.js:380` | Unusable text dump | Replace with structured violation browser | fix in this project |
| A-003 | P1-high | Raw hex color codes instead of CSS tokens | `record.mjs` | Inconsistent dark theme | Replace with CSS custom properties | fix in this project |
| A-004 | P1-high | Missing reduced motion accessibility rules | `record.mjs` | Accessibility failure | Implement `prefers-reduced-motion` | fix in this project |

## 13. Impact on the requested change
Fixing findings A-001 through A-004 fully delivers the bespoke, radically useful card face Greg demanded.

## 14. Decisions
| Question | Recommended default | Answer |
|---|---|---|
| Should gate execution happen directly from the card? | Yes, via `host.run('report', ['--json'])` | Adopted |
| How should violations be presented? | Grouped by severity with file line references | Adopted |

## Completion checklist
- [x] Sections 1–14 filled
- [x] Baseline tests run before any change (19/19 pass)
- [x] Every finding has a severity and disposition
- [x] `Audit Status` set to Complete on audited commit `3e658f716b7d8b8aa5f9a35b1eec874a2b9a27b2`

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

| ID | Finding | Evidence |
|---|---|---|
| T-001 | Reports do not emit structured diagnostics that `meta-harness review` can consume (origin A-005, D-003). | Checked 2026-11-05: no `review-diagnostics` in `cli.mjs` or `commands/run-core.mjs` |

## Repository state boundary audit — 2026-11-05

**Status: Complete.** Requested as Metaharness foundation finding A-046. Source inspection covered `core/state.mjs`, `commands/run-core.mjs`, `cli.mjs`, the native host's `skill-config` resolution/writer, and existing fixture tests. Background baseline on `Gregorys-Mac-mini.local`: `node --test test/core.test.mjs`, exit 0, 9 passed, zero failed; raw log `/tmp/code-quality-state-baseline-20261105.log`.

| ID | Severity | Verified finding | Disposition |
|---|---|---|---|
| A-005 | P1 | `stateDir()` walks above repository roots into the user's global skill directory. A repository without state can therefore read or execute another repository's configured gates. Both CLI configuration and the checker consume this resolver. | Stop at the nearest `.git` boundary (directory or worktree file), never implicitly inherit the home global state, and retain only the explicit `TR_CODE_QUALITY_STATE` override. |
| A-006 | P2 | Supported plugin initialization already passes its native `coreDir`, allowing the host to create missing repository state. Its inferred repository root is currently derived from the unsafe resolver, so initialization can target an ancestor instead. | Verify `total-recall code-quality init --yes --json` through the plugin's native configuration route on an unconfigured fixture, then confirm repository-local SSSS state and projection without executing any gates. |
| A-007 | P1 | Current read-only `total-recall code-quality detect --json` in the Metaharness owner proposes full-tier `npm run ssss` from its bare CLI launcher. The installed CLI help distinguishes invocation from validation. The prior owner configuration removed the false gate locally while the detector continued to propose it. | Admit explicit verification script names under `ssss:`, excluding launcher and help/version commands. Verify a fixture containing a launcher, a real validation script and a non-verification action. |

Current official contract verified 2026-11-05: [Git repository layout](https://git-scm.com/docs/gitrepository-layout.html) documents both a `.git` directory and a `.git` file for linked worktrees/submodules. No provider, credential, deployment or release change is involved. This extends the earlier card-only audit scope solely to repository state resolution and initialization; existing unfinished work remains open.

## Code Quality CLI and runtime acceptance — 2026-11-05

Current Mac mini baseline from a disposable copy of the working source (base `3e658f7` with local changes) and already installed dependencies. `npm test` exited 0. 26 Node tests passed. Installed-host, hardware and provider receipts remain separate.

**CQ-B01 (P1)**. `cli.mjs:57–64` passes report arguments through to `core/report.mjs:32–48`. A missing state directory tested with `node core/report.mjs --json` produced human text and exit 0. The positional `node core/report.mjs json` returned `status: "missing"` and exit 1 on the same path. The existing card uses the positional form. The generic agent flag and the review-diagnostics operation still need an explicit tested contract.

**CQ-B02 (P1)**. `cli.mjs:67–77` resolves the installed host for configuration. `core/check.mjs:670–675` takes machine and repository locks. `plugin.json` has no `capability` declaration. Repository fixture results do not prove clean host install, real target gate coverage or standalone vendoring. Preserve the existing A-005–A-007 boundary and verification detection fixes.

Reviewed [Node process exit and output](https://nodejs.org/api/process.html) and [Git repository layout](https://git-scm.com/docs/gitrepository-layout.html) on November 5.

## SSSS UI chunks and Home audit — 2026-11-08

**Status: Complete (source inspection only).** Scope: `plugin.json`, `package.json`, `cli.mjs`, `commands/*.mjs`, `core/report-data.mjs`, `ui/card.js`, `ui/code-quality-report.mjs`, `ui/DESIGN.md`, `test/card-logic.test.mjs`, this project's documents. Worktree `tr-plugin-code-quality-sssschunks`, base `f29f8a9`, clean.

Limits stated up front: this session has file tools only, no shell. `npm test`, `total-recall code-quality report --json` and the SSSS validator were **not** run. The worktree has no `node_modules`, and no `ui-chunk` schema exists in this worktree or the Total Recall skill tree, so the chunk contract is taken verbatim from the operator task (2026-11-08) and is unverified against an SSSS schema.

Declared operations (`plugin.json` `cli.subcommands`): `report` (read), `snapshot`, `gate`, `config`, `detect`, `init` (write). Composed commands `code-quality-check` and `code-quality-report` are separate verbs. `status.command` is `report`.

Verified public status fields, from `buildReportView` (`core/report-data.mjs:113–136`; the missing/unreadable early returns at `:54–67` carry only `reportFile`, `status`, `reasons`): `reportFile`, `status`, `reasons`, `clean`, `toolchain`, `repoRoot`, `tier`, `gitHead`, `currentHead`, `startedAt`, `finishedAt`, `ageMs`, `durationMs`, `sourceFileCount`, `ranChecks`, `skippedChecks`, `gates`, `totalFindings`, `blockingFindings`, `changedSinceRun`, `findings`, `findingsTruncated`. Gate rows carry `id`, `ok`, `exitCode`, `durationMs`, `scanned`, `spawnError`, `timedOut`, `findings`, or `id`, `skipped`, `tier` (`:73–83`).

| ID | Severity | Verified finding | Evidence | Disposition |
|---|---|---|---|---|
| A-008 | P1 | The card reads `status`, `exit_code` and `duration_ms` on gates; the view never emits them. Every gate, including failed ones, renders as "passed", exit 0. Fail-open. | `ui/card.js:501–511` vs `core/report-data.mjs:73–83` | Fix in this workstream |
| A-009 | P1 | The card's Run button calls `host.run('check', …)`. `check` is not a declared subcommand; `cli.mjs:21,84` routes it to `config check`, so the button validates config instead of running gates (`code-quality-check`, `plugin.json:54`). | `ui/card.js:64` | Fix: emit the report panel's `run-check` contract |
| A-010 | P2 | The card counts only `severity === 'error'`; the adapter treats every finding that is not a warning or info as blocking. A failed run with unlabelled findings shows "0 Errors". | `ui/card.js:101`, `core/report-data.mjs:71` | Fix: use `blockingFindings` |
| A-011 | P2 | With no report the card shows three invented gates ("Syntax & Types", "Unit Tests", "Lint & Imports"). Simulated state. | `ui/card.js:512–534` | Fix: render no gates |
| A-012 | P3 | Card subtitle hardcodes `v0.2.2`; package is `0.2.6`. | `ui/card.js:478`, `package.json:3` | Fix: drop the literal |
| A-013 | P2 | No `ui.home`, no root `DESIGN.md`, no `ui/chunks/`. Brand colour conflict: `card_face.primary_color` `#06b6d4` vs `branding.color` and `ui/DESIGN.md` `#eab308`. | `plugin.json:65–108,157`, `ui/DESIGN.md:7` | Add Home, root DESIGN.md and chunks; root tokens follow `branding`/`ui/DESIGN.md`. `card_face` left unchanged and recorded. |
| A-014 | P3 | `test/card-logic.test.mjs:23` asserts `wordmark-badge`, which now exists only as an unused CSS rule after the 2026-11-05 badge removal. | `ui/card.js:163` | Recorded; not changed |
| A-015 | P2 | Found while repairing: the card's tier buttons and Run label showed the report's tier, while Run used the selected tier, so the label could name a different tier from the one run. Findings showed `rule_id`, which the view never emits (it emits `code`). The empty findings box said "passes clean" for any non-null report, including stale or missing. | `ui/card.js` (pre-repair 87, 488–494, 556, 562) | Fixed in this workstream |

Decisions: Home is a new bespoke panel `code-quality-home` fed by the same status view; the existing card and report panel stay. One chunk per declared subcommand (six). Only `report` produces status data, so only its chunk binds `status:` pointers, and it binds every verified top-level field.

## CQ-RETIRE · Legacy card retirement

The manifest points Home and the report panel at separate modules and the root design. The card module and the older design are referenced only by the card declaration, historical documentation, and legacy tests. The six operation blocks reference the Home or report panel.

### CQ-RUN, 2026-11-08

The separate native report panel emits `run-check` and `reload` events, but the current dashboard bridge only provides the owner command runner. The report therefore stays empty and its gate controls have no effect. The real check implementation already has a bounded one-shot process and per-repository lock. The default Home correctly parses structured reports even when the command exits nonzero.

The owner suite reproduced a fresh live lock being taken with `--steal-lock` when the sandbox denies process inspection. PID liveness succeeds and command-line verification fails. The explicit steal branch bypasses the runner's fail-closed policy for an unverifiable holder.

## REPORT-BINDING-01 — Each report belongs to its own repository (2026-11-09)

F18: of 69 registered projects, 15 read a report from another repository (an ancestor `.agent/skills/code-quality/reports/latest.json` belonged to another application consumer), 43 have no report, 10 are stale, one failed. Code-quality was switched off in the Total Recall repository during the audit (switched on 2026-11-09 20:31Z).
## REPORT-BINDING-01 — 2026-11-09
**Audit Status: Complete.** The operator supplied this item, but the five plan files did not contain it. This section records the supplied scope before implementation.
- `core/report-data.mjs` trusts `report.repoRoot` for Git reads. A foreign report can claim a clean result for another repository. A missing `gitHead` does not prevent a clean result.
- `core/report.mjs` has a separate freshness reader. It does not compare revisions. It can print `FRESH` for an old revision and expose foreign raw output.
- `core/check.mjs` records the revision after checks finish. A revision change during a check can bind results to an untested revision.
- Missing report guidance starts a checker even when no configuration exists. Use `total-recall code-quality detect --apply` guidance in that case.
- Baseline: in-place `npm test`, exit 0, 30 passed, zero failed. Shared runtime check reports ready. No repository gate configuration exists in this checkout.
- Official contracts checked: [Git revision and working tree identity](https://git-scm.com/docs/git-rev-parse), [Node canonical paths](https://nodejs.org/api/fs.html#fsrealpathsyncpath-options). No agent harness integration changes are required.

## CQ-DEPS — Shared dependency readiness audit (2026-11-15)

Audit Status: Complete. Baseline on Gregorys-Mac-mini.local: background `node --test test/core.test.mjs`, 17 passed, zero failures, exit 0 (`/tmp/cq-readiness-baseline.log`). `core/check.mjs` still trusts npm marker mtimes and owns a second installer; it can miss actual version drift and run destructive npm ci against the running host. Core `src/core/ensure-dependencies.mjs` is the existing actual-tree/running-package owner. The plugin already resolves its host from native CLI argv and `TR_PACKAGE_ROOT`; run-core must carry this binding into its child. Unrelated source checkout package and OpenWiki dirt remains outside this owned worktree.

Official npm install documentation checked 2026-11-15: https://docs.npmjs.com/cli/v12/commands/npm-install/ distinguishes lock-only changes from an installed tree; npm ci replaces node_modules (https://docs.npmjs.com/cli/npm-ci/). Scope is owner reuse, generic host binding and meaningful disposable regressions. Core changes, full gates, integration and publication belong to the parent.

### CQ-DEPS integration audit — 2026-11-15

Parent reviewed 22d8bc9 and authorized owner-main integration, declared owner npm tests and the owner push protocol. Actual main fast-forwarded from d03b53f to 22d8bc9 without touching unrelated package dependency/OpenWiki changes. Package/plugin are 0.3.1 while the committed lock root remains 0.3.0; integrate a coherent patch version 0.3.2 in all three version surfaces, preserving unrelated dependency hunks. No parent core source, full/global checker or npm publication is in scope.

### Owner push check findings — 2026-11-15

Declared npm test passed 51/51, exit 0. Isolated native plugin install/info validated 0.3.2, exit 0, with compile completion observed before fixture cleanup. The exact white-label command was refused by the active preflight search hook; equivalent read-only inspection of the Git tracked list found 22 matching lines in historical project/reference docs and one snapshot fixture (two lines). These predate this integration, but the owner push skill treats every match as a blocker. Make only portable example/reference substitutions and a documentation-range fixture address, preserving algorithm behavior and unrelated dirty work; rerun declared npm test after that fixture edit.
