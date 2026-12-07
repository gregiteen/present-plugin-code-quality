---
name: push
description: Use this skill before pushing tr-plugin-code-quality to GitHub. Pushing main is a release, because `total-recall plugin install <git url>` clones the default branch. Runs the tests, the white-label scan and the manifest check, keeps versions in step, tags, and pushes.
repo_scoped: true
---

# Push — tr-plugin-code-quality

This repository has no deploy step. `main` is what users get: `total-recall plugin install https://github.com/gregiteen/tr-plugin-code-quality` clones its head, and `total-recall skill deploy code-quality` copies `skills/code-quality/core/` into their repositories. Treat every push to `main` as a release.

## 1. Pre-flight (all must pass)

```bash
total-recall git status --short                   # only the changes you mean to ship
total-recall code-quality run --tier full --json  # every configured gate, in the background on the sanctioned node
total-recall code-quality report --json           # read the verdict: exit 0, nothing skipped, current revision
```

The full gate needs no operator approval: the plugin monitors the run (Metaharness load, stall and overload stops). Join it and read its report and exit status.

The gates include `white-label`, a `grep-forbid` gate that keeps the open-source plugin generic: no personal home paths, machine names, mesh addresses or product repository names outside `.agent/`. A finding is a blocker. Fix the text with a generic example; never narrow the gate. List the gates with `total-recall code-quality gate list`.

Manifest check, against the Total Recall install you have:

```bash
tmp=$(mktemp -d) && mkdir -p "$tmp/.agent/skills/total-recall" \
  && (cd "$tmp" && total-recall plugin install "$OLDPWD" && total-recall plugin info code-quality) ; rm -rf "$tmp"
```

The install must succeed: it validates `plugin.json` and copies only the files a user receives (dotfiles, `.git/` and `node_modules/` are excluded).

## 2. Version

Bump `version` in `plugin.json`, `package.json`, `package-lock.json` and the `code-quality` skill to the same value whenever shipped behavior changes (semver: a config schema change that rejects configs valid before is a major bump). Pure docs or test changes need no bump. `total-recall code-quality plugin-check` verifies the manifest and skill agree.

## 3. Commit, tag, push

```bash
total-recall git commit -m "<what changed and why>"
total-recall git tag v<version>                   # only when the version changed
total-recall git push origin main --follow-tags
```

`total-recall git push` checks outgoing commits for secrets and rules before git's own push.

## 4. Adopters

Repositories that deployed the core keep their copy until someone redeploys. After a core change, redeploy in each adopting repository with `total-recall skill deploy code-quality --repo <repo>` and run that repository's own gate; its push procedure then applies.
