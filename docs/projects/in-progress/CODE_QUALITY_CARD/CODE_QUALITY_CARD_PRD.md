# CODE_QUALITY_CARD — PRD

> **Project Prefix**: `CODE_QUALITY_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Based on audit**: `CODE_QUALITY_CARD_AUDIT.md` (Complete, `3e658f716b7d8b8aa5f9a35b1eec874a2b9a27b2`)

---

## 1. Product Objective
Rebuild `tr-code-quality-card` into a bespoke, purpose-built verification console for repository gate status. Eliminate all generic template patterns (`.telemetry-row`), terminal readout boxes (`#card-out`), and static text dumps identified in Audit findings A-001 and A-002.

## 2. Target Operator Experience
The developer or operator needs an immediate, clear assessment:
- Are all gates passing or failing right now?
- Which specific files and lines trigger violations?
- Is the current report fresh or stale compared to worktree modifications?
- Can gates be re-verified with a single click?

## 3. Functional Requirements
### FR-1: Deterministic Gate Health Dashboard
- Replace generic metric boxes with an authentic Gate Health Matrix.
- Display each configured gate check (e.g. `syntax`, `typecheck`, `unit-tests`, `formatting`, `unused-code`) with its live verdict (Passed, Failed, Warning, Skipped), execution duration, and exit status.

### FR-2: Structured Violation Browser
- Eradicate `<pre id="card-out">` text output dumps.
- Implement an expandable violation inspector showing:
  - File path with line and column numbers.
  - Severity level badge (Critical Error, Warning, Note).
  - Clean error message snippet without unformatted ANSI escape codes.

### FR-3: Drift & Freshness Gauge
- Compare report generation timestamp against repository dirty file count.
- Render visual stale indicators when file modifications postdate the latest report.

### FR-4: Tier Execution Controls
- Provide tier selectors (`fast`, `full`, `remote`) executing live gate checks via `host.run()`.
- Display live execution spinner and fail-closed verdict states.

## 4. Design & Compliance Constraints
- **Zero Templates:** Every style, control, and container is hand-authored specifically for code verification.
- **Tokens Only:** Eliminate all 20 raw hex values identified in A-003, binding dashboard custom properties (`--card-accent`, `--text-primary`, `--border`, `--tone-ok`, `--tone-danger`, `--tone-warn`).
- **Ergonomics & Motion:** Minimum 44px touch targets on interactive controls and full `prefers-reduced-motion` compliance per A-004.
- **Copy Integrity:** Ensure zero sentences end with prepositions across all interface text.

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

| ID | Requirement | Acceptance |
|---|---|---|
| T-R1 | `report --review-diagnostics [--json]` returns failed gates, file locations, error snippets and suggested fixes (origin R5). | A test proves the output against a report with a real gate failure |

## Repository isolation requirements (A-005, A-006)

- **FR-5:** An unconfigured repository must remain unconfigured even when an ancestor or home directory contains Code Quality state. Nested directories may use their own repository's state; nested separate repositories and linked worktrees are boundaries. `TR_CODE_QUALITY_STATE` remains an explicit override.
- **FR-6:** The supported plugin `init --yes --json` operation creates repository-local validated configuration without requiring a previously deployed skill and without executing configured checks. Verification proves no ancestor configuration changes.
- Acceptance covers `.git` directories and files, nested and unversioned paths, missing state, configured state, explicit overrides, and native initialization. No global checker is run for this repair.
- **FR-7 (A-007):** Detection proposes only explicitly named SSSS verification scripts with an executable verification command. Bare launchers, help/version invocations and non-verification actions do not enter the proposed gate list. Existing configured gates remain under operator control.

## Code Quality CLI and runtime acceptance — 2026-11-05

**CQ-R1 (CQ-B01).** Report machine output parses as JSON and explicitly distinguishes fresh clean, failing, stale, missing and infrastructure failure. Keep the existing positional JSON caller compatible. The requested review diagnostics surface reads cached evidence without starting a checker.

**CQ-R2 (CQ-B02).** A repository must initialize its own validated configuration, execute its declared checks once under the local and machine ownership guards, and produce observed coverage and current source identity. The card shows the same verdict and separately identifies missing or stale evidence.

