---
title: Code Quality skill
description: The plugin publishes a Code Quality skill for running gates and interpreting repository and fleet evidence.
type: reference
tags: [code-quality, skills, plugins]
---

# Code Quality skill

`plugin.json` declares the `code-quality` skill at `skills/code-quality/SKILL.md`. It covers one-shot background runs, full-tier monitoring, report receipts, Mesh status, and scoped repairs. The checkout's local Code Quality skill and compatibility scripts describe the repository workflow. Gate execution uses the shared plugin core. [Plugin manifest](../plugin.json) · [Published skill](../skills/code-quality/SKILL.md) · [Local skill](../.agent/skills/code-quality/SKILL.md) · [Checker shim](../.agent/skills/code-quality/scripts/check.mjs)

The plugin's working-tree compliance check compares an explicit primary skill release with the manifest version. Supporting skills can retain their own versions. See [Plugin validation](workflows/plugin-validation.md). [Plugin checker](../core/plugin-check.mjs)
