---
title: Gate records and memory
description: Total Recall stores a gate configuration record and projects it into the repository for the runner.
type: concept
tags: [code-quality, configuration, memory]
---

# Gate records and memory

The configuration verbs delegate to Total Recall's skill-config CLI. The project vault's `skill_config` record holds the gate list, and `.agent/skills/code-quality/config.json` is its repository projection. `ensure` imports an unrecorded projection, rebuilds a missing projection, or reports drift when the record and file disagree. [CLI implementation](../cli.mjs) · [Gate setup implementation](../core/ensure.mjs)

Run evidence lives beside the projection in `reports/`. Fleet observations and repair case records use the global brain's private `config/code-quality/` directory through the host's `PluginStateStore`. [Gate runner](../core/check.mjs) · [Evidence stores](../core/fleet-io.mjs)

See [Gate setup](workflows/gate-setup.md), [Reporting](workflows/reporting.md), and [Fleet status](workflows/fleet-status.md).
