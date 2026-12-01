# Audit command log

The final report counts recorded assertion results, not process exit codes. Custom runners can exit zero while their JSON contains failed assertions. Interruptions and corrected harness attempts are excluded from final test totals.

Commands ran in C:/projects/naicgo unless the working-directory column says otherwise. The client date is 28 November 2026 (Asia/Manila); JSON timestamps are UTC. No fix, migration, seed, audit fix, or application rewrite was executed.

## Recorded executable runs

Read-only discovery commands also included `Get-Location`, `Get-ChildItem -Force`, `rg --files` excluding dependencies/Git, `rg -n` source searches, `Get-Content` of package manifests, environment examples, architecture/setup/test documents, routers, validators, controllers, services, React components and test setup/teardown files; `node --version`, `npm --version`, `git status --short`, `git diff --stat` and `git ls-files server/.env client/.env`. These established the architecture and verified source/secret-file preservation. An optional `.github` search reported that the directory did not exist; the initial optional port-inventory command produced no usable listening-port result. Neither was treated as an application failure.

Additional direct commands and results:

- `npm.cmd audit --json --prefix server` and the corresponding client command initially failed under restricted registry access. Retried registry requests succeeded and reported the advisories saved in `server-npm-audit.json` and `client-npm-audit.json`; their nonzero exit status indicates vulnerabilities, not a failed scan. JSON was saved with `Set-Content -Encoding utf8`.
- `npm install --prefix audit-artifacts/tooling --no-save --package-lock=false axe-core` initially failed with network EACCES, then succeeded with network access. Only isolated audit tooling was installed; application manifests/lockfiles were unchanged.
- `New-Item -ItemType Directory -Force audit-artifacts/screenshots` prepared screenshot storage. `Copy-Item` retained initial/partial harness result JSON before corrected runs.
- Small `node -e` inspection commands read installed package versions, summarized result JSON, compared fresh/installed columns after sorting by field name, checked metadata flags without printing secrets, and generated this command table. The first schema comparison flagged only column-order differences; normalized semantic comparison found none. The final normalized schema result supersedes that initial false positive.
- A local named-pipe read transferred randomly generated synthetic fixture credentials to a temporary audit-only session file for the browser harness. Cleanup removed that file and the two recorded audit runtime databases. No installed user credential was used.
- `Get-Content`/`Set-Content` edited only isolated harness scripts to correct cwd, file-write retries, required-label selectors, map-component targeting, collapsed fare details and the driver dashboard selector. These were instrumentation corrections; app code was unchanged. Interrupted/incorrect-selector attempts remain in logs and are excluded from final counts.
- `node audit-artifacts/build-report.cjs` generates the requested root report, structured findings, final unique test ledger and reconciled summary. Final verification independently recounts statuses, verifies unique IDs, all 22 required report sections, every finding source line, and existing local Markdown link targets.
- Ctrl+C stopped only the two audit runtime sessions. `cleanup-audit.cjs` validates the exact recorded `naicgo_audit_<hex>` names before dropping them, explicitly excludes the installed database, and removes temporary generated fixture credentials. The installed database itself was never restarted, dropped or seeded.

All executable-run entries below have corresponding logs where the process completed. Some interrupted parent runners do not have a close record; the retained initial JSON and corrected-run logs explain those attempts. Custom test scripts and recorded source are part of the audit artifacts, allowing exact inspection of requests and assertions.

