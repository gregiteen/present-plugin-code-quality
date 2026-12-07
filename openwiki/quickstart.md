---
title: Code Quality quickstart
description: Inspect a repository's gate configuration, run its checks, and read the saved evidence.
type: guide
tags: [code-quality, getting-started, gates]
---

# Code Quality quickstart

Run these commands through the installed Total Recall CLI from the target checkout. The detector previews a proposal in `proposal.checks`. `ensure` sets up gates for a repository with a project brain and preserves existing gate lists. [Repository README](../README.md) · [CLI implementation](../cli.mjs) · [Gate setup implementation](../core/ensure.mjs)

```sh
total-recall code-quality detect --json
total-recall code-quality ensure --dry-run --json
total-recall code-quality ensure
total-recall code-quality gate list
```

Run a one-shot check in the background on the sanctioned host and join it before using the result. The default `fast` tier selects fast gates. `full` selects every configured gate, including checks with a legacy `remote` declaration. The runner executes on its current host. [Code Quality skill](../skills/code-quality/SKILL.md) · [Runner](../core/check.mjs) · [Tier normalization](../core/tier.mjs)

```sh
total-recall code-quality run --tier fast --json
total-recall code-quality report --json
total-recall code-quality report --runs --json
```

For a full run use `total-recall code-quality run --tier full`. In the cached report, check `host`, `gitHead`, `currentHead`, `ranChecks`, `skippedChecks`, and `status`. A run that passed the gates it selected can still produce a `partial` report. Use `report raw <check-id>` for command output. [Runner](../core/check.mjs) · [Report views](../core/report.mjs) · [Report adapter](../core/report-data.mjs)

## Where to go next

- [Gate setup and coverage](workflows/gate-setup.md)
- [Plugin core and gate monitor](architecture/plugin-core.md)
- [Saved reports and run receipts](workflows/reporting.md)
- [Fleet quality status and Mesh collection](workflows/fleet-status.md)
- [Source-bound repairs](workflows/repairs.md)
- [Plugin validation](workflows/plugin-validation.md)
- [Testing workflow](workflows/testing.md)
- [Full wiki index](index.md)
