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

## Verification Log

- Plugin: `npm test` 67/67. The regression tests fail on the old code for the contract, the plugin check and the toolchain shadowing.
- SSSS plugin: `npm test` 36/36, two new tests proven to fail on the old resolver with the same message the machine showed.
- Core: full suite `npx vitest run` 451 files, 4039 tests, exit 0, on the working tree with other sessions' uncommitted work.
- End to end in an isolated home: `brain ensure` gave an npm repository `ssss-validate, test` and a docs-only repository `conflict-markers`.
- Rollout: 52 repositories recorded (42 created, 2 imported, 7 already there, core's drift recorded from its committed file). `coverage` reports no active repository without gates. 77 of 77 registered repositories are ready for Total Recall and SSSS; six that had no brain got one.
- Gates run: 46 repositories at full tier (fast for `ssss` and `portfolio-site`). 42 fully green after the fixes; `tr-plugin-auth`, `tr-plugin-cloudroom`, `tr-plugin-collab` and `tr-plugin-creative-search` are red for reasons of their own (below).
- Not run: `total-recall`, `festech.live`, `festech-modular`, `gro-crm`, `ultrachat-ai-powered`, `deepseek-harness`, `openwiki` gate runs.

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
