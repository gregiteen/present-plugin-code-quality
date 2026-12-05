# GATE_COVERAGE — Audit

> **Project Prefix**: `GATE_COVERAGE`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude (Claude Code desktop session)
> **Date**: 2026-11-24
> **Audit Status**: Complete
> **Audited commit**: 42adfb2 (tr-plugin-code-quality); core at d1f157d4

---

## Process note

Request from Greg (2026-11-24): find out why so many repositories have no code-quality gates, make sure the active repositories have them, update the code-quality plugin and the scaffolding for all repositories, and make sure everything is SSSS and has Total Recall installed. The requirement is saved globally as `every-active-repo-has-gates-ssss-tr`. Nothing was edited before this audit was complete.

## 1. Scope and method

- Request being audited for: the missing gates and their cause.
- In scope: this plugin, and the Total Recall core scaffolding that creates repositories.
- Out of scope: repositories that are backups, worktrees or third-party upstream clones (deepseek-harness, hermes-agent, pi, cloudroom), and Dabber CRM, which is archived by a standing rule.
- Method: read the owning source whole, ran the detector read-only against every repository with a package manifest, and compared each repository's gate files with its recorded gate list.

## 2. Inventory

| Area | Path | Finding |
| --- | --- | --- |
| Creation: project | `total-recall/src/cli/new.mjs`, `src/cli/init.mjs` | No call to code-quality |
| Creation: brain | `total-recall/src/core/project-brain.mjs`, `brain ensure` | No call to code-quality |
| Creation: plugin repo | `total-recall/src/cli/plugin/create.mjs` | No call to code-quality; the repository gets no brain either |
| Detection | `core/detect.mjs` | Narrow: misses gates the repositories already have |
| Contract | `core/config.schema.json` | `checks` needs at least one item |
| Session start | `plugin.json` | No `startup_check` |
| Record | project vault `system/skills/code-quality.md` | Usually git-ignored, so it does not travel with a clone |

## 3. Runtime surface

`total-recall code-quality` verbs before the change: `report`, `run`, `snapshot`, `gate`, `config`, `detect`, `init`. Only `detect --apply` and `init` create a gate list, and both need an agent or a person to run them in that repository.

## 4. Data and state

The gate list is a `skill_config` record in the project vault and its projection `.agent/skills/code-quality/config.json`. Both are machine-local in most repositories: `ssss`, `total-recall` and this plugin ignore `.agent/` entirely, and others ignore the vault. A clone or restore therefore loses the list and nothing notices.

## 5. Integrations

Total Recall core host modules used by this plugin: `src/cli/skill-config.mjs`, `src/core/skill-config.mjs`, `src/core/ensure-dependencies.mjs`, `src/core/brain-registry.mjs`. All are present in the installed core (3.50.3 and the checkout).

## 6. Security and privacy

The change runs only commands a repository already declares. It records no credentials, reads no secrets and makes no network requests. `ensure` never overwrites an existing gate list.

## 7. Standing-rule conflicts

| Rule | Conflict | Resolution |
| --- | --- | --- |
| `invariants-7b7d629d`: plugin work lives in its own repository | none | Plans and code live here; core gets only the generic hook |
| `no-hardcoded-repos` | fleet work needs to know repositories | Uses the registered project list and git activity only |
| `never-use-github-actions` | none | Gates run locally |
| `invariants-5ada9dd4`: gates run on the Mac mini | none | This host is the Mac mini |
| `commit-all-sessions-continuous` | other sessions hold uncommitted work in core | Only this project's files are committed; nothing of theirs is reverted |

## 8. Quality baseline

- Host: Gregorys-Mac-mini, macOS 27.2.1, Node 25.9.0.
- tr-plugin-code-quality: `npm test` gave 51 pass, 0 fail after `npm ci`. Before that the dependency folder was missing and the run failed for that reason alone (finding A-007).
- total-recall: `npx vitest run` on the six scaffolding specs gave 61 pass, 0 fail.
- Prior uncommitted work: this repository had package pin, wiki and quick-start changes; core had about 110 changed files from other sessions (brain selection, page notes, meta-harness). They were left alone.

