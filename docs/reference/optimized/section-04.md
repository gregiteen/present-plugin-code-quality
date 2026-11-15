## Repo invariants

**Total Recall is open-source. It must never hardcode or special-case a
personal path or a third-party product repository.** No `/Users/<name>/`, no
personal checkout paths, and no naming of host applications in core code. Multi-repo support
is path-only: `register` / `track` / `--repo` / `TR_SYNC_REPOS` / cwd detection.
Optional remote vault sync is `TR_REMOTE_VAULT_*` only.

The `open-source-paths` gate enforces this. It ignores `*.spec.mjs`, `*.test.mjs`,
`fixtures/`, `templates/`, `scaffold/`, `docs/`, and `scratch/`, where sample
paths are legitimate test data.

**Before publishing:** never publish blind. Boot the server natively first and
confirm `/health` answers with the new version, then run `check:dist`. On a
host that already runs a brain, use an isolated home — otherwise the new
server finds the running brain's PID lock, logs "already running" to its log
file (not the console) and exits silently after the start banner:

```bash
H=$(mktemp -d); HOME=$H TR_SECRETS_NO_KEYCHAIN=1 node bin/total-recall.mjs start --port 3977 &
curl -s 127.0.0.1:3977/health    # "healthy" and the package.json version
```

Exit code 0 from a piped command is not proof; check the process directly.

**PID locks must verify identity, not just liveness.** `shouldHonorPidLock()` in
`src/core/pid-lock.mjs` requires the PID to be alive *and* its command line to
contain the entry path tail. `check.mjs` in this skill follows the same rule —
that pattern exists because stale PIDs once pointed at `metrickitd` and a
crashpad handler and blocked every start.

