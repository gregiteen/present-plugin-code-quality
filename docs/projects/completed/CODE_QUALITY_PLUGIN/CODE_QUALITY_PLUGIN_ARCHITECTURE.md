---
type: project_document
title: CODE_QUALITY_PLUGIN — Architecture
description: Canonical architecture and evidence-based correction reconciliation for the code-quality plugin.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, architecture, plugins, code-quality]
---

# CODE_QUALITY_PLUGIN — Architecture

> **Project Prefix**: `CODE_QUALITY_PLUGIN`  
> **Kanban State**: ✅ Completed  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## 1. Architecture Topology

```mermaid
flowchart TD
    A["Developer / Agent CLI\n(total-recall code-quality check)"] --> B["cli.mjs Handler"]
    B --> C["Lock Manager\n(Non-destructive machine lock)"]
    C --> D["Config Loader\n(Reads SSSS skill_config & config.json)"]
    D --> E["Tier Runner\n(Fast / Changed / Full)"]
    E --> F["Linters & Typecheckers\n(flake8, black, mypy, tsc, eslint)"]
    E --> G["Test Suites\n(pytest, Vitest, node --test)"]
    F & G --> H["Report Aggregator\n(Structured JSON output)"]
```

## 2. Components

- `cli.mjs`: CLI routing for `check`, `report`, `validate`, `gate list`.
- `core/config.schema.json`: JSON Schema defining valid gate tiers, tool paths, and scopes.
- `commands/`: Integration commands for Total Recall.

## 2026-09-30 evidence and correction scope

This reconciliation supersedes earlier readiness claims wherever they conflict. The five canonical documents remain tracked in this repository. Source inspection covered the manifest, CLI, relevant modules and tests at HEAD `c5ffedb` plus the current worktree; pre-existing concurrent implementation edits were preserved. No implementation changed and no external-repository tests ran during this documentation review. An implementation checkbox means code exists, not that live behavior has been certified.

The Total Recall host owns discovery, installation and dispatch; this repository owns the capability implementation, extension declarations and functional UI. Central static previews are currently unwired; their fabricated displays must not be attributed to a working plugin runtime. No product mock, stub, placeholder, fixed success or simulated metric is an acceptable delivered capability. Synthetic fixtures remain appropriate inside tests. Missing configuration and unavailable services must report non-success explicitly.

Coordination: Total Recall's `PLUGIN_IMPLEMENTATION_CORRECTIONS` tracker owns the canonical cross-repository handoff; its `PLUGIN_SHOWCASE_UI` tracker coordinates host showcase UI ownership. Resolve both through the registered host repository.

### Actual versus required topology

- **Current PIC-040:** The Total Recall host CodeQualityPreview.tsx:81 fabricates 42/42 tests and fixed passing gates; it is unwired, and is not proof of this plugin runner.
- **Required PIC-040:** Build a plugin-owned report UI from actual report data, exposing git revision, coverage, skipped gates, timestamps and infrastructure failures. Remove the central simulated preview or connect the real plugin surface.
- **Current PIC-041:** Existing architecture names core/config.schema.json, but the tracked file is skills/code-quality/core/config.schema.json; cli.mjs uses host skill-config support, not a self-contained gate configuration store.
- **Required PIC-041:** Correct architecture and CLI examples; verify installed host configuration delegation and runner/report commands on a clean brain.

Required UI data flow: host plugin registry → plugin-owned authenticated UI → capability handler → validated SSSS operation or actual runtime/provider → result with provenance → UI. Secrets resolve server-side; the browser receives no credential values. Generic host adapters render declared UI rather than hardcoded capability-specific React demonstrations. Test fixtures must never be imported by shipped runtime modules.

Historical v0.2.0 runner scope remains in completed/; these UI and documentation corrections are open follow-up work, not a retroactive claim that the runner is fake. The prior Mac mini run of the installed Total Recall copy passed 9 core tests; it does not certify this external HEAD, SSSS conformance, or unfinished UI. The schema lives at `skills/code-quality/core/config.schema.json`; CLI `check` validates config, while `code-quality-check` runs gates.


## Cloudroom contention follow-up — 2026-12-17
cloudroomAdmission in commands/cloudroom-run.mjs is shared by execution and dependency preparation, retries per-worker slot claims, releases partial exclusive claims before waiting, and retains source hash checks, isolation, cleanup and resource reserves. Mesh timeout extends to 590s to account for 45s admission wait; no change to production deployments or local gate safety.

Preparation receives the reviewed lock graph count. Only an exact zero-entry graph creates an empty node_modules directory after successful npm ci and manifest/lock digest checks. Nonempty graphs still require the installed tree. The worker image label and copy contract are unchanged.

## Job routing for gate runs — 2026-12-18
`commands/route.mjs` adds `run --route auto|mesh|cloudroom|local` and a saved `route` policy (schema `route.mode`, `route.localFallback`, optional scope and `waitSeconds`). `auto` prefers a Cloudroom worker on any node whose Cloudroom Core is ready when a prepared image is configured, else any online mesh peer with recorded access. `mesh` builds a source-only snapshot of the tracked top-level roots, transfers private `patternFile` lists separately with mode 0600, starts `mesh exec --detach`, polls `mesh job --wait`, and writes `reports/route-<job>.json`. Routing fails closed unless `localFallback` is explicit. Emits route evidence; no default policy change for other repositories.
