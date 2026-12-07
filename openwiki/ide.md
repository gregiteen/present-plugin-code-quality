---
title: IDE and agent entry points
description: Agents use the Total Recall CLI and Code Quality's declared operations from the target checkout.
type: reference
tags: [code-quality, cli, agents]
---

# IDE and agent entry points

IDE personalization and instruction-file generation are outside the Code Quality plugin. An agent invokes `total-recall code-quality` from the target checkout and uses the published [Code Quality skill](../skills/code-quality/SKILL.md) for the run and reporting procedure. The manifest declares the CLI handler, the `code-quality-check` background command, and Home and report panels. [Plugin manifest](../plugin.json) · [CLI implementation](../cli.mjs)

See [Agent runtime](architecture/agent-runtime.md) for checkout resolution and [Testing workflow](workflows/testing.md) for the background run procedure.