| Label | Working directory | Command | Exit | UTC start |
|---|---|---|---|---|
| environment | C:\projects\naicgo | node audit-artifacts/environment.cjs | 0 | 2026-11-28T00:43:32.317Z |
| client-tests | C:\projects\naicgo\client | node --test tests/frontend.test.mjs | 0 | 2026-11-28T00:43:46.410Z |
| client-lint | C:\projects\naicgo\client | node scripts/lint.mjs | 0 | 2026-11-28T00:43:49.986Z |
| client-build | C:\projects\naicgo\client | node node_modules/vite/bin/vite.js build --outDir ../audit-artifacts/client-dist | 0 | 2026-11-28T00:43:46.359Z |
| database-before | C:\projects\naicgo | node audit-artifacts/database-audit.cjs | 1 | 2026-11-28T00:45:20.739Z |
| server-tests | C:\projects\naicgo\server | node --test --test-concurrency=1 | 0 | 2026-11-28T00:43:46.482Z |
| database-before-retry | C:\projects\naicgo | node audit-artifacts/database-audit.cjs | 0 | 2026-11-28T00:45:54.240Z |
| browser-audit-retry | C:\projects\naicgo | node audit-artifacts/browser-audit.cjs | 1 | 2026-11-28T01:38:29.889Z |
| browser-audit-retry | C:\projects\naicgo | node audit-artifacts/browser-audit.cjs | 1 | 2026-11-28T01:39:10.403Z |
| api-security-audit | C:\projects\naicgo | node audit-artifacts/api-security-audit.cjs | 0 | 2026-11-28T01:41:01.473Z |
| api-security-audit-final | C:\projects\naicgo | node audit-artifacts/api-security-audit.cjs | 0 | 2026-11-28T01:42:11.397Z |
| routing-live-audit | C:\projects\naicgo | node audit-artifacts/routing-live-audit.cjs | 0 | 2026-11-28T01:43:50.048Z |
| transport-data-audit | C:\projects\naicgo | node audit-artifacts/transport-data-audit.cjs | 0 | 2026-11-28T01:43:58.174Z |
| routing-live-audit-final | C:\projects\naicgo | node audit-artifacts/routing-live-audit.cjs | 0 | 2026-11-28T01:44:41.960Z |
| database-failure | C:\projects\naicgo | node audit-artifacts/database-failure-audit.cjs | 0 | 2026-11-28T01:47:21.510Z |
| browser-audit-retry | C:\projects\naicgo | node audit-artifacts/browser-audit.cjs | 0 | 2026-11-28T01:42:22.216Z |
| source-structure | C:\projects\naicgo | node audit-artifacts/structure-audit.cjs | 0 | 2026-11-28T01:47:16.765Z |
| backup-schema-audit | C:\projects\naicgo | node audit-artifacts/backup-schema-audit.cjs | 0 | 2026-11-28T01:49:45.465Z |
| browser-followup | C:\projects\naicgo | node audit-artifacts/browser-followup.cjs | 0 | 2026-11-28T01:49:42.067Z |
| browser-followup-verified | C:\projects\naicgo | node audit-artifacts/browser-followup.cjs | 0 | 2026-11-28T01:52:39.030Z |
| geocoder-live-audit | C:\projects\naicgo | node audit-artifacts/geocoder-live-audit.cjs | 0 | 2026-11-28T01:53:58.490Z |
| api-extra-audit | C:\projects\naicgo | node audit-artifacts/api-extra-audit.cjs | 0 | 2026-11-28T01:54:00.893Z |
| geocoder-live-final | C:\projects\naicgo | node audit-artifacts/geocoder-live-audit.cjs | 0 | 2026-11-28T01:59:11.794Z |
| browser-state-audit | C:\projects\naicgo | node audit-artifacts/browser-state-audit.cjs | 0 | 2026-11-28T01:59:20.854Z |
| browser-state-verified | C:\projects\naicgo | node audit-artifacts/browser-state-audit.cjs | 0 | 2026-11-28T02:16:22.442Z |
| database-after | C:\projects\naicgo | node audit-artifacts/database-audit.cjs database-after.json | 0 | 2026-11-28T02:16:33.080Z |
| final-integrity | C:\projects\naicgo | node audit-artifacts/final-integrity.cjs | 0 | 2026-11-28T02:17:07.320Z |
| cleanup-audit | C:\projects\naicgo | node audit-artifacts/cleanup-audit.cjs | 0 | 2026-11-28T02:17:39.367Z |
