# CODE_QUALITY_CARD — Architecture

> **Project Prefix**: `CODE_QUALITY_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Based on audit**: `CODE_QUALITY_CARD_AUDIT.md` (Complete, `3e658f716b7d8b8aa5f9a35b1eec874a2b9a27b2`)

---

## 1. System Overview
The Code Quality Card (`<tr-code-quality-card>`) runs inside an isolated iframe sandbox managed by Total Recall. It communicates with the host system via the asynchronous `host.run()` messaging protocol, receiving structured JSON payloads from CLI operations.

```
┌─────────────────────────────────────────────────────────────┐
│ Total Recall Host (PluginPanel iframe sandbox)              │
│                                                             │
│  <tr-code-quality-card> Custom Element                      │
│  ┌─────────────────────────┐  ┌──────────────────────────┐  │
│  │ Gate Matrix View        │  │ Violation Tree Inspector │  │
│  │ (Status, Duration, Exit)│  │ (File, Line, Severity)   │  │
│  └────────────┬────────────┘  └─────────────┬────────────┘  │
│               │                             │               │
│  ┌────────────┴────────────┐  ┌─────────────┴────────────┐  │
│  │ Tier Run Controller     │  │ Drift & Freshness Gauge  │  │
│  │ (Fast, Full, Remote)    │  │ (Dirty Worktree Delta)   │  │
│  └────────────┬────────────┘  └─────────────┬────────────┘  │
└───────────────┼─────────────────────────────┼───────────────┘
                │ host.run('report', ['--json'])
                ▼
