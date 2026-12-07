---
title: Code Quality architecture
description: Code Quality connects a shared runner to repository configuration, local reports, and Mesh observations.
type: overview
tags: [code-quality, architecture]
---

# Code Quality architecture

- The CLI and standalone check and report commands use the plugin's shared runtime. The host owns skill configuration and dependency preparation. [Agent runtime](architecture/agent-runtime.md) · [CLI](../cli.mjs) · [Subprocess dispatch](../commands/run-core.mjs)
- A repository gate list is a Total Recall `skill_config` record with a local `config.json` projection. The one-shot runner uses that projection and saves results under the repository's gate state directory. [Plugin core](architecture/plugin-core.md) · [Configuration schema](../core/config.schema.json) · [Gate runner](../core/check.mjs)
- Node status summarizes registered repositories. Mesh collection combines node receipts and plugin inventory in a saved fleet projection. Repair verification uses independent gate evidence in an isolated worktree. [Fleet status](workflows/fleet-status.md) · [Source-bound repairs](workflows/repairs.md) · [Mesh collection](../core/fleet-observations.mjs) · [Repair implementation](../core/fleet-repair.mjs)

See the [architecture index](architecture/index.md) for the runtime and core pages.