## 9. Debt and dead code

Skill copies of `code-quality` (v2 era, no gate list) sit in many repositories. They make the folder look configured. `total-recall init --project` copies every global skill into each project, which is what puts them there. `preferences`-level rules say skills should not live in repositories; that cleanup belongs to the skill manager.

## 10. Deploy and operations

Shipping order: this plugin, then the core release that carries it. Rollback: reinstall the previous plugin version; `ensure` only adds, so removing the new verb leaves every recorded list in place.

## 11. Content and product fit

A repository with no gates should say so when a session starts, and creating a repository should leave it with gates, SSSS and a brain.

## 12. Findings register

| ID | Severity | Finding | Evidence | Disposition |
| --- | --- | --- | --- | --- |
| A-001 | P0 | No creation path sets up gates | `src/cli/new.mjs`, `init.mjs`, `project-brain.mjs`, `plugin/create.mjs` contain no code-quality step | Fix |
| A-002 | P0 | Missing gates are invisible | plugin declares no `startup_check` | Fix |
| A-003 | P1 | The detector misses real gates: `validate`/`conformance` scripts that run `ssss`, non-eslint `lint` scripts, Go, Rust and pytest | `core/detect.mjs` | Fix |
| A-004 | P1 | A repository with no npm scripts can never be set up (empty list, `minItems: 1`) | `core/config.schema.json`, `detect()` gave EMPTY for 2 repositories | Fix |
| A-005 | P1 | Gate lists are machine-local and lost on clone | `.gitignore` in `ssss`, `tr-plugin-code-quality` and others | Fix: track `config.json` in git, rebuild the record from it |
| A-006 | P1 | `plugin create` makes a repository with no brain, SSSS or gates | `src/cli/plugin/create.mjs` | Fix |
| A-007 | P2 | The machine-wide disk cleanup (system-monitor) deletes `node_modules` in repositories with no commit for 7 days when free space is under its floor, which breaks gates until they reinstall | `~/.agent/skills/total-recall/logs/system-monitor-cleanup.json`, removal of this repository's `node_modules` at 18:31 | Report; the runner already reinstalls |
| A-008 | P2 | Every plugin repository carries about 480 MB of `node_modules` because `total-recall-brain` is a devDependency. 14 GB is free on this disk, so gates cannot be run in every repository at once | `du` per repository | Report; run gates in small batches |
| A-009 | P2 | `tr-preflight --ack` ignores `--budget`, so the core repository's rules (7133 tokens) can only be acknowledged after a separate `context --budget` call | command output in this session | Report to core |
| A-010 | P3 | Seven repositories have gate files with no record, so the two layers can drift | `festech.live`, `documenso`, `hedgehog`, `PAT`, `ultrachat-ai-powered`, `total-recall-collab-g2`, and a backup | Fix through `ensure` (import) |
| A-011 | P0 | The gate contract rejected every `grep-forbid` pattern: the host's JSON Schema reader ignores a bare `required` inside `oneOf`, so both branches matched. No list with such a gate could be recorded or changed | `core/config.schema.json`; core's own list failed `config validate` | Fixed: each branch lists its own keys |
| A-012 | P0 | The `plugin-compliance` gate could never fail. `plugin chunks coverage --json` lists what is installed and always exits 0 | `total-recall/src/cli/plugin/chunks.mjs`, coverage verb | Fixed: `code-quality plugin-check` validates the working tree |
| A-013 | P0 | A global SSSS install shadows the version the SSSS plugin pins, so `brain ensure`, `init`, `new` and `plugin create` fail for every new repository on this machine | `Canonical SSSS package must match 0.14.5` | Fixed at source in tr-plugin-ssss, with a regression test that fails on the old code. Not released |
| A-014 | P0 | Installed default plugins pin two SSSS versions (10 pin 0.14.5; ssss and code-quality pin 0.14.6), and core refuses mixed pins, so no one core satisfies `brain ensure` | `total-recall/src/core/plugin-dependencies.mjs` | Open: needs the 0.14.6 release of core and every bundled plugin together |
| A-015 | P2 | Core's `init` spec for an explicit project root has a 20 second spawn limit and times out under load. The new hook adds about 0.3 seconds | measured in this session | Report |
| A-016 | P2 | `tr-plugin-auth` has an invalid UI block (`budget-key-caps`), and `tr-plugin-cloudroom` has two versions (`package.json` 0.1.0, `plugin.json` 0.2.0) | `plugin-check` | Report to their owners |
| A-017 | P0 | The bundled `operator-alerts` declares `./skills/operator-alerts/SKILL.md` but its `package.json` `files` list leaves `skills/` out, so the bundled copy never had it (3.50.3 too). Refreshing the installed copy for 3.51.0 removed the file, and `skill-manager watch` stops on the missing folder. Nothing checks that a bundled plugin ships the files its manifest names | daemon log 2026-11-25T04:27:24Z; `scaffold/.../operator-alerts` at v3.51.0 | Fix: plugin 1.1.3, core check at scaffold sync and in `check:package`, release 3.51.1 |
| A-018 | P0 | Fleet maintenance refreshes default plugin files under a running server. When a router plugin changes (auth 1.3.8), the running server answers 503 "router source changed; restart to load it" until it is replaced. On the cloud that stopped mesh secrets sync from 2026-11-25T04:19:39Z | `/api/secrets/mesh` on the cloud | Open: `deploy release` on the cloud (needs Greg); a refresh that leaves router plugins for the server replacement belongs in core |
| A-019 | P1 | On the cloud, five default plugins are linked git checkouts (code-quality, composable-cli, embeddings, operator-alerts, security) that nothing updates. They pin SSSS 0.14.5 exactly, so `update --defaults` stops at the first one and the rest of the defaults stay old | cloud `update --status`, `preparePluginDependencies` | Open: fast-forward the five with the cloud deploy |
| A-020 | P0 | Test suites never run as gates. In total-recall, festech.live, festech-modular and ultrachat-ai-powered, `test` (and in festech, `types` and `lint`) sit at tier `remote`. `code-quality run` accepts only `fast` and `full`, and only `code-quality-check --tier remote` reaches them. The rollout ran `--tier full`, so no saved report has ever run those suites. `coverage` lists the result as `stale`, not as a failure. The `remote` tier assumes a separate test node, but the Mac mini is the dev and test machine. gro-crm is not affected: its `mini` gate runs the whole suite (737 tests on 2026-11-25) | `code-quality report --json` in each repository, 2026-11-28: `skippedChecks` lists `test(remote)`; latest reports 2026-11-25 (total-recall), 2026-10-25 (festech.live), 2026-09-26 (festech-modular), 2026-10-17 (ultrachat, 1 of 13 checks ran) | Open: run `--tier remote` now (2026-11-28); at source, run tests under `full` on the Mini, refuse configurations with unreachable gates, and report skipped tests as a failure in `coverage` |
| A-021 | P1 | A gate that times out leaves its own run lock behind. The checker sends SIGTERM, then SIGKILL 5 seconds later, and gro-crm's `scripts/remote-gates.sh` lock (`~/.codex-gates/gro-crm.run.lock`) survived. The next check in the same run (`browser`) and every later run then fail in under a second with exit 75 until someone removes it. The 900s default timeout is also shorter than gro-crm's suite (1225s on 2026-11-25) | gro-crm runs at 2026-11-28T21:57:56Z (timeout) and 22:1xZ (exit 75, "lock could not be acquired"); lock owner token matched the killed run; no gate process alive | Removed that lock after checking its owner; gro-crm `mini` timeout set to 2700s. Open: the checker should stop the whole process group and give a wrapper time to release its lock, and a repo's timeout should be set from measured run time |