┌─────────────────────────────────────────────────────────────┐
│ Total Recall CLI / Plugin Core Runner                       │
│  - core/check.mjs (Executes deterministic gate suite)       │
│  - core/report.mjs (Reads and formats latest.json)          │
└─────────────────────────────────────────────────────────────┘
```

## 2. Component Structure
The Web Component encapsulation uses open Shadow DOM:
1. **Brand Header:** Bespoke SVG vector badge ("NITPICKER"), active tier chip, and overall repository pass/fail verdict badge.
2. **Gate Roster:** Grid of individual gate rows (`Syntax`, `Typecheck`, `Lint`, `Tests`, `Format`, `Rules`). Each row renders status icons, check names, execution milliseconds, and individual rerun action buttons.
3. **Structured Finding Inspector:** Interactive disclosure elements displaying each error or warning. Clicking a violation expands syntax context and exact file line coordinates.
4. **Execution Deck:** Interactive tier selection buttons (`Fast Tier`, `Full Suite`, `Remote Node`) triggering `host.run()` with live progress states.

## 3. Data Flow & Contract Parsing
The card fetches state via:
```javascript
const report = await this.host.run('report', ['--json']);
```
The incoming JSON schema follows:
```typescript
interface GateReport {
  timestamp: string;
  tier: 'fast' | 'full' | 'remote';
  clean: boolean;
  duration_ms: number;
  checks: Array<{
    id: string;
    name: string;
    status: 'passed' | 'failed' | 'warning' | 'skipped';
    duration_ms: number;
    exit_code: number;
    findings: Array<{
      file: string;
      line: number;
      column: number;
      severity: 'error' | 'warning' | 'info';
      message: string;
      rule_id?: string;
    }>;
  }>;
}
```
If `report` returns empty or fails, the interface renders authentic fail-closed dashes (`—`) without fabricating mock findings.

## 4. Design System Tokens
All styling binds directly to standard theme properties:
- Background: `var(--bg-secondary, #0f172a)`
- Text Primary: `var(--text-primary, #f8fafc)`
- Text Secondary: `var(--text-secondary, #94a3b8)`
- Border Line: `var(--border, #334155)`
- Accent Brand: `var(--card-accent, #38bdf8)`
- Pass Tone: `var(--tone-ok, #10b981)`
- Fail Tone: `var(--tone-danger, #ef4444)`
- Warning Tone: `var(--tone-warn, #f59e0b)`
All interactive elements maintain 44px minimum touch targets and respond to `prefers-reduced-motion` media queries.

## Transferred from Total Recall core, 2026-11-05

Origin: `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/ECOSYSTEM_HARNESS_INTEGRATION`. This repository owns this work (Greg, 2026-11-05); the core launch plan tracks only whether it gates launch.

Add a generator that reads the latest report. It reports staleness rather than presenting an old report as current, and never includes secret values.

## Repository state ownership (FR-5, FR-6)

`core/state.mjs` remains the single resolver shared by CLI and runner. An explicit environment override wins. Otherwise resolution inspects ancestors within the nearest Git working tree, checking the repository's candidate before stopping at its `.git` marker. A marker may be a directory or file. The home directory is a boundary and its global skill is selected only when home itself is the requested start, or through an explicit override. A missing candidate returns the repository's own expected state path rather than borrowing another project.

Initialization continues through the existing native `runSkillConfig` route with this plugin's schema/detector supplied as `coreDir`. Canonical configuration uses its SSSS writer; this repair introduces no second configuration writer or checker. Tests use isolated temporary roots and never read a live global configuration.

`core/detect.mjs` admits explicit SSSS verification names (`validate`, `verify`, `check`, `conformance`, `test` or `lint`, with optional qualified suffix) and ignores empty, bare or help/version commands. Detection remains a read-only proposal.

## Code Quality CLI and runtime acceptance — 2026-11-05

Keep configuration in the host's scoped SSSS writer, execution in the single plugin runner and display in the cached report reader. Normalize machine output at the CLI boundary while retaining existing positional clients. Gate coverage, diagnostic severity, data freshness and final exit are independent fields. The card and reviewer consume the owner report.

## SSSS UI chunks and Home — 2026-11-08

**Home panel.** `ui/home.mjs` defines `<code-quality-home>` and is declared as `ui.elements[]` id `code-quality-home`, kind `panel`; `ui.home` is `"code-quality-home"`. Input is the `view` prop: the JSON from `code-quality report --json` (`buildReportView`). It computes nothing; absent or malformed view renders "No report data". Sections, each tagged `data-design-component`: verdict (status label, reasons), freshness (revision at run vs now, finished, age, changed files), coverage (tier, ran, skipped, source files), gate strip (one cell per gate row, result from `ok`/`skipped`/`spawnError`/`timedOut`), findings summary (`totalFindings`, `blockingFindings`, first findings), and an operations index listing the six declared subcommands with their declared effect and exact command. Actions are the report panel's events: `run-check` `{ command: 'code-quality-check', args: ['--tier', t] }` and `reload` `{ command: 'code-quality-report', args: ['json'] }`. Write subcommands are shown as commands, never fired from Home. Styling uses `--color-*` custom properties named in the root `DESIGN.md`, with literal fallbacks equal to those tokens.

**Root DESIGN.md.** YAML frontmatter `tokens:` with `color-*`, `font-*`, `radius-*`, `space-*` keys. Values follow `branding.color` and `ui/DESIGN.md` (`#eab308` primary). `ui/DESIGN.md` is kept unchanged.

**Chunks.** `ui/chunks/{report,snapshot,gate,config,detect,init}.md`. Frontmatter uses JSON-compatible YAML flow values so the owner test parses it without a YAML dependency. `operations` is a one-element list with the subcommand name. `report` binds `data` to every verified top-level field and mounts on `panel: code-quality-report` (the panel that already renders that view); the five write subcommands carry no `data` (their output is not part of status) and mount on `panel: code-quality-home`. Body: one fenced `html` block, a `<section data-design-component=…>` with optional `<style>` using only `var(--color-*)`. Fields in the report chunk are marked with `data-field="status:/…"` matching its `data` list.

**Card repair.** `ui/card.js` maps gate rows from `ok`/`skipped`/`spawnError`/`timedOut`/`exitCode`/`durationMs`, takes blocking count from `blockingFindings`, shows the adapter `status` label, dispatches `run-check` instead of `host.run('check')`, drops placeholder gates and the version literal.

**Verification.** `test/chunks.test.mjs` checks: manifest `ui.home` resolves to a panel element whose module exists; six chunks exist, one per subcommand; required frontmatter keys and values; `operations` ⊆ declared subcommands; `panel` ⊆ declared element ids; every `data` pointer is a top-level key produced by `buildReportView` on a real fixture report; the union of report pointers equals the verified field set; one fenced `html` block; CSS custom properties are only `--color-*`; root `DESIGN.md` tokens include every `--color-*` used; `package.json` `files` ships `DESIGN.md`. `test/card-logic.test.mjs` gains source assertions for A-008–A-012.

## CQ-RETIRE · Legacy card retirement

Use the root design for both owner panels. The manifest advertises the native Home and report panel for Auth sessions. The card-only module and design can be removed from the package.

Use the existing checker through a distinct write-scoped `run` operation with validated tier options. Its runner and lock remain authoritative. The report panel uses the existing authenticated `report` read and only runs the checker on an explicit click.

The same liveness protection applies to the manual steal option. Missing process inspection evidence protects a fresh lock until the existing staleness interval elapses.

## REPORT-BINDING-01 — Each report belongs to its own repository

Record repository root and HEAD in each report; `report` refuses a mismatch and stops ancestor lookup at the repository root; `detect --apply` for code repositories without configuration.
## REPORT-BINDING-01
The cached reader resolves the expected root from the caller's working tree, independently of the report and state override. Compare canonical absolute paths before reading Git or exposing report findings. Missing root identity and foreign roots fail closed. Git freshness reads use only the expected root. A missing revision gives unknown freshness. A revision mismatch gives stale evidence.
Human and raw views use the same validation and freshness result as machine and review views. Refused reports expose no findings or raw output. The runner captures `gitHead` before executing checks. The reader then detects revision changes during or after a run. Missing configuration guidance uses the existing detector command. No second configuration writer is added.

## CQ-DEPS architecture (2026-11-15)

A small host-binding helper resolves `TR_PACKAGE_ROOT`, the native total-recall bin, or the installed host's public module export; explicit invalid bindings fail without silently selecting another host. It dynamically loads core ensure-dependencies, with no copied package-manager algorithms. run-core passes the resolved root to checker subprocesses. A dependency adapter maps core status to existing action values and retains core diagnostics; the checker runs no gate on failed readiness. Only disposable fixture trees are removed. No core source or updater changes.

### CQ-DEPS integration boundary — 2026-11-15

Fast-forward the reviewed branch onto main. Version-only staged package hunks must not capture the operator's pending host dependency update. Tests execute the integrated owner source in its existing checkout; no clone or copied dependency tree. Follow the owner release skill within the parent's explicit no-publication/no-adopter-change boundary.

White-label remediation is restricted to portable documentation examples/reference links and the snapshot fixture's literal address. No checker, runtime algorithm, deployment configuration or foreign authored dirty hunk changes.
