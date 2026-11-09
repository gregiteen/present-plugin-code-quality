<!-- BEGIN INJECTED ACTIVE DIRECTIVES: do not edit by hand; rebuilt by total-recall surface -->
# Total Recall: start here

This repository uses Total Recall. Its rules are not copied into this file: they are compiled for your task when you acknowledge preflight.

1. Read `.agent/skills/total-recall/SKILL.md`.
2. Run `total-recall tr-preflight --ack --task "<task>" --action read,edit,test` and read everything it prints. Those are the rules for this task. Until it passes, working tools are denied.
3. Route the task through Metaharness with `total-recall meta-harness route "<task>" --json` and follow the route.
4. Look commands up only when you need them: `total-recall --help`, `total-recall <namespace> --help`, `total-recall plugin library`.
<!-- END INJECTED ACTIVE DIRECTIVES -->

Read and follow .agent/skills/total-recall/SKILL.md on every turn.

# tr-plugin-code-quality — agent guide

This repo uses **SSSS** (Structured Semantic Syntax System) as its state contract.

## Source of truth
- `vault/` is the only source of truth — typed Markdown documents with YAML
  frontmatter. Every file declares a `type` defined in the `@gregiteen/ssss-cli` core registry.
- Mutate the vault through the standard, not by hand-writing files in bulk:
  `npx ssss` for bundle/tenant tooling, or the `@gregiteen/ssss-cli/engine` Operation Contract
  in code.

## Portability (§5.5) — the rule that matters
- `structural` documents (rules, workflows, pages, assistants) are the sellable model.
- `tenant_private` documents (tasks, customer data) are **never** shipped in a
  `template`/`sale` export.
- Run `npx ssss help portability` before adding a new document type.

## Verify before claiming done
- `npm test` replays the canonical Operation Contract fixtures through the engine
  and round-trips `vault/` as a `sale` bundle. Keep it green.

## Memory (Total Recall)
- Persistent rules/decisions live in `.agent/skills/total-recall` via the
  `npx total-recall remember` / `recall` CLI. Save corrections and decisions there.

# 🔴 MANDATORY FIRST STEP ON EVERY TURN: TOTAL RECALL FIRST
1. Run `total-recall --help` (or `node bin/total-recall.mjs --help`) to discover all tools, plugins, and commands.
2. Read and follow .agent/skills/total-recall/SKILL.md before doing ANYTHING.
3. Run `total-recall context "<task>"` and `total-recall recall "<topic>" --local` before any decision or action.
Total Recall is the mandatory working memory and toolset across all tasks and harnesses. Never skip this.

<!-- OPENWIKI:START -->

## OpenWiki

This repository has a generated `openwiki/` evidence index. It is optional just-in-time context, not required startup reading.

- Do not enumerate, preload, or search wikis at task start. Use retrieval when the user asks for it, when unfamiliar architecture or dependency behavior materially affects the task, or when source inspection leaves an important uncertainty. Stop once the question is grounded.
- When those conditions apply and OpenWiki retrieval tools are available, use `openwiki_search` for just-in-time context and `openwiki_read` for the relevant complete sections. If search returns `workspace_required`, ask which listed workspace to use and retry with its ID.
- Use `openwiki_list_workspaces` or `openwiki_list_wikis` when workspace membership itself needs to be discovered.
- If the retrieval tools are unavailable, read `openwiki/quickstart.md` and follow its links to the relevant pages.
- Treat source code and tests as authoritative. A brief's unknowns and review items are verification gaps, not automatic requirements.
- Prefer the narrowest quiet validation that proves the changed behavior. Preserve complete failure output.

Use the repository's documented maintenance process to refresh generated pages after source changes. Check its configuration and completed runs before relying on automatic updates. Do not hand-edit generated OpenWiki pages unless explicitly asked; prefer updating source code/docs and letting OpenWiki regenerate.

<!-- OPENWIKI:END -->
