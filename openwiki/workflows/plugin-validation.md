---
title: Plugin validation
description: Validate a plugin checkout's manifest references, UI chunks, and release versions with the working-tree gate.
type: guide
tags: [code-quality, plugins, validation, skills]
---

# Plugin validation

Run from the plugin checkout root. The detector proposes this command as a fast gate named `plugin-compliance` when the repository contains `plugin.json`. The checker uses the working tree. [CLI implementation](../../cli.mjs) · [Detector](../../core/detect.mjs) · [Plugin checker](../../core/plugin-check.mjs)

```sh
total-recall code-quality plugin-check
total-recall code-quality plugin-check --json
```

The checker validates `plugin.json` via the Total Recall plugin loader. It checks that referenced files exist in the repository, including declared CLI and command handlers, runtime modules and routers, capability and compile entry points, UI element modules and design tokens, a branding logo, and every declared skill path. With a valid manifest it validates the Markdown files in `ui/chunks/` through the host's UI chunk validator. If `package.json` has a version and the manifest has a version, the two must agree. [Plugin checker](../../core/plugin-check.mjs)

For the declared skill whose ID equals the plugin ID, a valid manifest triggers a primary skill version check. It reads `metadata.version` first and falls back to the top-level `version`. An explicit version must match the plugin manifest. A legacy primary skill without an explicit version passes this check. Supporting skills with distinct IDs retain independent versions, and their declared files still have to exist. [Plugin checker](../../core/plugin-check.mjs) · [Plugin validation tests](../../test/plugin-check.test.mjs)

JSON output contains `ok`, `errors`, and `warnings`. Findings give the file and message. Text output uses `file:1: error: message` so the runner's `generic` parser can locate the finding. Warnings are printed as notes. Validation errors make the CLI exit `1`. At the documented revision the plugin manifest, package version and published skill are `0.4.4`. [Plugin checker](../../core/plugin-check.mjs) · [Plugin manifest](../../plugin.json) · [Package metadata](../../package.json) · [Published skill](../../skills/code-quality/SKILL.md)