## SSSS UI chunks and Home — 2026-11-08

- **CQ-R3 (A-013).** `plugin.json` declares `ui.home` naming one panel element. That panel is bespoke, renders only the status view printed by `code-quality report --json`, never renders passing without a `clean` view, and offers the existing `run-check` and `reload` events.
- **CQ-R4 (A-013).** A root `DESIGN.md` carries YAML design tokens for the plugin's own brand. The existing `ui/DESIGN.md`, card and report panel stay.
- **CQ-R5.** One hand-authored `ui/chunks/<id>.md` per declared subcommand. Frontmatter: `schema_version: 1`, `type: ui-chunk:chunk`, `plugin: code-quality`, `id`, `title`, `description`, non-empty `intents`, `surfaces: [page]`, quoted ISO `created` and `updated`, `operations` naming exact declared subcommands, optional `data` as `status:/<JSON pointer>`, and `panel` naming an exact declared element id. Body is one fenced `html` block. CSS may bind only `--color-*` properties; markup may carry `data-design-component`.
- **CQ-R6.** Across the chunks, every verified top-level status field (audit 2026-11-08) is bound, and no pointer names a field the adapter does not emit.
- **CQ-R7.** The package `files` list ships the root `DESIGN.md` and the chunks.
- **CQ-R8 (A-008–A-012).** The card renders gate results from the fields the adapter emits, runs gates through the `code-quality-check` contract, counts blocking findings from `blockingFindings`, shows no invented gates and no stale version literal.
- Out of scope: commits, pushes, publish, deploys, provider calls, runtime configuration, `card_face` colours.

## CQ-RETIRE · Legacy card retirement

Ship the existing authenticated Home, report panel, root design, and six operation blocks as the Code Quality package interfaces.

The detailed report loads through the owner bridge. It can explicitly run the selected repository's fast or full gates, then read back the real report. A rejected or failed run is distinguishable from a fresh run that found issues.

Refuse a manual steal while a holder is live, foreign, or newly unverifiable. Keep recovery for confirmed stale locks.

## REPORT-BINDING-01 — Each report belongs to its own repository

A report is bound to its repository identity and source revision; a report from another repository is refused; repositories that need gates get repository-owned configuration; missing required tiers are run and read.
## REPORT-BINDING-01
- Bind each report to the current repository root and the revision tested when the run starts.
- Refuse foreign and ancestor reports in machine, review, human and raw views. Explicit state selection must not bypass report ownership.
- Accept nested directories and canonical path aliases of the same repository. Keep separate repositories and linked worktrees isolated, even at the same revision.
- Mark changed revisions stale. Missing revision or unreadable Git identity must never produce a clean report.
- Give `total-recall code-quality detect --apply` guidance when configuration is absent. Report reads must not write configuration or start checks.
- Use disposable fixtures for all specs. Run the full repository test command. List other repository configuration work in the tracker without changing those repositories.

## CQ-DEPS requirements (2026-11-15)

Reuse core ensureDependencies for all enabled dependency readiness, retaining the report action contract. Fail clearly before any gate on unavailable/invalid host or failed readiness. Resolve the executing host generically, including child entry points. Preserve explicit installDependencies:false, running-package protection, authored files, lockfiles and keepAsFound. Prove real missing-tree npm install plus a dependency-consuming gate; prove stale actual installed versions despite current npm metadata, missing packages, preservation of a running host, and no install for a matching tree. Focused Mini tests and bounded commits only.

### CQ-DEPS owner integration acceptance — 2026-11-15

Land reviewed source on actual main, keep package/plugin/lock root at 0.3.2, run declared npm test in place in the background on the sanctioned Mini and follow the applicable owner push checks. Preserve unrelated dirty dependency/OpenWiki work. Parent owns core bundling/publication and the final core checker; no adopter deployment here.

Push acceptance includes zero matches for the owner's white-label pattern across tracked non-agent files. Anonymize existing historical consumer examples/local links and use a documentation-range snapshot address without changing the tested target-resolution behavior.
