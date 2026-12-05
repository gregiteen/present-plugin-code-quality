---
type: guide
title: Testing Workflow
description: Detailed description of the testing process and strategies used in the repository
tags: [testing, workflow]
sources:
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-0177e18e0f2abbc312eeb8cf
    resource: repo://test/core.test.mjs
  - id: openwiki-source-1c5722d2631d26ae9449cdef
    resource: repo://test/report-binding.test.mjs
  - id: openwiki-source-915bbcdc1ed2441c8f2fc176
    resource: repo://test/snapshot.test.mjs
  - id: openwiki-source-823a1b25a9cb585677aca9fc
    resource: repo://test/state.test.mjs
  - id: openwiki-source-fleet-tests
    resource: repo://test/fleet-repair.test.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-10T03:01:51.822Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-15T10:20:52.690Z
---

## Testing Workflow

Run the suite with `npm test`, which is `node --test test/*.test.mjs` ([package.json](../../package.json)). Other scripts: `npm run validate` (`ssss conformance --engine`) and `npm run export` (`ssss export vault --profile sale --out dist/bundle.ucw.json`). Full gates and suites follow the repository's Code Quality skill: run them on the sanctioned test host, in the background, and read the real output and exit status ([skills/code-quality/SKILL.md](../../skills/code-quality/SKILL.md)). The runner now stops stalled or overloaded gates itself, see [Plugin core](../architecture/plugin-core.md).

## Test files

| File | Covers |
| --- | --- |
| [core.test.mjs](../../test/core.test.mjs) | The check runner and CLI: passing/failing command and grep gates, `run --tier fast\|full\|remote` (legacy `remote` reads as `full`; skipped checks are recorded), rejection of `--no-global-lock` through `run`, the sanctioned-host refusal for `full`, `remote` and `--only` full gates before any command starts, dependency restoration, `${REPO_ROOT}`/`${env:NAME}` env expansion, the report CLI's single truthful JSON document. Fixtures clear `TR_CODE_QUALITY_STATE` and `TR_CODE_QUALITY_NODE` so a developer's environment cannot leak in. |
| [report-binding.test.mjs](../../test/report-binding.test.mjs) | Reports are accepted only for their own repository (`foreign` otherwise). |
| [state.test.mjs](../../test/state.test.mjs) | State-directory resolution: override, walk-up, `.git` boundary, home exclusion. |
| [snapshot.test.mjs](../../test/snapshot.test.mjs) | The snapshot verb: git file lists, deny list, SHA-256 manifest. |
| [dependencies.test.mjs](../../test/dependencies.test.mjs) | Host dependency mapping (`disabled`, `none`, `present`, `installed`, `failed`). |
| [ensure.test.mjs](../../test/ensure.test.mjs) | `ensureGates`, `gateStatus`, `registeredProjects` and `detect`. |
| [plugin-check.test.mjs](../../test/plugin-check.test.mjs) | Manifest, referenced files, skill/package version agreement and UI chunk validation. |
| [fleet-status.test.mjs](../../test/fleet-status.test.mjs), [fleet-observations.test.mjs](../../test/fleet-observations.test.mjs), [fleet-repair.test.mjs](../../test/fleet-repair.test.mjs) | Node status anomalies, Mesh sampling and heartbeat reconciliation, repair eligibility and verification. |
| [chunks.test.mjs](../../test/chunks.test.mjs), [ssss-conformance.test.mjs](../../test/ssss-conformance.test.mjs) | UI chunks in `ui/chunks/` against `plugin.json` and `package.json`; SSSS engine conformance. |

## Strategies

- **Isolated fixtures.** Tests build a temporary repository and home directory and spawn `core/check.mjs` or `cli.mjs` against it.
- **Honest reports.** A gate that scans nothing, fails without parsed findings, or is skipped must not read as clean; the tests assert `ranChecks`, `skippedChecks` and the report status.
- **No raw secrets or foreign state.** Foreign reports are refused, and snapshots exclude private files.
