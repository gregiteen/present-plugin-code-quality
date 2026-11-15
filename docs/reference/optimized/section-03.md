## This repo's gates

| id | tier | what it is |
|:---|:---|:---|
| `dist-freshness` | fast | `npm run check:dist` — `prepublishOnly` depends on it |
| `open-source-paths` | fast | grep: hardcoded personal home/checkout paths, named product repos, and a personal login / machine name / mesh address (TR-OSS-002) |
| `shipped-package-paths` | fast | the same for files in the npm `files` whitelist (TR-SHIP-004) |
| `scaffold-brain-state` | fast | `node scripts/check-scaffold-state.mjs` |
| `ssss-registry` | fast | `npm run check:ssss-registry` |
| `test` | **remote** | `npm test` (vitest) — only `--tier remote` runs it |

`--tier full` does **not** run the tests: it prints `skipping 1 higher-tier
check(s): test(remote)`. On the test host run `check.mjs --tier remote`, or
`npx vitest run > /tmp/t.log 2>&1; echo "exit=$?"` (never through a pipe).

