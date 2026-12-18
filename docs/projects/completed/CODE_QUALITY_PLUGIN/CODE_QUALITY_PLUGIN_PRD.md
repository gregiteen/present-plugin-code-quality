---
type: project_document
title: CODE_QUALITY_PLUGIN — Prd
description: Canonical prd and evidence-based correction reconciliation for the code-quality plugin.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, prd, plugins, code-quality]
---

# CODE_QUALITY_PLUGIN — PRD

> **Project Prefix**: `CODE_QUALITY_PLUGIN`  
> **Kanban State**: ✅ Completed  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## 1. Overview & Vision

`tr-plugin-code-quality` is the universal, two-layer code quality and test gate plugin for Total Recall. It allows projects across diverse tech stacks (TypeScript, Python, Go, Rust) to define and execute linting, type-checking, formatting, and test suites with machine-wide lock safety and SSSS configuration auditing.

## 2. Key Capabilities

1. **Two-Layer Skill Architecture**: The core logic updates via plugin deployment without clobbering repo-specific gate definitions.
2. **Lock Safety**: Cooperative filesystem locking that prevents concurrent gate collisions without killing active processes.
3. **Structured Reports**: Clean JSON and terminal reports distinguishing fast, pre-commit, and full CI tiers.
4. **SSSS Config Sync**: Repo configuration tracked in the SSSS vault with schema SHA-256 verification.

## 2026-09-30 evidence and correction scope

This reconciliation supersedes earlier readiness claims wherever they conflict. The five canonical documents remain tracked in this repository. Source inspection covered the manifest, CLI, relevant modules and tests at HEAD `c5ffedb` plus the current worktree; pre-existing concurrent implementation edits were preserved. No implementation changed and no external-repository tests ran during this documentation review. An implementation checkbox means code exists, not that live behavior has been certified.

The Total Recall host owns discovery, installation and dispatch; this repository owns the capability implementation, extension declarations and functional UI. Central static previews are currently unwired; their fabricated displays must not be attributed to a working plugin runtime. No product mock, stub, placeholder, fixed success or simulated metric is an acceptable delivered capability. Synthetic fixtures remain appropriate inside tests. Missing configuration and unavailable services must report non-success explicitly.

Coordination: Total Recall's `PLUGIN_IMPLEMENTATION_CORRECTIONS` tracker owns the canonical cross-repository handoff; its `PLUGIN_SHOWCASE_UI` tracker coordinates host showcase UI ownership. Resolve both through the registered host repository.

### Required outcomes and acceptance

- **PIC-040:** Build a plugin-owned report UI from actual report data, exposing git revision, coverage, skipped gates, timestamps and infrastructure failures. Remove the central simulated preview or connect the real plugin surface. Acceptance: Missing/stale report never shows passing; real failed/skipped/empty-scope gates render accurately and links open the actual report.
- **PIC-041:** Correct architecture and CLI examples; verify installed host configuration delegation and runner/report commands on a clean brain. Acceptance: Install, configure one real gate, run in background, read report and re-run after source changes on the Mac mini; confirm SSSS skill_config remains canonical.

Users must be able to perform the capability through an installed plugin surface, with real loading, empty, permission, error and recovery states. Durable configuration and records use plugin-owned SSSS primitives through the host operation contract. Reports are projections and must show provenance. A catalog entry, export bundle or passing mocked contract test alone does not establish readiness.

Historical v0.2.0 runner scope remains in completed/; these UI and documentation corrections are open follow-up work, not a retroactive claim that the runner is fake. The prior Mac mini run of the installed Total Recall copy passed 9 core tests; it does not certify this external HEAD, SSSS conformance, or unfinished UI. The schema lives at `skills/code-quality/core/config.schema.json`; CLI `check` validates config, while `code-quality-check` runs gates.


## Cloudroom contention follow-up — 2026-12-17
Use Cloudroom as the normal gate backend for repositories with verified source/image policy. Local machine-wide contention must not stop independent isolated repository testing. Transient worker capacity contention should wait within supported transport budget; genuine memory/disk/admission or transport failure must remain explicit, not become a false passing test.

Support exact zero-entry standalone npm lockfiles without treating a missing nonempty dependency installation as valid. Preserve the exact package and lock checks and successful npm ci requirement.

## Job routing requirement — 2026-12-18
Gate runs can be routed as jobs to any open mesh machine or to Cloudroom on any node whose Core is ready; `auto` prefers Cloudroom with a prepared image, else any open machine; routing fails closed without explicit local fallback.