## 13. Impact on the requested change

### A-022. Fleet status and anomaly baseline (2026-12-01)

On the Mac mini, Code Quality 0.4.1 returned 75 registered projects, 67 active and 13 active without recorded gates. The 75 latest report states were 48 stale, 19 missing, 4 failed, 1 infrastructure failure and 3 clean. The report reader can retain a failed verdict after HEAD moves. A fleet consumer needs the failed verdict and its revision evidence before deciding whether to recheck or repair. The coverage payload carries private paths and has no versioned status summary. This gap blocks the first Code Quality contribution to FIN-17 and FIN-18.

The owner plugin is linked to this checkout and its manifest is valid. The local server health check returned 3.52.17. The instruction endpoint returned HTTP 500 during startup verification. The local fleet inventory operation itself exited 0. The startup error remains separate from the inventory evidence.

### A-023. Cross-node reporting and repair handoff (2026-12-01)

Authenticated Mesh execution reached the cloud and laptop. Both returned exit 2 for `code-quality status` because their current release lacks the operation. The local Alerts responder is enabled and already owns deduplication, dispatch limits and Metaharness handoff. Its standing deploy configuration makes direct reuse for unattended write actions too broad. Automations supports selected-node placement and failed-run receipts. Native Plugin State Store supports versioned private SSSS writes and segmented append-only records. No Code Quality scheduler, global status projection or source-matched repair case existed in the linked checkout.

