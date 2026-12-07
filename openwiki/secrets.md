---
title: Secrets and data boundaries
description: Code Quality screens source snapshots by path and limits the data returned in Mesh status samples.
type: reference
tags: [code-quality, data, snapshots, mesh]
---

# Secrets and data boundaries

The manifest delegates session verification to the Auth plugin. Code Quality's declared operations cover gates, reports, fleet evidence, and repairs. Credential storage and rotation are outside this plugin. [Plugin manifest](../plugin.json)

- **Source snapshots** collect present, regular tracked and unignored untracked files, package contents, the gate config, and sources from linked plugin repositories. The deny list refuses the entire snapshot if a selected path matches rules for environment files, private keys, browser profiles, or live brain data. This is a path check. Gate commands and their output are controlled by the repository. [Snapshot command](../commands/snapshot.mjs) · [Gate runner](../core/check.mjs)
- **Status** returns counts by default. `status --findings` adds private project names and report evidence. The Mesh inventory view uses aggregate quality counts and plugin rows. [Node status](../core/fleet-status.mjs) · [Mesh sample](../core/fleet-observations.mjs)
- **Gate reports** can hold findings, snippets, and raw tool output under `.agent/skills/code-quality/reports/`. Successful `ensure` calls add `reports/` and `.check.lock` to the state folder's ignore file when needed. [Gate runner](../core/check.mjs) · [Gate setup implementation](../core/ensure.mjs)

See [Fleet status](workflows/fleet-status.md) and [Reporting](workflows/reporting.md).
