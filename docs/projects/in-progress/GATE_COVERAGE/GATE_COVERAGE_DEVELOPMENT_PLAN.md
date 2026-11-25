# GATE_COVERAGE — Development Plan

> **Project Prefix**: `GATE_COVERAGE`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude (Claude Code desktop session)
> **Date**: 2026-11-24
> **Based on audit**: GATE_COVERAGE_AUDIT.md (Complete, 42adfb2)

---

1. Detection (A-003, A-004): `core/detect.mjs`.
2. `core/ensure.mjs`, `core/coverage.mjs`, `core/provision.mjs`; CLI verbs `ensure`, `coverage`, `gate-status`; manifest entries and `startup_check`. Version 0.4.0.
3. Core: `src/core/project-provisioning.mjs`; calls from `init.mjs`, `brain.mjs` (ensure) and `plugin/create.mjs`; specs.
4. Sync the bundled copy of this plugin into core's scaffold.
5. Install the new plugin version on this machine.
6. Install Total Recall and SSSS where an active repository lacks them.
7. Run `code-quality ensure` across active registered repositories.
8. Run gates where dependencies exist; read the reports.
9. Commit, update the tracker, report.
