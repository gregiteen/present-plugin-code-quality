# GATE_COVERAGE — Project Tracker

> **Project Prefix**: `GATE_COVERAGE`
> **Kanban State**: 🏗️ In Progress
> **Author**: Claude (Claude Code desktop session)
> **Date**: 2026-11-24
> **Based on audit**: GATE_COVERAGE_AUDIT.md (Complete, 42adfb2)

---

## Phase 0: Audit

- [x] Audit complete, baseline recorded

## Phase 1: Plugin (A-002, A-003, A-004)

- [x] Detection improvements
- [x] `ensure`, `coverage`, `gate-status`, provisioning module
- [x] Manifest, startup check, version 0.4.0
- [x] Tests

## Phase 2: Core scaffolding (A-001, A-006)

- [x] Generic provisioning hook
- [x] `init --project`, `brain ensure`, `plugin create` call it
- [ ] Bundled plugin copy synced (held: syncing it alone makes core refuse mixed SSSS pins, see A-014)
- [x] Specs

## Phase 3: Rollout

- [x] Total Recall and SSSS where missing
- [x] Gates in every active repository
- [x] Gates run and reports read

## Phase 4: Verification

- [x] Coverage report shows no active repository without gates
- [ ] Commits recorded

### PLUGIN-SKILL-01

- [x] Reproduce the stale primary skill acceptance through the real CLI (A-024).
- [x] Add primary skill release validation and bump the owner release to 0.4.3.
- [x] Verify the real CLI regression and join the owner suite on the Mac mini.

## Verification Log

