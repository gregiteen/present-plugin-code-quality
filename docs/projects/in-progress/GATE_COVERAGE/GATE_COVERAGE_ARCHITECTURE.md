# GATE_COVERAGE — Architecture

> **Project Prefix**: `GATE_COVERAGE`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude (Claude Code desktop session)
> **Date**: 2026-11-24
> **Based on audit**: GATE_COVERAGE_AUDIT.md (Complete, 42adfb2)

---

## Ownership

| Piece | Owner |
| --- | --- |
| Gate detection, `ensure`, `coverage`, startup check, provisioning of gates | this plugin |
| Generic hook: run `runtime.modules.project-provision` of every enabled plugin after a brain is created | Total Recall core |
| Records | `skill_config` SSSS document, written through the host's `skill-config` module |

## The hook

A plugin declares `runtime.modules["project-provision"]`, an ES module exporting `provisionProject({ projectRoot, dryRun })` that returns `{ ok, summary, ... }`. Core's `src/core/project-provisioning.mjs` runs each enabled plugin's hook in turn and reports the results. One failing hook never stops the others. Core knows nothing about gates.

Callers: `init --project` (so `new` inherits it), `brain ensure`, and `plugin create`.

## States of a gate list

| State | Meaning | `ensure` does |
| --- | --- | --- |
| `configured` | record and `config.json` agree | nothing |
| `unrecorded` | `config.json` exists, no record | imports it |
| `unprojected` | record exists, no `config.json` | rebuilds it |
| `drifted` | both exist and differ | reports it, changes nothing |
| `invalid` | does not satisfy the contract | reports it, changes nothing |
| `missing` | neither exists | detects and records |
| `no-brain` | no project brain | reports it |

## Fleet

`ensure --all` and `coverage` read the registered project list from the global brain, and the host's brain on/off toggles. Activity comes from git commit time, never from names or paths.

## Boundary

`ensure` writes only `.agent/skills/code-quality/config.json`, its `.gitignore` (reports and locks) and the project vault record. It does not run any gate.
