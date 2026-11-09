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

## REPORT-BINDING-01 — Each report belongs to its own repository

A report is bound to its repository identity and source revision; a report from another repository is refused; repositories that need gates get repository-owned configuration; missing required tiers are run and read.
## REPORT-BINDING-01
- Bind each report to the current repository root and the revision tested when the run starts.
- Refuse foreign and ancestor reports in machine, review, human and raw views. Explicit state selection must not bypass report ownership.
- Accept nested directories and canonical path aliases of the same repository. Keep separate repositories and linked worktrees isolated, even at the same revision.
- Mark changed revisions stale. Missing revision or unreadable Git identity must never produce a clean report.
- Give `total-recall code-quality detect --apply` guidance when configuration is absent. Report reads must not write configuration or start checks.
- Use disposable fixtures for all specs. Run the full repository test command. List other repository configuration work in the tracker without changing those repositories.