- PLUGIN-SKILL-01 on Gregorys-Mac-mini (Node v25.9.0). The focused `node --test test/plugin-check.test.mjs` before the fix exited 1. Both stale-version assertions received exit 0 from the real runner, producing 9 passes and 3 failures including the parent test.
- After the fix, the full owner fixture through `total-recall code-quality plugin-check` returned 0 for matching 0.4.3, 1 for stale 0.4.1 and 1 for the deleted skill, in JSON and text. The stale result identified `skills/code-quality/SKILL.md` and directed the author to update the skill to 0.4.3. The missing case retained `skills[0].path is missing: ./skills/code-quality/SKILL.md`.
- Joined `total-recall code-quality run --tier full` with the isolated owner on the Mac mini. Run `27d3828e-bc5f-471f-9c15-57bc38e9ac21` exited 0 with three passing gates, no skipped checks and no findings. `ssss-validate`, `plugin-compliance` and `test` each exited 0. Raw `npm run test` output recorded 83 passes, 0 failures, 0 cancelled and 0 skipped in 8919.978709 ms. The receipt identifies base `01f0c7afda824a4951106eae5ea072df0f9c246f` with the candidate changes in the working tree.
- Plugin: `npm test` 67/67. The regression tests fail on the old code for the contract, the plugin check and the toolchain shadowing.
- SSSS plugin: `npm test` 36/36, two new tests proven to fail on the old resolver with the same message the machine showed.
- Core: full suite `npx vitest run` 451 files, 4039 tests, exit 0, on the working tree with other sessions' uncommitted work.
- End to end in an isolated home: `brain ensure` gave an npm repository `ssss-validate, test` and a docs-only repository `conflict-markers`.
- Rollout: 52 repositories recorded (42 created, 2 imported, 7 already there, core's drift recorded from its committed file). `coverage` reports no active repository without gates. 77 of 77 registered repositories are ready for Total Recall and SSSS; six that had no brain got one.
- Gates run: 46 repositories at full tier (fast for `ssss` and `portfolio-site`). 42 fully green after the fixes; `tr-plugin-auth`, `tr-plugin-cloudroom`, `tr-plugin-collab` and `tr-plugin-creative-search` are red for reasons of their own (below).
- Not run: `total-recall`, `a product web app`, `a modular product app`, `gro-crm`, `a chat product app`, `deepseek-harness`, `openwiki` gate runs.

Red gates found:

| Repository | Gate | Reason |
| --- | --- | --- |
| tr-plugin-auth | plugin-compliance | `ui/chunks/budget-key-caps.md` breaks the block contract |
| tr-plugin-cloudroom | plugin-compliance | `package.json` 0.1.0, `plugin.json` 0.2.0 |
| tr-plugin-collab | test | WebSocket test expects 404, core's plugin host answers 503 |
| tr-plugin-creative-search | test | reads this machine's SearXNG settings, so it fails where search is configured |

## Open

- [ ] Release: SSSS 0.14.6 in core and every bundled plugin together, then code-quality 0.4.0 and SSSS plugin 0.2.3 in core's bundle (A-013, A-014)
- [ ] Commit and push: plugin, core hook, and each repository's `config.json`
- [ ] Owners to fix the four red gates
- [x] A-020: run tests in total-recall, a product web app and gro-crm (`code-quality-check --tier remote`, 2026-11-28). total-recall: 9 of 9 green, `npm test` exit 0 in 445s at d1f157d4. a product web app: red, see below. gro-crm: `mini` timed out at the 900s default
- [x] gro-crm: `checks.0.timeoutSeconds` set to 2700 (the suite took 797s on 2026-11-21 and 1225s on 2026-11-25). The first rerun failed in 0.3s on the lock the killed run left (A-021); after removing it, `--tier remote` passed at ff87807: `mini` exit 0 in 1334s (737 tests and 25 subtests passed), `browser` exit 0 in 81s. Shown as stale only because another session edits gro-crm during the run
- [ ] a product web app: 6 of 869 tests and `ssss-bridge` fail, all from the uncommitted SSSS 0.11.2 → 0.14.6 pin in the working tree: four core types missing from the registry (`resource`, `role`, `trigger`, `thread`), four files importing SSSS by a non-physical path (`routers/pages.ts`, `routers/pwa.ts`, `SsssKernelBridge.ts`, `SsssSqlAdapters.ts`), and `asset` writes missing `name` and `encoding` (ai and brand integration tests)
- [ ] A-020: at source, tests run under `full` on the Mini; `run` refuses unreachable gates; `coverage` reports skipped tests as a failure
- [ ] A-020: run tests in a modular product app, a chat product app, openwiki and deepseek-harness

### Node-local status delivery

- [x] CQ-F01 (FIN-17 and FIN-18, A-022). Verify the node-local status receipt and active anomaly list through the real plugin CLI.
- [ ] Complete the release checks and publish the owner change.
- [x] CQ-F02 (FIN-16 to FIN-18). Implement authenticated collection, private SSSS state, heartbeats and Operator Alerts routing. Verify local persistence, real peer responses and scheduled runs.
- [x] CQ-F03 (FIN-19). Implement source-bound repair dispatch, independent case verification and scheduled queue. Verify rejection of stale, incomplete or clean source evidence.
- [ ] Verify current peer receipts after rollout and move the fleet collector to the designated global node.
- [ ] Observe live delivery and recovery for an expected heartbeat outage.
- [ ] Verify one genuine eligible failure through managed dispatch, independent gates and owner integration. Leave the repair watcher unconfigured until a scoped checkout is authorized.

## Full gate and test host (CQ-LOCAL-FULL)

- [x] Reproduce the difference between the public full tier and Core's configured test tier.
- [x] Implement and verify the public full tier in Code Quality.
- [x] Verify the complete local gate through the public command and record the tested source.
- [ ] Reconcile Core's recorded gate list, sync the scaffold bundle, and update the release checklist. Core commit `6de2ec7f` changed the tracked gate and README.

## CLI help in a fresh home

- [x] Verified help for the namespace, snapshot, gate status and host config operations. The Core help audit passed all 17 Code Quality entries.
- [x] Verified snapshot inventory parsing with both npm output formats and the real npm 12.2.3 fixture.

## Action Log

| Timestamp (UTC) | Agent | Action / files or commands | Result | Evidence |
| --- | --- | --- | --- | --- |
| 2026-11-25T01:28:00Z | Claude (Claude Code) | Preflight, recall, inventory of 73 repositories, read plugin and core creation paths | Cause found (A-001 to A-010) | GATE_COVERAGE_AUDIT.md |
| 2026-11-25T01:35:00Z | Claude (Claude Code) | Saved rule `every-active-repo-has-gates-ssss-tr` (global) | Saved | memory vault, global |
| 2026-11-25T01:36:00Z | Claude (Claude Code) | Baselines: plugin `npm test` 51/51 after `npm ci`; core six scaffolding specs 61/61 | Pass | this audit, section 8 |
| 2026-11-25T01:40:00Z | Claude (Claude Code) | Wrote audit, PRD, architecture, development plan, tracker | Written in order | this folder |
| 2026-11-25T01:50:00Z | Claude (Claude Code) | Detection, `ensure`, `coverage`, `gate-status`, provisioning; manifest 0.4.0; tests | 61 then 62 pass | `test/ensure.test.mjs` |
| 2026-11-25T01:55:00Z | Claude (Claude Code) | Core hook `src/core/project-provisioning.mjs`; `init.mjs`, `brain.mjs`, `plugin/create.mjs` | Specs pass | vitest |
| 2026-11-25T01:56:00Z | Machine | OS shut down and restarted (orderly, no panic); edits and installed plugin intact | Verified | `last`, diff |
| 2026-11-25T02:02:00Z | Claude (Claude Code) | Bumped core's SSSS pin to 0.14.6, specs failed (mixed pins), reverted both the bump and the bundled copies | Core back to its earlier state, 54/54 | vitest |
| 2026-11-25T02:03:00Z | Claude (Claude Code) | Fixed the shadowed resolver in tr-plugin-ssss; regression tests fail on old code | 36/36 | `capability/toolchain.cjs` |
| 2026-11-25T02:05:00Z | Claude (Claude Code) | Created six missing brains with core's own functions against a throwaway shared folder | 77/77 ready | `inspectRequiredPlugins` |
| 2026-11-25T02:07:00Z | Claude (Claude Code) | Replaced the `plugin-compliance` gate that cannot fail; rolled out gates | 42 created, 2 imported | `code-quality coverage` |
| 2026-11-25T02:28:00Z | Claude (Claude Code) | Ran gates in 46 repositories, one at a time; removed the 19 dependency folders the run installed | 41 green, 5 not | saved reports |
| 2026-11-25T02:33:00Z | Claude (Claude Code) | Fixed a type-gate false positive (`typescript` as a library) and removed it from tr-plugin-design; made state folders ignore reports and locks | 67/67, design green | saved reports |
| 2026-11-25T02:40:00Z | Claude (Claude Code) | Core full suite | 451 files, 4039 tests, exit 0 | vitest log |
| 2026-11-25T04:47:00Z | Claude (Claude Code) | Confirmed the two failures a peer session reported after 3.51.0: the bundled alerts plugin lacks its declared skill (A-017); the cloud server refuses auth routes since its plugin files changed (A-018) | Recorded before any change | `curl` on the cloud, daemon log, scaffold copy |
| 2026-12-01T08:10Z | Codex | Fleet sweep preserved the gate audit, quick start, checked-in OpenWiki surfaces and current brain dependency pin | Both configured fast gates passed on the Mini | `total-recall code-quality run --json` |

- 2026-12-01T20:59:34Z — Codex verified the owner dependency update to SSSS 0.14.8. The configured gate commands passed on the Mac mini. Project scaffold repair separately reported a current 0.14.8 receipt.

| 2026-12-02T02:59:03Z | Codex | Audit current inventory and declare the Code Quality pilot slice | 75 registered and 67 active on the Mac mini. Instructions returned HTTP 500. | A-022 and CQ-F01 |
| 2026-12-02T03:03:28Z | Codex | Implement and verify the linked owner's status operation. | 64 of 67 active repositories affected. 13 uncovered, 12 missing results, 2 unverified, 52 stale, 14 partial and 5 failed including infrastructure. Conditions can overlap. All five failures carry stale evidence. | `code-quality status --json` and `status --findings --json`. SSSS conformance, plugin compliance and all 70 tests passed on the Mac mini. |
| 2026-12-02T03:03:29Z | Codex | Check release prerequisites. | The Total Recall preflight hook denied the owner push skill's required Git search. The source is verified in the linked Mac mini checkout. GitHub release remains pending. | `code-quality plugin-check --json` and `total-recall git diff --check` exited 0. |
| 2026-12-02T03:06:25Z | Codex | Observe Mesh and owner integration baseline. | Authenticated cloud and laptop answered exit 2 for the newer status operation. Verified the existing operator responder configuration and native SSSS store contract. | A-023 · CQ-F02 and CQ-F03 |
| 2026-12-02T03:17:45Z | Codex | Collect authenticated Mesh and plugin evidence and persist the receipt. | Five enrolled nodes. One current, two unsupported and two offline. Mac mini inventory listed 43 plugins. 37 returned structured status, five probe calls failed and Code Quality reported degraded. Read back the native SSSS projection. | `code-quality fleet-watch --json` and `fleet-report --json` |
| 2026-12-02T03:19:44Z | Codex | Place both selected-node watchers on the Mac mini. | Both had successful scheduled results at 20:19 and 20:22 Denver. The cloud reached the Mac mini report through Mesh. Desktop and Telegram alert routes resolved in dry run. Repair remains unconfigured. | `plugin-tasks:147f585d892848dce25f` · `plugin-tasks:f61121641e7bd8e6ffc5` |
| 2026-12-02T03:22:47Z | Codex | Recheck the prior Music Generator failure on its current clean revision. | Both gates passed at `a8b989a2`. Repair refused to start without an eligible current failure. | Run `c667225e-26a4-4323-97ac-7f3a40fe5f08` |
| 2026-12-02T03:24:10Z | Codex | Verify the Code Quality implementation and release boundary. | All three configured gates passed, including 75 tests. Native system log and SSSS persisted the same gate run ID. Metaharness's router benchmark passed its configured thresholds on 34 cases. The required push search remains blocked by the preflight hook. | Gate run `eb1abba9-2039-443f-a472-bb72f957ea3e` · Benchmark `a519d293-7e1c-4237-8730-31b839ad153f` |
| 2026-12-03T02:15Z | Claude Code (subagent) | Found the A-022 and A-023 work (status receipt, fleet collector, repair cases, gate run receipts, 0.4.2) uncommitted a day later; no session was editing this checkout. Re-ran the gates and committed it in three commits: source with tests, blocks, manifest and package files; skill correction; project documents. Corrected the skill: gates are provisioned by `init --project`, `new` (it runs `init --project`), `brain ensure`, `brain register` and `plugin create`; plain `init` runs no provisioning. | `npm test` 75/75, `code-quality plugin-check` passed, `plugin-manager audit-skills` 43/43, installed `status --json` returned a `code-quality.fleet-status/v1` receipt (degraded, 67 active). Not done: no push or release; peer receipts, live heartbeat alert and a real repair remain open as listed above. | Core `src/cli/init.mjs` (provisioning inside the `--project` block), `src/cli/new.mjs` (runs `init --project`), `src/cli/brain.mjs` (`ensure` and `register`); `core/provision.mjs` |
| 2026-12-03T01:46:24Z | Codex | Read the five owner documents, checked the host parser, registry and import contracts, and reproduced the initial CLI behavior on the Mac mini. | The first minimal fixture lacked a required Home. With the existing scaffold flag, matching and stale versions exited 0 and the missing file exited 1. The parent independently saw 0, 0 and 1 in both output modes with the full owner fixture. | A-024 and PLUGIN-SKILL-01 |
| 2026-12-03T01:48:21Z | Codex | Ran the real CLI regression before changing the checker, then added primary skill validation and bumped the patch release. | Both stale-version cases reproduced the defect. The checker now uses host frontmatter and keeps supporting skill versions independent. | `test/plugin-check.test.mjs`, `core/plugin-check.mjs`, owner skill and release metadata |
| 2026-12-03T01:49:18Z | Codex | Joined the full Mac mini gate run and the direct CLI rerun in both output modes. Checked the owner release metadata and Plugin Manager link. | All three gates and 83 tests passed. The CLI returned 0, 1 and 1 as expected. The candidate is 0.4.3 and Plugin Manager reports the active link at 0.4.2. | `27d3828e-bc5f-471f-9c15-57bc38e9ac21` and Metaharness job `mx6w5khu-f6704017` |
| 2026-12-03T02:18:30Z | Codex | Recorded Greg's launch concern in the five Code Quality plan documents and tied the Core gate to its configured host. | The Mac mini ran Core's `remote` selection locally. The earlier owner full gate independently passed all three checks on the Module Skill compliance revision. Tier naming and compatibility work are open. | CQ-LOCAL-FULL, Core gate config, and owner gate `49f24c3d-6656-43f6-b09a-1dcf285e46aa`. |
| 2026-12-03T02:47:22Z | Codex | Audited the live owner link, selector, report and Core handoff on the Mac mini. | The public CLI exposes `full`, while the shared checker still excludes legacy gates at that tier. The owner checkout was clean at `0d09f0c`. Core's tracked config identifies the host in prose and its wrapper supports explicit node routing. | `core/check.mjs`, `core/config.schema.json`, `total-recall plugin info code-quality`, Core `scripts/code-quality-gate.mjs` |
| 2026-12-03T02:51:37Z | Codex | Ran the public full selection in the owner checkout. | SSSS validation, plugin compliance and all 85 tests passed, with zero skipped gates. This first run was on edited source based on `0d09f0c`. | `94a331b1-e885-4557-9cd5-c4550f526293` |
| 2026-12-03T02:54:16Z | Codex | Tested an old tier declaration using private temporary report state on the Mini. | The first attempt inferred the wrong repository from the state directory. The next selected the correct checkout and all gates, then its nested test fixtures inherited the parent state. The retry uses `repoRoot` and isolates child fixture state. | `c07e9468-5bc1-42ba-b87a-1e7ee9cff063`, `8543c100-6f9a-4001-adca-8c5f6d4c7ab4` |
| 2026-12-03T02:55Z | Codex | Rechecked the concurrent Core migration read-only. | Core commit `6de2ec7f` updated the tracked Vitest gate and README. Core config validation still fails on record drift. Bundled Code Quality is still 0.4.1 and the local push checklist still says `remote`. | Core release handoff in the development plan |
| 2026-12-03T02:57:16Z | Codex | Ran the installed CLI with the legacy tier from Core revision `a867f1e8` in a temporary copy of the owner gate config. Used the Mac mini's recorded Mesh identity and the existing owner checkout and dependencies. | Native `run --tier full` ran all three gates and 85 tests, exit 0, with zero skipped. The legacy standalone invocation ran the selected test and reported tier `full` with two skipped gates. A mismatched sanctioned node exited 2 and left the report byte-for-byte intact. The temporary state was removed. | Full run `de0042f1-4d14-4cd9-b069-08709e3c04dc`; targeted run `09758c15-e4ef-4106-bbc2-e226f99ddc62` |
| 2026-12-03T02:58:39Z | Codex | Reran the installed public full gate on clean owner commit `d756f34` and read the report, raw test output and durable receipt. | All three gates and 85 tests passed on the Mac mini, exit 0, zero skipped. Both report and receipt identify the clean source revision, actual host and `full` tier. | `e287d8b4-7081-48bc-9c5c-376328a4b11c` |

| 2026-12-03T03:22Z | Codex | Traced the Core full-suite timeout to the Code Quality manifest and added the host's terminal-only allowance. | The original public invocation stopped at 600 seconds. The standalone retry is in progress. The manifest change keeps the API and composed limits and does not change gate timeouts. | `plugin.json`, Core `plugin-runner.mjs`, Core checkpoint `0631770c`. |

| 2026-12-03T03:33Z | Codex | Validated the terminal allowance and ran the configured full owner checks on clean source. | All three gates passed on `Gregorys-Mac-mini.local`, zero skipped or findings. Core's standalone retry was interrupted by the enclosing Metaharness session timeout and produced no new full receipt. The longer public gate still needs a completed Core run after the bundle is updated. | `6eeed68`; run `4bb6d969-205d-46aa-86e8-750df364464e`. |
| 2026-12-03T04:24Z | Codex | Compared the Core capsule's historical Code Quality procedure with the supported owner CLI and lock implementation. | Found the 308-token duplicate and the canonical skill's background, singleton and report freshness coverage gap. Recorded the owner requirements before editing the skill. | Core R-RB10 live audit, `code-quality-v3-background-invariant`, Code Quality `8f5b597`. |
| 2026-12-03T04:25Z | Codex | Previewed and saved the applicable procedure through the installed Skill Manager owner. Verified the canonical export, source task delivery, stale write refusal and live plugin conformance on the Mac mini. | Preview and readback both reported `92f1467e89dcf2380022eaf4fce3b07ad0ff098a6bf99cfda10fc86e1b937f7b`. The direct Code Quality task capsule delivered that exact revision and the lock instruction. A stale request returned `STALE_REVISION`, exit 1. Plugin check exited 0. The superseded Core rule was archived with a skill pointer. | Skill Manager `update`, `update-apply`, `export`, `code-quality plugin-check --json` and Core `RRB10_CODE_QUALITY_SCOPE_RECORD.json`. |
| 2026-12-03T04:35Z | Codex | Recorded the operator's full-suite approval requirement in the five project files. | Routine work uses focused tests. Ask before starting any full suite, including a release rerun. Reuse exact passing results where available. | Operator direction in the December 2 continuation. |
| 2026-12-03T04:40Z | Codex | Saved the focused-test and full-suite approval policy through Skill Manager and checked a real Code Quality task capsule. Archived the superseded instruction after a native snapshot. | The capsule delivered revision `519d7ba0eb9b8bca337f2c8f01e4070a2f9fa1fe2723e07a4a5c7275e79d1381` and the approval sentence. Plugin check had zero findings. The Core-scoped legacy rule is archived with a skill pointer. No full suite was started. | `CODE_QUALITY_FULL_SUITE_APPROVAL_RECORD.json` in the Core project, and snapshot `2026-12-03T04-39-18-236Z-7e1bdf`. |
| 2026-12-04T20:45Z | Claude Code | Recorded Greg's direction that monitored full suites need no approval and that the plugin, not just the skill, must do the monitoring. Audited the runner: the approval rule was skill text only; the runner had a timeout but no stall or overload stop. | Plan: stall and overload stops in `runCheck`, Metaharness load registration, skill rewrite, focused tests, full gate. | Global invariant `full-suites-allowed-when-monitored`; this project's five files. |
| 2026-12-04T20:41Z | Claude Code | Built the run monitor in `core/check.mjs` (stall stop, sustained-overload stop, report `monitor` block, `stalled`/`overloaded` per gate, `stoppedGates` in the receipt, exit 2), added schema fields and startup validation, kept `registerManagedLoad()`, rewrote the skill paragraph and bumped to 0.4.4. | Focused tests 5/5 on the Mac mini. `plugin-check` passed. The live capsule delivered skill revision `918442c7…` with the new paragraph. Metaharness `capacity-status --count-only` went from 5 to 6 managed jobs when the full gate started. | `test/core.test.mjs`; `/private/tmp/claude-501/s/726146218900/scratchpad/cq-monitor.log` |
| 2026-12-04T20:42Z | Claude Code | Ran the full gate through the plugin in the background on the Mac mini without asking, monitored by the runner. | All three gates passed, zero skipped, zero findings, exit 0, in 40.7 seconds. The receipt records `stoppedGates: []` and the report records the monitor settings. Metaharness counted the run (5 to 6 managed jobs) and released it afterwards (back to 5). | Gate run `3dd72346-ae4b-42e8-b84a-962b0b351e19` |
| 2026-12-07T21:55Z | gatefix (task-6 subagent) | Proved and fixed the overload monitor stopping the gate it was measuring. `os.loadavg()[0]` is host-wide and unattributed, so a gate's own children counted against it: the sampler compared host load per core directly with `monitor.maxLoadPerCore`, and a full suite raises host load by design. Added `core/load.mjs`, which counts the gate's own process group in the states a load average counts and subtracts them, so the limit is judged on foreign load; added `monitor.maxHostLoadPerCore` so a gate whose own tree is taking the host down is still stopped. If `ps` is unreadable the tree counts as zero and the monitor stays as strict as before. | `npm test` 102/102 pass (was 92 before the new cases). The repo's own full gate ran 4/4 checks, exit 0, `stoppedGates: []`. A mutation run with the defect restored fails the own-tree case, so the test guards the bug rather than the implementation. The stall stop and the foreign-overload stop still pass. The two `total-recall` gates that failed in the same live run (`memory-package`, `dist-freshness`) are not source defects: both pass at the current revision, and both fail with exactly one finding when `frontend/dist` is absent, which is the checkout precondition they exist to protect. | `core/load.mjs`, `core/check.mjs`, `core/config.schema.json`, `test/load.test.mjs`, `test/core.test.mjs`; gate run `6decb428-77af-4ee1-9e8c-4f65bffb94ea` |
| 2026-12-13T06:17Z | Codex | Repaired seven CLI help failures and normalized npm snapshot inventory. | Help tests failed 7/7 before the repair and passed 7/7 after it. The initial full gate passed 3 of 4 checks and failed on npm snapshot inventory. After the parser repair the direct owner suite passed 111/111, exit 0. Targeted Core sync reported zero drift. | Gate run `3c2892f2-2174-4b14-b181-46fa6afcd338`; `npm test`; Total Recall R7 help audit. |