The first local live sweep recorded five enrolled nodes. The Mac mini supplied current evidence, two reachable peers lacked the operation and two peers were offline. Plugin Manager observed 43 installations on the Mac mini. The bounded probe recorded 37 structured owner responses and five failed probes, plus Code Quality's degraded verdict. A structured reply establishes command response. Plugin-specific runtime health still depends on owner evidence.

A-001 to A-006 shape the change. A-007 and A-008 limit how verification can run: the disk cannot hold dependencies for every repository.

### A-024. Primary skill release drift (PLUGIN-SKILL-01)

On the Mac mini at owner revision `01f0c7a` (Code Quality 0.4.2), the real `total-recall code-quality plugin-check` runner returned exit 0 for a primary skill at 0.4.2 and at 0.4.1. Removing the file returned exit 1 with the existing missing-path diagnostic. The parent reproduced these results in JSON and text with the owner's full plugin fixture. The owner reproduced them in JSON with a minimal scaffold, then used the full fixture for the regression.

`core/plugin-check.mjs` compares the package and manifest versions and checks declared skill paths for existence. It never reads skill release metadata. Total Recall's skill registry uses the host frontmatter parser and gives `metadata.version` precedence over top-level `version`. The host's `plugin create --from-skill` copies the skill as-is and declares it under the new plugin's ID without retaining an import marker. Such a skill therefore needs an explicit choice of release ownership.

Disposition (P1). Check an explicit primary skill release against the manifest and preserve the existing file checks. The owner handles this in its isolated checkout as the child of `lesson-fix-40d919be950568ad`.

Verified on 0.4.3. The same full owner fixture returned exits 0, 1 and 1 in both JSON and text for matching, stale and deleted skill files. The stale finding names `skills/code-quality/SKILL.md` and directs the author to update 0.4.1 to the manifest's 0.4.3. The joined full-tier Mac mini run passed all three gates and all 83 owner tests. See the tracker for the run receipt.

## 14. Decisions

| Question | Default taken |
| --- | --- |
| Overwrite existing gate lists? | Never |
| What counts as active? | Registered, enabled project brains with a commit in the last 30 days, plus repositories named with `--repo` |
| Can a gate be invented? | No. The detector proposes only commands the repository already has, plus a conflict-marker check where nothing else exists |

## Completion checklist

