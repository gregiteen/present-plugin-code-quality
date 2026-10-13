## Pitfalls

- **`daemon-loop.mjs` is a separate process from the REST server.** Restarting
  the brain (`launchctl kickstart -k gui/<uid>/com.totalrecall.brain`) does
  **not** reload daemon-loop code. Use `npx total-recall daemon stop && npx
  total-recall daemon start`; since 3.32.0 `stop` waits for the process to exit
  and there is a single lockfile, `<brain>/daemon.pid`. Before 3.32.0 `stop`
  read `logs/daemon.pid` and could leave the real daemon running as an orphan.
- **`recall` and `compile` hold a vault filesystem watcher open ~60s** after
  results print. Piped output can look empty. Redirect to a file and read it.
- **`test` is tier `remote`** — the full suite runs only on the Mac Mini, never on a laptop or the droplet (a single spec may run on any mesh node).
- Reach the Mac Mini through `npx total-recall mesh ssh` using its recorded node access; do not use a hand-written SSH target.
- One check at a time, machine-wide (`check.mjs` holds a global lock).

