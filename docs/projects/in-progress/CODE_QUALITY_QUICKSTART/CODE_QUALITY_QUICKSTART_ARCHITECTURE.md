# CODE_QUALITY_QUICKSTART — Architecture

> **Project Prefix**: `CODE_QUALITY_QUICKSTART`
> **Kanban State**: 🏗️ In Progress
> **Author**: Codex
> **Date**: 2026-11-21
> **Based on audit**: CODE_QUALITY_QUICKSTART_AUDIT.md (Complete, 42adfb2)

---

## Ownership

The plugin manifest and installed CLI define the command surface. The owner README documents it. The observed output is rendered locally into one evidence asset, [Local CLI screenshot](quickstart.png).

## Boundaries

The detector proposes gates. The run needs a Total Recall project brain and configured gates. Gate commands can execute project code. `snapshot` copies source to the configured test node and is a separate cross-host operation.

The delivery changes documentation and evidence files. It leaves the plugin runtime, installed bundle, and generated wiki allocation under their existing owners.