- [x] Sections 1 to 14 recorded
- [x] Baseline run before any change (section 8)
- [x] Every finding has a severity and a disposition
- [x] Audit status set to Complete and the commit recorded

## CQ-LOCAL-FULL — Full tests carry a misleading tier name

The Core repository still declares its Vitest gate with tier `remote`, although the configured test machine is the current Mac mini. The checker runs the suite where invoked. On December 2 the ordinary `code-quality run --tier full` excluded that gate in Core, so the coordinator used the owner checker with `--tier remote` to select it locally. An operator reasonably interpreted the public name as a network transfer. The audit owner is Code Quality. Core owns its gate configuration and release references.

Owner source at `0d09f0c` already offers `fast` and `full` in the native CLI and assigns detected tests to `full`. The shared checker still orders `remote` above `full`. The schema and standalone command accept the old spelling, and the checkout's older scripts have a separate selector and report reader. The current report identifies the source revision without recording the execution hostname. The tracked Core config has no machine-enforced host field. Its test description and `remoteHint` name the sanctioned host in prose, while its pre-push script can use `remoteNode` or `TR_CODE_QUALITY_NODE` to select the transport and verify source identity.

The first Core release-scale test via public `run --tier full` passed the eight pre-suite gates and hit the plugin wrapper's 600-second deadline. Core allows its Vitest gate 1,800 seconds. The host supports a separate terminal-only `cli_timeout_ms`, which the owner has not declared for `run`.
## Gate procedure duplicated in the Core capsule

The old Core-scoped `invariants-85137813` instructed agents to run the full suite following significant changes. This sent agents to the same slow gate during implementation. The operator explicitly requires approval before full suites and prefers focused verification for routine changes.

The Core edit capsule still delivers a 308-token historical Code Quality direction. Its file paths and tier labels predate the installed CLI. The canonical owner skill explains the current CLI and report fields. The gate implementation also owns background task execution guidance, the machine-wide lock, and stale source verification.

## Full-suite approval superseded by runner monitoring — 2026-12-04

On 2026-12-04 Greg replaced the approval requirement: agents may start full suites and full gates without asking, as long as the run is monitored. The global invariant `full-suites-allowed-when-monitored` holds that rule. He then required the plugin itself to provide the monitoring, not only the skill text.

The approval requirement from `ef662f2` was only skill text and these documents. No code enforced it. The runner in `core/check.mjs` already runs in the background, holds a machine-wide lock and a repo lock, and kills a gate at its timeout (default 900 seconds). It has no stall detection: a gate that prints nothing for 14 minutes looks the same as one that is working. It has no host-load watch either: a full suite can push the host far past Metaharness admission while agents wait. The uncommitted `registerManagedLoad()` change makes Metaharness count a gate run as a managed job, but nothing stops a run that overloads the host.

## Overload monitor counts the gate's own load — 2026-12-04

Core run `7efd73ca-e5de-4ed5-afe9-47bc48a8a17a` stopped `npm test` after eight checks. The runner's overload stop (commit `03d5bf5`) compared the host's one-minute load per core with `monitor.maxLoadPerCore`, and a parallel test suite is itself the host's main consumer, so the gate's own load tripped the stop. The stop reported the gate as `overloaded`, exit 2, and held Skill Manager job `mx9gnrbj-4d3d5de8`. Cancelled job `mx9goltw-bc090943` was the first attempt at this fix; this change replaces it.

Cause: the sampler treated all host load as overload, including the gate's own process tree. Fix at source in `runCheck`: subtract the CPU of the spawned child and every descendant, and count only the remainder.

The follow-up review of `b6be422` found a second attribution error. The one-minute load average includes queued work and retains earlier activity, while a CPU-time delta measures only execution during the current sample interval. Subtracting the latter from the former can leave the gate's queued or earlier activity in the remainder. The previous worker's full run stopped while still on `ssss-validate` and did not verify the final source.
