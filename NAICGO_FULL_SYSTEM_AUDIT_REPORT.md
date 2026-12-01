# NaicGo Full System Audit Report

Audit date: **28 November 2026 (Asia/Manila)**. Repository: `C:\projects\naicgo`. This is an audit-only deliverable. No application fixes or business-logic edits were implemented.

## 1. Executive summary

**NaicGo is suitable for continued development testing, but it is not ready for production deployment.** The core local application runs, the existing test suites and production build pass, and the installed route catalog is searchable. Additional adversarial and failure-state checks exposed important authentication, assignment, validation and accessibility gaps.

There are **24 actionable findings**: 7 HIGH, 12 MEDIUM, 3 LOW, and 2 ENHANCEMENT. **No CRITICAL finding was confirmed.** HIGH dependency findings establish vulnerable versions, not demonstrated exploitation; the missing SMTP finding is a confirmed environment gap whose live delivery test is BLOCKED. No current database corruption, orphan references, SQL injection bypass, stored React XSS execution, or unauthorized role escalation was observed in the exercised cases. This is not a blanket claim of absence.

The most urgent defects are sessions surviving logout/recovery, concurrent password-reset token reuse, future/expired assignments granting current permissions, and a malformed stored path taking down all route-search results. Dependency remediation and actual email delivery also block release.

**Preservation:** all 568 pre-existing inventoried files retained their original content hashes; all 37 installed database tables retained identical row-content hashes between the pre-targeted-test and final snapshots. Earlier built-in integration suites were inspected for temporary-database/mock isolation before execution. Only the report and audit artifacts were created. Temporary audit databases and generated fixture credentials were removed.

## 2. Existing technology stack

| Layer | Detected technology |
|---|---|
| Runtime | Windows; Node.js v24.18.1; npm 11.16.0; PowerShell |
| Frontend | React 18.3.1, React Router DOM 6.30.6, Axios 1.21.0, Vite 5.4.21, Tailwind CSS 3.4.19, Lucide icons |
| Maps | Leaflet 1.9.4 and OpenStreetMap tiles; free OSRM and Valhalla road services; configured submitted-address geocoder; optional server-only OpenRouteService support |
| Backend | Express 4.22.3, mysql2 3.24.5, bcrypt 6.0.0, jsonwebtoken 9.0.3, express-validator, Helmet, CORS, cookie-parser, express-rate-limit, Multer, Nodemailer 7.0.13 |
| Database | MariaDB 10.4.32 (XAMPP); 37 InnoDB tables; utf8mb4_unicode_ci; 85 foreign-key relationships |
| Testing | node:test, Supertest, custom frontend esbuild/import checks, Playwright using installed Microsoft Edge/Chromium, axe-core, mysqldump/mysql, npm audit |

Environment values were inspected as presence/length/boolean metadata, not copied into the report. Development currently uses a root database account without a password and a placeholder JWT setting. These are local setup defaults, not evidence of public exposure. Production configuration rejects the current placeholder pattern; a real deployment must use least-privilege credentials, a random secret and HTTPS. Actual secret values are intentionally omitted.

## 3. Project architecture overview

- `client/src/main.jsx` boots the React app; `client/src/app/App.jsx` defines public, commuter, driver and admin routes. Feature modules sit under `features`; reusable services, hooks, components and layouts sit under `shared`.
- `server/src/server.js` starts Express; `app.js` configures JSON parsing, cookies, Helmet, CORS, origin checks, rate limits and error handling. Role routers mount feature controllers/services under `server/src/modules`.
- Sessions use signed JWTs in HttpOnly SameSite=Lax cookies. Authorization reloads current role/status from the database. Approved-driver gates and ownership checks protect operational/private features. Session revocation is the major gap.
- MySQL access uses parameterized mysql2 queries and transaction helpers. Public visibility is derived from terminal publication, valid Naic coordinates, active transport types and route stop topology.
- Routes have ordered stops, terminal associations, saved geometry, direction flags and optional fare scopes. The planner matches a registered graph, allows bounded walking access/transfers and explores at most three registered rides. A road-routing provider does not create a registered transport service.
- Evidence uploads are kept private and authenticated. Research/import/approval workflows coexist with simplified staff CRUD. Compatibility wrappers and older full components remain.

The route contract fixture contains **122 method/path entries**; `/api/health` is configured separately. Structural tests verify handler/order contracts, while targeted gate tests exercise access controls. This does not mean every handler’s successful branch was individually tested through the browser.

## 4. Testing environment and tools

The installed database was used for read-only inventory, integrity scans, route searches and small timing samples. Write tests used temporary schemas or existing mocked fixtures. The audit browser runtime used a sanitized transportation snapshot in a separate `naicgo_audit_<random>` schema with synthetic accounts, assignments, vehicle and complaint data; copied locations were existing saved coordinates, not invented real services. Private account/complaint data was not copied into the browser fixtures. The unchanged Express application used its normal database pool pointed at this schema. React/Vite ran locally on port 5177 and the isolated API on 5077. Test mode disables ordinary throttling; the existing rate-limit regression explicitly enables its limiter.

Browser layout coverage: **52 page/role combinations × 7 widths = 364 checks**, using **360, 390, 768, 1024, 1280, 1440 and 1920 pixels**, with 900px page height. Six create dialogs were additionally inspected at 360×800. Public routes include home, finder, directory/details, all three transport categories, fares, advisories, information/legal/contact pages, auth pages and 404. Every routed admin/driver/commuter page family was included with representative valid detail IDs; pending-driver behavior was tested separately. These are layout/navigation smoke checks, not claims that every button and mutation on those pages passed.

Accessibility: 52 axe scans at 390px using WCAG 2 A/AA and WCAG 2.1 AA tags. This is automated coverage only; incomplete axe rules require human review. Screenshots were captured at 390/1440 and for six mobile dialogs. Home/mobile and admin route screenshots were visually inspected; selected map interactions and saved route geometry were exercised.

Production assets were built into `audit-artifacts/client-dist`, preserving the application source. Browser tests exercised development serving; production-host end-to-end testing remains untested.

### Commands, evidence and corrected test-harness attempts

Recorded runner commands, timestamps and exit codes are in [audit-artifacts/commands.jsonl](audit-artifacts/commands.jsonl); human-readable command notes are in [audit-artifacts/COMMAND_LOG.md](audit-artifacts/COMMAND_LOG.md). Raw JSON evidence and the complete normalized test ledger are in [audit-artifacts/test-results.json](audit-artifacts/test-results.json). A runner exit code of zero is not interpreted as all assertions passing: custom audit runners store FAILED cases in JSON, which controls the totals below.

Initial tooling attempts hit sandbox network restrictions, a harness working-directory/Tailwind lookup issue, a cross-boundary named-pipe restriction, a temporary Windows evidence-file lock, required-label selector mismatches and a collapsed fare calculator. The harness was corrected without changing app code. Live requests were rerun with network access. Final verified results supersede interrupted/incorrect-selector attempts, which remain in logs and are excluded from final totals. Directory popup behavior passed after targeting the correct map component; no popup bug is claimed. Initial schema comparison differed only by column order: normalized column type/null/default/key comparison passed.

## 5. Total tests executed

**1164 unique assertion cases executed** out of **1182 listed cases**. This includes syntax checks, existing named test groups, repeated access-gate assertions, responsive page cases and data-integrity assertions. It is not a count of independent user features or endpoint happy paths. Reruns and benchmark iterations are not counted again.

## 6. Total passed tests

**1125 PASSED.** Existing server tests: **177/177**; frontend unit tests: **16/16**. The custom frontend lint, 155 backend syntax checks and production build passed. Successful regression names and evidence references appear in the full table.

## 7. Total failed tests

**39 FAILED**; **0 PARTIALLY WORKING** in the normalized assertion ledger. Failures include 20 accessibility page scans and related repeated checks for the same root defect; these are consolidated into the finding catalog rather than treated as separate bugs.

## 8. Blocked, untested and unimplemented cases

**5 BLOCKED; 12 NOT TESTED; 1 NOT IMPLEMENTED.** GPS tracking/guaranteed arrival times are explicitly outside current scope, so that NOT IMPLEMENTED entry is not a defect. Blocked/untested cases are excluded from the executed denominator and are individually explained in the table. No successful real email-delivery, field-survey, production TLS, full migration-history, load/soak or physical-device result is fabricated.

| Status | Count |
|---|---|
| PASSED | 1125 |
| FAILED | 39 |
| BLOCKED | 5 |
| NOT TESTED | 12 |
| NOT IMPLEMENTED | 1 |

## 9. Complete actionable finding catalog

Severity follows the requested CRITICAL/HIGH/MEDIUM/LOW/ENHANCEMENT classification. Each finding states whether it is a reproduced defect, configuration/data gap or improvement. Estimates are engineering effort ranges, not commitments; they exclude external municipal/operator decisions.

| Bug ID | Issue | Severity | Classification | Module |
|---|---|---|---|---|
| NG-001 | Sessions survive logout, password change and password reset | HIGH | Confirmed security defect | Authentication |
| NG-002 | A password-reset token succeeds twice under concurrency | HIGH | Confirmed security defect | Password recovery |
| NG-003 | Long passwords authenticate with a different suffix after byte 72 | MEDIUM | Confirmed security defect | Password validation |
| NG-004 | Registration accepts passwords that login refuses | MEDIUM | Confirmed functional defect | Registration/login |
| NG-005 | Future and expired assignments grant current driver permissions | HIGH | Confirmed authorization defect | Driver assignments and availability |
| NG-006 | An old email-verification link verifies a replacement address | MEDIUM | Confirmed account-integrity defect | Driver email management |
| NG-007 | Suspended-driver reports remain public terminal availability | MEDIUM | Confirmed data-synchronization defect | Public availability |
| NG-008 | One malformed stored path breaks the complete route-search response | HIGH | Confirmed robustness defect under injected corruption | Routing/database |
| NG-009 | Extreme pagination creates an SQL parse error and HTTP 500 | MEDIUM | Confirmed input-validation defect | Shared pagination/public API |
| NG-010 | Analytics accepts impossible dates and can return misleading empty reports | MEDIUM | Confirmed validation defect | Admin analytics |
| NG-011 | Successful login responses lack explicit no-store protection | MEDIUM | Confirmed security-hardening gap | Authentication HTTP responses |
| NG-012 | The backend installs a Nodemailer version with high-severity advisories | HIGH | Confirmed vulnerable dependency; exploitability not demonstrated | Backend dependencies |
| NG-013 | Frontend tooling and router dependencies have unresolved advisories | HIGH | Confirmed vulnerable dependencies; deployment exposure varies | Frontend dependencies |
| NG-014 | Repeated text contrast failures affect public pages | MEDIUM | Confirmed accessibility defect | Public UI |
| NG-015 | The terminal directions marker lacks an accessible button name | MEDIUM | Confirmed accessibility defect | Terminal directions map |
| NG-016 | The contact page still exposes an instruction to replace placeholder content | MEDIUM | Confirmed incomplete content | Public contact/support |
| NG-017 | Email verification and account recovery have no configured delivery service | HIGH | Confirmed local configuration gap; live delivery BLOCKED | Authentication/email operations |
| NG-018 | Fare calculator hides service errors as unavailable fare data | MEDIUM | Confirmed error-state defect | Fare UI |
| NG-019 | Six public terminals have no linked public route service | MEDIUM | Confirmed dataset coverage gap; not proof of missing real-world service | Terminals/routes |
| NG-020 | Add transportation type has no successful supported option in the installed catalog | LOW | Confirmed workflow dead end | Municipal transportation-type management |
| NG-021 | Unused legacy Google Maps implementations and setup wording contradict current mapping | LOW | Confirmed documentation/code-maintenance inconsistency | Documentation/legacy frontend |
| NG-022 | Autocomplete repeatedly loads the complete route/geometry snapshot | ENHANCEMENT | Measured optimization opportunity | API/database performance |
| NG-023 | Quality gates do not cover semantic linting, types or a committed browser CI pipeline | ENHANCEMENT | Confirmed tooling gap | Code quality/testing |
| NG-024 | A saved route’s display name disagrees with its endpoint fields | LOW | Confirmed data inconsistency; intended label requires staff confirmation | Route content |

### NG-001 — Sessions survive logout, password change and password reset

- **Severity:** HIGH. **Classification:** Confirmed security defect. **Module:** Authentication.
- **Affected files/lines:** [server/src/modules/auth/auth.controller.js:140](server/src/modules/auth/auth.controller.js#L140), [server/src/modules/auth/auth.controller.js:170](server/src/modules/auth/auth.controller.js#L170), [server/src/modules/auth/auth.controller.js:210](server/src/modules/auth/auth.controller.js#L210), [server/src/shared/utils/tokens.js:6](server/src/shared/utils/tokens.js#L6).
- **Steps to reproduce:** In the disposable database, register and capture the session cookie. Log out; replay it at GET /api/auth/me. Repeat after PATCH /api/auth/password and POST /api/auth/reset-password.
- **Expected:** Logout invalidates that session; password recovery invalidates previously issued sessions. Password changes provide a defined session-revocation policy.
- **Actual:** Every captured cookie continued to authenticate with HTTP 200. Clearing the browser cookie works, but the server still accepts copies.
- **Supporting evidence:** api-security-results.json: SEC-01, SEC-02, SEC-03. Browser logout itself passed FLOW-REGISTER.
- **Root cause / uncertainty:** JWT validation checks signature/expiry and current account status, without a session identifier, revocation record, credential version or password-change cutoff.
- **Recommended solution:** Add revocable sessions or a credential/session version. Revoke the current session on logout and all old sessions after recovery; define password-change behavior and expire/replace the browser cookie.
- **Estimated difficulty/effort:** Medium–High; approximately 2–3 engineering days plus regression testing.
- **Dependencies / side effects:** Requires a schema migration and coordinated token issuance/validation changes; existing sessions should be deliberately invalidated.

### NG-002 — A password-reset token succeeds twice under concurrency

- **Severity:** HIGH. **Classification:** Confirmed security defect. **Module:** Password recovery.
- **Affected files/lines:** [server/src/modules/auth/auth.controller.js:170](server/src/modules/auth/auth.controller.js#L170).
- **Steps to reproduce:** Insert a synthetic valid reset token in the isolated database. Send two simultaneous reset requests with that token and different valid passwords.
- **Expected:** Exactly one request succeeds; the other reports an expired/used token.
- **Actual:** Both returned HTTP 200. The final password depends on the last update.
- **Supporting evidence:** api-security-results.json: SEC-04; statuses 200,200.
- **Root cause / uncertainty:** The token is selected before the transaction and expensive password hash; the transactional UPDATE does not atomically claim a still-unused token.
- **Recommended solution:** Atomically consume the token inside the same transaction as the password change, using a row lock or a conditional UPDATE with affected-row verification. Include session revocation.
- **Estimated difficulty/effort:** Medium; 1 day.
- **Dependencies / side effects:** Coordinate with NG-001; test concurrent reset requests and rollback after a failed password update.

### NG-003 — Long passwords authenticate with a different suffix after byte 72

- **Severity:** MEDIUM. **Classification:** Confirmed security defect. **Module:** Password validation.
- **Affected files/lines:** [server/src/shared/validation/rules.js:20](server/src/shared/validation/rules.js#L20), [server/src/modules/auth/auth.controller.js:124](server/src/modules/auth/auth.controller.js#L124).
- **Steps to reproduce:** Register a synthetic password with a 72-byte prefix plus a suffix. Log in with the same prefix and a different suffix.
- **Expected:** A different accepted password must fail authentication, or over-limit input must be rejected consistently before hashing.
- **Actual:** The different password returned HTTP 200.
- **Supporting evidence:** api-security-results.json: SEC-05. bcrypt 6.0.0 is installed.
- **Root cause / uncertainty:** The application accepts passwords beyond bcrypt’s 72-byte input boundary without a matching validation policy.
- **Recommended solution:** Define a byte-aware, consistent password policy for every creation/change/reset/login path, or migrate to an appropriate password hash with a documented migration strategy. Avoid silently changing hashes for existing users.
- **Estimated difficulty/effort:** Medium; 1–2 days.
- **Dependencies / side effects:** Unicode passwords require byte-length tests; review existing long-password accounts and recovery behavior.

### NG-004 — Registration accepts passwords that login refuses

- **Severity:** MEDIUM. **Classification:** Confirmed functional defect. **Module:** Registration/login.
- **Affected files/lines:** [server/src/shared/validation/rules.js:20](server/src/shared/validation/rules.js#L20), [server/src/modules/auth/auth.validators.js:15](server/src/modules/auth/auth.validators.js#L15).
- **Steps to reproduce:** Register a valid 201-character password, then log in using exactly the registered password.
- **Expected:** Creation and login share a supported input-length range.
- **Actual:** Registration returned 201; login returned 422.
- **Supporting evidence:** api-security-results.json: SEC-06.
- **Root cause / uncertainty:** Shared password creation rules lack an upper bound, while login has a 200-character upper bound.
- **Recommended solution:** Use one password-input contract in backend and frontend and apply the hashing boundary decision from NG-003.
- **Estimated difficulty/effort:** Low–Medium; half a day.
- **Dependencies / side effects:** Must include driver/admin-created accounts and reset/change-password validators.

### NG-005 — Future and expired assignments grant current driver permissions

- **Severity:** HIGH. **Classification:** Confirmed authorization defect. **Module:** Driver assignments and availability.
- **Affected files/lines:** [server/src/modules/assignments/assignment-access.js:5](server/src/modules/assignments/assignment-access.js#L5), [server/src/modules/vehicles/availability.service.js:61](server/src/modules/vehicles/availability.service.js#L61), [server/src/modules/assignments/assignment.service.js:22](server/src/modules/assignments/assignment.service.js#L22).
- **Steps to reproduce:** Give a synthetic approved driver an is_active=1 assignment starting ten days in the future. Report availability. Repeat with an assignment that ended ten days ago.
- **Expected:** Operational access follows the assignment’s effective date interval and active state.
- **Actual:** Both assignments authorized HTTP 201 availability writes.
- **Supporting evidence:** api-security-results.json: DATA-01; api-extra-results.json: EXPIRED-ASSIGNMENT.
- **Root cause / uncertainty:** Access and availability queries use is_active without start_date/end_date eligibility. Assignment creation always stores is_active=1.
- **Recommended solution:** Centralize current-assignment eligibility with municipal-date boundaries and reuse it for reads, edits, reporting, dashboards and public availability. Define historical assignment behavior.
- **Estimated difficulty/effort:** Medium; 1–2 days.
- **Dependencies / side effects:** Audit existing future/expired assignments without deleting them. Verify inclusive end-date rules and timezone boundaries.

### NG-006 — An old email-verification link verifies a replacement address

- **Severity:** MEDIUM. **Classification:** Confirmed account-integrity defect. **Module:** Driver email management.
- **Affected files/lines:** [server/src/modules/drivers/admin-drivers.controller.js:32](server/src/modules/drivers/admin-drivers.controller.js#L32), [server/src/modules/auth/auth.controller.js:187](server/src/modules/auth/auth.controller.js#L187).
- **Steps to reproduce:** Create an email-verification token for a synthetic driver’s old address. Change that driver’s email through the admin endpoint, then redeem the old token.
- **Expected:** The old token cannot establish ownership of the replacement address.
- **Actual:** HTTP 200 set email_verified_at for the changed email.
- **Supporting evidence:** api-extra-results.json: EMAIL-OLD-TOKEN.
- **Root cause / uncertainty:** Tokens bind to user_id, and the email-change transaction clears verification time without invalidating the previous token or binding it to an address/version.
- **Recommended solution:** Invalidate verification tokens during email change and bind new tokens to the target email or an email version. Review outstanding reset links under the same policy.
- **Estimated difficulty/effort:** Medium; 1 day.
- **Dependencies / side effects:** Existing verification links may need expiration; reset-link behavior after an email change is a related review item, not separately reproduced here.

### NG-007 — Suspended-driver reports remain public terminal availability

- **Severity:** MEDIUM. **Classification:** Confirmed data-synchronization defect. **Module:** Public availability.
- **Affected files/lines:** [server/src/modules/vehicles/availability.service.js:73](server/src/modules/vehicles/availability.service.js#L73), [server/src/modules/vehicles/availability.service.js:92](server/src/modules/vehicles/availability.service.js#L92), [server/src/modules/users/admin-users.controller.js:29](server/src/modules/users/admin-users.controller.js#L29).
- **Steps to reproduce:** In the isolated database, report a vehicle available at terminal 19, then suspend its reporting driver through the admin API. Query public availability for that terminal.
- **Expected:** Suspension ends the driver’s effective operational contribution, or the retained historical report is explicitly excluded from current availability.
- **Actual:** The vehicle still appeared as fresh terminal availability after its assignments were ended.
- **Supporting evidence:** api-extra-results.json: PUBLIC-SUSPENDED.
- **Root cause / uncertainty:** Terminal availability can match the latest report directly, independent of an active assignment or the reporting driver’s current eligibility.
- **Recommended solution:** Define eligible public reports and join/check current driver and assignment state consistently. Preserve report history; exclude invalidated reports from current counts.
- **Estimated difficulty/effort:** Medium; 1 day.
- **Dependencies / side effects:** Vehicle reassignment and replacement-driver reports need regression cases; do not remove historical reports.

### NG-008 — One malformed stored path breaks the complete route-search response

- **Severity:** HIGH. **Classification:** Confirmed robustness defect under injected corruption. **Module:** Routing/database.
- **Affected files/lines:** [server/src/modules/routes/route.service.js:117](server/src/modules/routes/route.service.js#L117), [database/schema.sql:582](database/schema.sql#L582).
- **Steps to reproduce:** Only in an isolated database, set route 11 path segments to the valid JSON value [null], then GET /api/routes.
- **Expected:** Invalid geometry is rejected at persistence boundaries or quarantined per record; healthy services remain searchable.
- **Actual:** The database accepted [null]; route search returned HTTP 500 with a null.geometry TypeError in the server log.
- **Supporting evidence:** api-security-results.json: DATA-03 and DATA-04. No malformed path was found in the installed data.
- **Root cause / uncertainty:** JSON validity does not enforce segment shape, and the read mapper dereferences each segment without defensive shape validation.
- **Recommended solution:** Validate segment structure on every import/write, defensively validate stored data on reads, and exclude/quarantine a corrupt path while preserving the healthy route catalog. Add a suitable database shape check where supported.
- **Estimated difficulty/effort:** Medium; 1–2 days.
- **Dependencies / side effects:** Keep legitimate route records and report the damaged record to staff. An external unauthenticated write exploit was not established.

### NG-009 — Extreme pagination creates an SQL parse error and HTTP 500

- **Severity:** MEDIUM. **Classification:** Confirmed input-validation defect. **Module:** Shared pagination/public API.
- **Affected files/lines:** [server/src/shared/utils/http.js:27](server/src/shared/utils/http.js#L27), [server/src/modules/terminals/public-terminals.controller.js:53](server/src/modules/terminals/public-terminals.controller.js#L53).
- **Steps to reproduce:** GET /api/terminals?page= followed by 100 digit 9 characters.
- **Expected:** Reject out-of-range pagination with 400/422 or safely bound it.
- **Actual:** HTTP 500; the SQL OFFSET became a scientific-notation value rejected by MariaDB.
- **Supporting evidence:** api-extra-results.json: INPUT-PAGE.
- **Root cause / uncertainty:** parseInt plus arithmetic accepts values outside a safe integer/SQL offset range.
- **Recommended solution:** Validate integer syntax and Number.isSafeInteger, cap page/offset, and apply one bounded contract to every paginated endpoint.
- **Estimated difficulty/effort:** Low; half a day.
- **Dependencies / side effects:** Retest pageSize, negative/empty values and normal last-page behavior; this is not a demonstrated SQL injection.

### NG-010 — Analytics accepts impossible dates and can return misleading empty reports

- **Severity:** MEDIUM. **Classification:** Confirmed validation defect. **Module:** Admin analytics.
- **Affected files/lines:** [server/src/modules/analytics/analytics.controller.js:84](server/src/modules/analytics/analytics.controller.js#L84).
- **Steps to reproduce:** As an isolated administrator, GET /api/admin/analytics/terminals?from=2026-99-99&to=2026-00-00.
- **Expected:** Validate actual calendar dates and range order, and explain invalid input.
- **Actual:** The request returned HTTP 200 instead of a validation error.
- **Supporting evidence:** api-security-results.json: DATA-02. Installed MariaDB SQL mode is non-strict.
- **Root cause / uncertainty:** Date validation checks only a digit-pattern shape; invalid date comparisons are delegated to the database.
- **Recommended solution:** Use strict date validation, require from <= to, and return field-level errors. Consider a compatible strict SQL mode after testing migrations/imports.
- **Estimated difficulty/effort:** Low; half a day.
- **Dependencies / side effects:** Check CSV and JSON paths, leap days and Manila date defaults.

### NG-011 — Successful login responses lack explicit no-store protection

- **Severity:** MEDIUM. **Classification:** Confirmed security-hardening gap. **Module:** Authentication HTTP responses.
- **Affected files/lines:** [server/src/modules/auth/auth.controller.js:116](server/src/modules/auth/auth.controller.js#L116), [server/src/modules/auth/auth.controller.js:29](server/src/modules/auth/auth.controller.js#L29).
- **Steps to reproduce:** Log in with a valid synthetic account and inspect Cache-Control on the HTTP 200 JSON response.
- **Expected:** Authentication/session responses explicitly prevent caching of account/session-related output.
- **Actual:** The successful response had no Cache-Control: no-store header.
- **Supporting evidence:** api-security-results.json: SEC-12. Authenticated read middleware and logout already set no-store.
- **Root cause / uncertainty:** The login/registration response path does not use the authenticated response middleware’s cache policy.
- **Recommended solution:** Apply a consistent no-store policy to authentication, token and account-sensitive responses; verify behavior behind the actual production proxy.
- **Estimated difficulty/effort:** Low; a few hours.
- **Dependencies / side effects:** No cached credential leak was demonstrated; cookies remain HttpOnly and SameSite=Lax.

### NG-012 — The backend installs a Nodemailer version with high-severity advisories

- **Severity:** HIGH. **Classification:** Confirmed vulnerable dependency; exploitability not demonstrated. **Module:** Backend dependencies.
- **Affected files/lines:** [server/package.json:45](server/package.json#L45).
- **Steps to reproduce:** Run npm audit --json --prefix server against the installed lockfile.
- **Expected:** The deployable dependency set has no unresolved high advisories, or a documented reachability/mitigation decision.
- **Actual:** Nodemailer 7.0.13 was flagged HIGH; the backend audit reported one affected package.
- **Supporting evidence:** server-npm-audit.json; examples include GHSA-p6gq-j5cr-w38f. Registry response preserved in full.
- **Root cause / uncertainty:** The installed version is in affected ranges. Current mail code uses fixed message construction; raw/JSON transport attack inputs were not demonstrated reachable.
- **Recommended solution:** Review the saved advisories, upgrade to an appropriate patched supported release, and regression-test SMTP, recipients, text/HTML composition and failure handling. Do not run audit fix --force blindly.
- **Estimated difficulty/effort:** Medium; 1 day plus SMTP validation.
- **Dependencies / side effects:** The registry proposes a major upgrade. Real SMTP credentials/service are required to complete delivery regression testing.

### NG-013 — Frontend tooling and router dependencies have unresolved advisories

- **Severity:** HIGH. **Classification:** Confirmed vulnerable dependencies; deployment exposure varies. **Module:** Frontend dependencies.
- **Affected files/lines:** [client/package.json:7](client/package.json#L7), [client/package.json:21](client/package.json#L21).
- **Steps to reproduce:** Run npm audit --json --prefix client.
- **Expected:** Resolve high tooling advisories and review runtime router advisories before release.
- **Actual:** Vite 5.4.21 was HIGH; esbuild 0.21.5, react-router and react-router-dom 6.30.6 were MODERATE. Four affected packages were counted, not four independent exploits.
- **Supporting evidence:** client-npm-audit.json; includes GHSA-587h-7wmj-h5pm, GHSA-67mh-4wv8-2f99, GHSA-wrjc-x8rr-h8h6 and GHSA-337j-9hxr-rhxg.
- **Root cause / uncertainty:** Installed versions match advisory ranges. Vite/esbuild findings chiefly concern development tooling; SSR hydration was not found in this SPA.
- **Recommended solution:** Plan compatible patched upgrades with routing/build/browser regressions. Keep the development server private and deploy the built frontend through suitable hosting.
- **Estimated difficulty/effort:** Medium–High; 1–3 days.
- **Dependencies / side effects:** Suggested remediation includes major Vite/router changes; do not equate every advisory with a reachable production exploit.

### NG-014 — Repeated text contrast failures affect public pages

- **Severity:** MEDIUM. **Classification:** Confirmed accessibility defect. **Module:** Public UI.
- **Affected files/lines:** [client/src/shared/layouts/PublicLayout.jsx:106](client/src/shared/layouts/PublicLayout.jsx#L106), [client/tailwind.config.js:12](client/tailwind.config.js#L12).
- **Steps to reproduce:** Run axe WCAG A/AA checks at 390px on the public page catalog; inspect the home introduction and footer text.
- **Expected:** Normal-sized text meets a contrast ratio of at least 4.5:1 for the tested AA criterion.
- **Actual:** Twenty page scans had contrast violations. One measured example was 4.3:1 for #64748b on #fbf1f4.
- **Supporting evidence:** browser-results.json accessibility entries: 20 color-contrast violations, with affected HTML/targets and measured ratios.
- **Root cause / uncertainty:** Muted/transparent text colors are reused on backgrounds that do not provide sufficient contrast.
- **Recommended solution:** Adjust semantic foreground/background color pairs and footer text opacity, then rerun axe and visual review across states.
- **Estimated difficulty/effort:** Low–Medium; half a day.
- **Dependencies / side effects:** Keep brand colors where possible; check disabled text, hover states and existing screenshots.

### NG-015 — The terminal directions marker lacks an accessible button name

- **Severity:** MEDIUM. **Classification:** Confirmed accessibility defect. **Module:** Terminal directions map.
- **Affected files/lines:** [client/src/features/terminals/components/WalkingDirectionsMap.jsx:39](client/src/features/terminals/components/WalkingDirectionsMap.jsx#L39).
- **Steps to reproduce:** Open /terminals/19 at 390px and inspect the keyboard-focusable destination marker with axe.
- **Expected:** A focusable marker exposed as a button has a meaningful accessible name and appropriate interaction semantics.
- **Actual:** axe aria-command-name flagged the marker: it has role=button and tabindex=0 without a usable name.
- **Supporting evidence:** browser-results.json: /terminals/19 aria-command-name; exact affected marker HTML is stored.
- **Root cause / uncertainty:** The Leaflet divIcon marker is created without an accessible label/title appropriate to its interactive DOM role.
- **Recommended solution:** Provide a stable accessible name, and remove interactive semantics if it has no action. Verify keyboard and screen-reader behavior for origin/destination/start markers.
- **Estimated difficulty/effort:** Low; a few hours.
- **Dependencies / side effects:** Leaflet generates marker DOM; test updates and regenerated markers, not just initial rendering.

### NG-016 — The contact page still exposes an instruction to replace placeholder content

- **Severity:** MEDIUM. **Classification:** Confirmed incomplete content. **Module:** Public contact/support.
- **Affected files/lines:** [client/src/features/home/pages/InfoPage.jsx:29](client/src/features/home/pages/InfoPage.jsx#L29).
- **Steps to reproduce:** Open /contact on mobile or desktop.
- **Expected:** Show a real approved support office/address or contact channel.
- **Actual:** The page tells researchers to replace the paragraph with the official project email/office before evaluation.
- **Supporting evidence:** Source line and guest-_contact-390.png / guest-_contact-1440.png. Contact route rendered in all seven widths.
- **Root cause / uncertainty:** Final public support information has not been supplied.
- **Recommended solution:** Obtain the approved municipal/project support details and replace the placeholder after approval. Do not invent a contact address.
- **Estimated difficulty/effort:** Low implementation effort; dependent on the owner supplying content.
- **Dependencies / side effects:** Support ownership, complaint follow-up and account-correction workflows need a real destination.

### NG-017 — Email verification and account recovery have no configured delivery service

- **Severity:** HIGH. **Classification:** Confirmed local configuration gap; live delivery BLOCKED. **Module:** Authentication/email operations.
- **Affected files/lines:** [server/src/shared/utils/mailer.js:32](server/src/shared/utils/mailer.js#L32), [server/src/config/env.js:51](server/src/config/env.js#L51).
- **Steps to reproduce:** Register or request password recovery with the current local configuration. Observe the development mail fallback.
- **Expected:** A deployment intended for outside users delivers the verification/reset message to their mailbox.
- **Actual:** SMTP is unconfigured. The exercised development flow prints the message locally; a real mailbox delivery test could not run.
- **Supporting evidence:** environment.json: smtpConfigured=false; server test mail fallback was observed. No actual secret or link is included in this report.
- **Root cause / uncertainty:** SMTP configuration is absent. In production the mailer throws; auth callers catch/log delivery errors while retaining generic request responses.
- **Recommended solution:** Configure an approved email service and sender, test delivery/bounces/provider errors, and monitor delivery failures. Preserve anti-enumeration responses while making operational failures visible to maintainers.
- **Estimated difficulty/effort:** Medium operational effort; roughly 1 day once credentials and sender approval exist.
- **Dependencies / side effects:** This is a production-readiness blocker, not proof that a configured SMTP integration is broken. No paid service is required by the recommendation.

### NG-018 — Fare calculator hides service errors as unavailable fare data

- **Severity:** MEDIUM. **Classification:** Confirmed error-state defect. **Module:** Fare UI.
- **Affected files/lines:** [client/src/features/fares/OfficialFareQuote.jsx:72](client/src/features/fares/OfficialFareQuote.jsx#L72).
- **Steps to reproduce:** Intercept /api/fare-quote with a synthetic HTTP 503, open /routes/11, and expand the stop-to-stop/discounted tariff calculator.
- **Expected:** Show the failed-request state with a useful retry, distinguishing failure from a successful response with no fare data.
- **Actual:** It displays Fare information unavailable and omits the API error/retry.
- **Supporting evidence:** browser-state-results.json: FARE-ERROR; fare-error-390.png.
- **Root cause / uncertainty:** The component reads loading/data but never renders result.error or a retry action.
- **Recommended solution:** Render the shared error state and result.reload when the quote request fails; keep the empty-data message for successful null quotes.
- **Estimated difficulty/effort:** Low; a few hours.
- **Dependencies / side effects:** Preserve fixed/range/discount semantics and avoid substituting guessed fares.

### NG-019 — Six public terminals have no linked public route service

- **Severity:** MEDIUM. **Classification:** Confirmed dataset coverage gap; not proof of missing real-world service. **Module:** Terminals/routes.
- **Affected files/lines:** [server/src/modules/routes/route.service.js:36](server/src/modules/routes/route.service.js#L36), [server/src/modules/routes/journey.service.js:15](server/src/modules/routes/journey.service.js#L15).
- **Steps to reproduce:** Inspect terminal-to-stop links for public terminals 21, 24, 25, 26, 28 and 30; apply a strict preferred-terminal filter for a terminal without linked service.
- **Expected:** A route guide makes documented service coverage clear and only offers journeys supported by registered directional service records.
- **Actual:** All six are public locations but have no route_stops association to a public route. A terminal pin alone cannot establish a ride. Nearby walking access may still produce other-terminal results.
- **Supporting evidence:** database-before.json and transport-data-results.json terminalPairs. Terminal 21 to PITX actually returned route 11 through nearby access; it must not be reported as universally broken.
- **Root cause / uncertainty:** Terminal publication and route registration are separate. Location verification/publication does not create route topology, direction, boarding/drop-off permissions or fares.
- **Recommended solution:** Show explicit service-coverage status and obtain authoritative route/stop data from operators or municipal staff. Link documented existing services only after review. Never invent connectivity or turn every pin pair into a public-transport route.
- **Estimated difficulty/effort:** Medium implementation; data gathering is externally dependent.
- **Dependencies / side effects:** Preserve legitimate terminals; six additional documented service records are not automatically required or justified.

### NG-020 — Add transportation type has no successful supported option in the installed catalog

- **Severity:** LOW. **Classification:** Confirmed workflow dead end. **Module:** Municipal transportation-type management.
- **Affected files/lines:** [client/src/features/transport/pages/AdminTransportationTypes.jsx:5](client/src/features/transport/pages/AdminTransportationTypes.jsx#L5), [server/src/modules/transport/admin-types.controller.js:8](server/src/modules/transport/admin-types.controller.js#L8).
- **Steps to reproduce:** Use the offered Add transportation type operation with Bus, Jeepney and Tricycle in the standard installed catalog.
- **Expected:** Offer an achievable action, or direct staff to edit/reactivate the supported existing categories.
- **Actual:** All three allowed names returned 409 because they already exist; an unsupported Taxi correctly returned 400.
- **Supporting evidence:** api-extra-results.json: TYPE-CREATE and TYPE-SCOPE; all three supported catalog entries exist.
- **Root cause / uncertainty:** The UI exposes generic create while the backend allows only three codes, all already seeded with unique code constraints.
- **Recommended solution:** Hide creation when all supported codes exist, or present a controlled restore/missing-category action. Keep the established three-type scope.
- **Estimated difficulty/effort:** Low; half a day.
- **Dependencies / side effects:** Do not open arbitrary transport categories without icon, route-policy and validation support.

### NG-021 — Unused legacy Google Maps implementations and setup wording contradict current mapping

- **Severity:** LOW. **Classification:** Confirmed documentation/code-maintenance inconsistency. **Module:** Documentation/legacy frontend.
- **Affected files/lines:** [START_HERE.md:48](START_HERE.md#L48), [client/src/components/maps/MapView.jsx:8](client/src/components/maps/MapView.jsx#L8), [client/src/shared/components/maps/MapView.jsx:38](client/src/shared/components/maps/MapView.jsx#L38).
- **Steps to reproduce:** Read START_HERE.md and compare the legacy components/maps directory with the active shared/components/maps import graph.
- **Expected:** Documentation identifies the actual Leaflet/OpenStreetMap implementation and does not imply a key or paid API is needed.
- **Actual:** Setup still mentions an optional Google key/fallback, and a separate unreachable Google-capable map implementation remains. The active application used OSM successfully.
- **Supporting evidence:** structure-results.json import graph; live map tile tests and browser screenshots.
- **Root cause / uncertainty:** Refactoring retained compatibility paths and some full older implementations while setup prose lagged behind.
- **Recommended solution:** Correct the setup guide and inventory legacy imports before removing redundant implementations in an approved cleanup. Preserve OSM and necessary compatibility shims.
- **Estimated difficulty/effort:** Low–Medium; half a day.
- **Dependencies / side effects:** Graph analysis is conservative; 58 client files were unreachable from main, many intentionally re-exporting compatibility modules. This is not proof every file is dead.

### NG-022 — Autocomplete repeatedly loads the complete route/geometry snapshot

- **Severity:** ENHANCEMENT. **Classification:** Measured optimization opportunity. **Module:** API/database performance.
- **Affected files/lines:** [server/src/modules/routes/public-routes.controller.js:93](server/src/modules/routes/public-routes.controller.js#L93), [client/src/features/routes/components/PlaceInput.jsx:18](client/src/features/routes/components/PlaceInput.jsx#L18).
- **Steps to reproduce:** Exercise the two location inputs, then measure loadRoutes, route search and places calls against the installed nine-route dataset.
- **Expected:** Location suggestions use a small bounded projection and scale with a larger municipal catalog.
- **Actual:** Each places lookup loads all public routes, stops, fares and saved paths before projecting locations. Fifteen local samples produced places median about 201ms and p95 about 655ms during concurrent audit work.
- **Supporting evidence:** transport-data-results.json benchmarks; public-routes.controller.js places handler.
- **Root cause / uncertainty:** The readable small-dataset search architecture is also used for high-frequency location suggestions.
- **Recommended solution:** Add a focused location projection or safely invalidated cache, share in-flight saved-location requests, and measure representative larger datasets before changing the planner.
- **Estimated difficulty/effort:** Medium; 1–2 days.
- **Dependencies / side effects:** Preserve terminal mutation invalidation, stable stop IDs and publication gates. These timings are not a production load benchmark.

### NG-023 — Quality gates do not cover semantic linting, types or a committed browser CI pipeline

- **Severity:** ENHANCEMENT. **Classification:** Confirmed tooling gap. **Module:** Code quality/testing.
- **Affected files/lines:** [client/scripts/lint.mjs:2](client/scripts/lint.mjs#L2), [client/package.json:10](client/package.json#L10), [server/package.json:12](server/package.json#L12).
- **Steps to reproduce:** Inspect package scripts, the custom lint implementation and the project’s tracked CI/browser configuration.
- **Expected:** Release checks reliably include the desired static rules and reproducible browser regressions, with documented limitations.
- **Actual:** The custom lint compiled 187 modules and resolved 919 imports but does not implement several advertised accessibility/semantic checks. No TypeScript project/typecheck or tracked CI workflow was found; browser checks rely on an externally installed Playwright.
- **Supporting evidence:** client-lint.log; structure-results.json; package scripts and project inventory.
- **Root cause / uncertainty:** The current scripts emphasize syntax/import safety and historical one-off verification artifacts.
- **Recommended solution:** Document the real lint scope, add selected meaningful semantic/accessibility rules and versioned browser tooling/CI, and include the newly reproduced defects as regressions. A TypeScript migration is optional.
- **Estimated difficulty/effort:** Medium; 1–3 days.
- **Dependencies / side effects:** Do not weaken existing database isolation; avoid tests that only mirror implementation.

### NG-024 — A saved route’s display name disagrees with its endpoint fields

- **Severity:** LOW. **Classification:** Confirmed data inconsistency; intended label requires staff confirmation. **Module:** Route content.
- **Affected files/lines:** [client/src/features/routes/components/RouteCard.jsx:23](client/src/features/routes/components/RouteCard.jsx#L23), [server/src/modules/routes/admin-routes.controller.js:68](server/src/modules/routes/admin-routes.controller.js#L68).
- **Steps to reproduce:** Inspect installed route 19 on the home page, route list or admin Routes page.
- **Expected:** The public title accurately describes the staff-approved service or is clearly a distinct service name.
- **Actual:** Its name is Hillsview – Naic Town Plaza, while the saved destination and final linked terminal are Naic Grand Central Terminal.
- **Supporting evidence:** transport-data-results.json paths[route 19]; home/admin route screenshots.
- **Root cause / uncertainty:** Suspected retained custom name after an endpoint edit. The audit cannot determine which real-world endpoint/title is authoritative.
- **Recommended solution:** Ask municipal staff to confirm the service identity and correct the reviewed field. Optionally warn about a retained autogenerated-looking name after endpoint edits.
- **Estimated difficulty/effort:** Low code effort; external confirmation needed.
- **Dependencies / side effects:** Do not automatically rename the route or move its endpoint; legitimate records were left unchanged.

## 10. Broken and incomplete functionalities

| Area | Observed state | Evidence / limits |
|---|---|---|
| Guest browsing and searches | PASSED within tested scenarios | All public pages render; saved selection/search, missing-route state, map popup/zoom and unauthorized dashboard redirect passed. |
| Commuter registration/login/profile/complaints | PARTIALLY WORKING | Registration/refresh/logout and escaped profile text passed in browser; API complaint/evidence/ownership workflows passed. Revocation, reset races and password limits failed. |
| Driver registration/dashboard/status | PARTIALLY WORKING | Pending driver blocked; approval and assigned-vehicle operations passed in API suites; dashboard availability saved and persisted in browser. Future/expired assignment access and suspended terminal availability failed. |
| Municipal CRUD | PARTIALLY WORKING | Terminal, route, fare, vehicle and assignment API regressions passed; six create dialogs fit mobile and saved route editor pins/geometry restored. Full browser commit coverage is NOT TESTED; add-type is a dead end. |
| Password/email delivery | BLOCKED for real delivery | Development fallback observed, but SMTP is unconfigured. |
| Route/fare ground truth | BLOCKED for independent approval | The software calculations/searches pass for exercised fixtures. Actual terminal identity, service authorization and tariff evidence need municipal/operator sign-off. |

The standard terminal/route workflows do **not** currently require an evidence document or redundant verification approval to save an active record. Optional advanced research controls remain available. The observed dialogs contained 16 terminal controls and 22 route controls in the DOM, including optional/advanced controls; these are not all mandatory fields. Preserve the simplified workflows. A focused municipal usability session should evaluate whether advanced research/navigation actions should be hidden by role or grouped more clearly. NG-020 and NG-016 are concrete workflow/content problems; no unsupported claim that all admin tasks are unnecessarily complicated is made.

## 11. Database findings

The installed database contained **37 tables, 16 terminals, 9 routes, 41 route stops, 13 route-terminal associations, 9 saved paths, 8 fares, 3 transport types, 1 vehicle, 1 assignment and 6 historical availability reports**. These are stored records, not independently verified real-world counts.

All 85 FK reference scans found zero orphans. No duplicate normalized terminal names, duplicate current fare scopes, cross-route fare-stop associations or assignment vehicle/route-type mismatches were found by the executed queries. All stop coordinates were present and within numeric latitude/longitude ranges. No transport table records had `is_demo=1`; this does not prove unflagged text/locations are authoritative. All eight stored user hashes matched the bcrypt format, without printing any hash.

The fresh schema files matched byte-for-byte in the existing schema test. A separate 37-table semantic column comparison matched the installed structure after disregarding append-order differences. Isolated SQL backup/restore preserved row counts and content for all 37 tables. Original-database before/after hashes also matched across all 37 tables. This verifies tested logical persistence and restore, not survival of a real shared MySQL restart or every historical migration path.

Key gaps: JSON validity alone does not enforce route-path shape (NG-008); assignment dates are not enforced consistently (NG-005); current availability can outlive eligibility (NG-007). The database uses non-strict SQL mode, which amplifies invalid analytics-date behavior. Existing constraints and indexes are inventoried in `database-before.json`, with EXPLAIN plans for route and terminal publication queries. No index rewrite is recommended without representative load evidence.

## 12. API and backend findings

Guest and commuter gate sweeps covered all configured protected route contracts selected by their role prefix, including GET/POST/PUT/PATCH/DELETE. The existing suite also verified current handler ordering, pending/suspended account restrictions, private evidence downloads, complaint ownership, password storage, rate limiting, safe upload signatures, CSV export and core CRUD. The targeted suite added public/admin successful GETs, eight CSV types, invalid request bodies/IDs/coordinates, cross-origin rejection and injected database-unavailable behavior.

A refused database connection returned controlled HTTP 503 for health, overview, terminals, routes, places, fares and availability. Malformed JSON returned 400; an unknown API endpoint returned JSON 404. No process crash occurred in the executed scenarios. Malformed stored geometry and extreme pagination returned controlled generic HTTP 500 responses but incorrectly failed the requested operation. Errors did not return SQL/stack details to clients in those tests.

The complete current method/path handler inventory is `server/tests/fixtures/api-routes.json`. Successful-path coverage is not complete for every research/administrative endpoint; see the individual test names and limitations. No endpoint is called unused solely because its happy path was not exercised. There is no demonstrated unauthenticated arbitrary SQL or filesystem execution.

## 13. Maps, terminals, routes and fares

**OpenStreetMap was preserved. No Google API or paid service was introduced.** All nine installed active routes passed endpoint-ID search and configured direction checks. Saved geometry contains **25–918 vertices per route**, with all observed endpoint-to-trace gaps under approximately 27 metres. Road-trace distances closely match stored distances; these are multi-vertex traces, not newly invented straight endpoint lines. This structural evidence and successful live provider results support road-following rendering, but they do not independently certify every road, traffic rule or actual licensed service path.

Live free service results:

| Integration | Result | Evidence |
|---|---|---|
| Live free OSRM road routing for existing route 11 | PASSED | {"provider":"osrm","vertices":929,"distance_km":34.7105,"duration_seconds":2157.8,"approved":false} |
| Live free Valhalla tricycle routing for existing route 17 | PASSED | {"provider":"valhalla","vertices":186,"distance_km":7.02,"duration_seconds":1027.058,"approved":false} |
| Live walking service between existing nearby terminals | PASSED | {"duration_seconds":107.123} |
| OpenStreetMap tile endpoint availability | PASSED | {"http":200,"type":"image/png"} |
| Configured geocoder submitted address search | PASSED | {"results":1,"validCoordinates":true} |

The OSRM sample for saved route 11 returned 929 vertices, about 34.71 km and 2157.8 seconds. The Valhalla tricycle sample for saved route 17 returned 186 vertices, 7.02 km and 1027.058 seconds with restriction-aware request handling. Walking routing returned a successful estimate, and a real OpenStreetMap tile returned image/png HTTP 200. The configured submitted-address geocoder returned one coordinate-bearing result. Provider success at audit time is not an availability guarantee. Road directions remain suggestions until appropriate staff/operator review.

### Why a valid/verified terminal can still yield no route

1. A terminal is a boarding location, while a route needs a supported active type, a public valid Naic origin terminal, ordered stops, boarding/drop-off flags and a valid final coordinate. Terminal verification alone establishes no service connection.
2. The planner follows registered direction. Six of the nine stored routes are configured as one-way; reverse traversal is supplied only when `bidirectional` is enabled. Real reverse-service authority was not independently researched here. Three bidirectional routes passed the reverse test.
3. A public terminal can have no linked public service. IDs 21, 24, 25, 26, 28 and 30 have no route-stop linkage. Nearby access can still yield a different service: terminal 21 to PITX returned route 11. A strict preferred-terminal filter can exclude that nearby alternative.
4. Filters can intentionally remove all results: vehicle type, preferred terminal, confirmed maximum fare or fresh-available reports. Unknown fares are excluded by a maximum-fare filter; unreported/outdated vehicles do not satisfy available-only.
5. Transfers require documented directional rides and bounded actual coordinate/terminal proximity. A shared place name alone is not proof of a transfer. The tested Hillsview-to-Indang search returned existing connections [19,13] and [15,13].
6. Draft/inactive terminals stay out of public selection. Terminal 33 (Timalan) remained a draft/inactive record and selection by ID correctly returned 400. Terminal 29 was archived/inactive. Their presence in admin is not a commuter-visibility bug.
7. A failed external road request should not erase registered database connectivity. Searches operated from saved data; routing errors/empty geometry are handled separately, apart from the corrupt-path robustness defect NG-008.

**No current reproduction showed a healthy one of the nine public registered services disappearing from commuter search.** Do not fix missing service coverage by drawing straight lines, fabricating coordinates/fares, auto-enabling reverse service or publishing held research records.

Fare-engine regression tests passed exact-decimal arithmetic, source-specific rounding, discounts, stop pairs and ambiguity rules. Published fixed fares were exercised as stored municipal records; they were not independently authenticated against official fare documents. The installed database has ten fare-rule records and zero route_fare_rules links, so full official distance-tariff applicability remains unproven. NG-018 concerns misleading error presentation, not incorrect arithmetic. NG-024 requires staff to reconcile route 19’s title with its saved destination.

## 14. Security assessment

Confirmed issues: NG-001 through NG-006, NG-011, NG-012 and NG-013. Operational integrity issues NG-005/NG-007 can affect public information. The existing protections exercised successfully include bcrypt storage, HttpOnly cookies, current database role/status checks, public-registration role pinning, complaint/evidence ownership, parameterized searches, safe sort whitelists, cross-origin write rejection, upload MIME/signature checks and an explicit rate-limit regression. A stored profile markup payload rendered as escaped React text without executing its handler.

Scope limits matter: a few inert SQLi/XSS inputs do not establish universal immunity. CSRF testing covered foreign Origin rejection; exhaustive same-site/subdomain/production cookie interactions were not performed. Dependency advisory presence does not establish reachability of every listed raw/SSR/development-server attack. Production TLS/proxy/header policy, SMTP security and full external attack surfaces are BLOCKED/NOT TESTED as listed. The frontend development document should not be treated as production CSP evidence.

No actual password, token, cookie, API key or credential is reproduced in this report. Local environment files were not tracked by Git. Development email links in audit logs are redacted; temporary fixture tokens were invalidated by removing their isolated database.

## 15. UI/UX and responsiveness

All **364 page/viewport geometry cases passed**: visible page heading, expected route, no document-wide horizontal overflow, and no cropped form controls outside intentional scroll containers. Six create dialogs also fit 360px. Wide administrative tables intentionally use a horizontal scroll container; fitting the outer page is not proof all columns are simultaneously visible on a phone.

The full axe catalog had **21 rule violations across 20 of 52 pages**: 20 color-contrast entries and one unnamed map button. These map to two consolidated accessibility findings. No uncaught JavaScript page errors were captured in the completed matrix. Expected guest /auth/me 401 console messages and the intentionally injected API-failure messages are not classified as application crashes.

Browser interactions passed commuter registration/session refresh/browser logout, pending-driver registration and protection, saved terminal/destination selection, empty journey state, keyboard location selection, directory map popup/zoom, reverse journey map selection, unauthorized dashboard redirection, terminal error rendering, saved route editor endpoint/geometry restoration, stored React text escaping and driver availability persistence. Fare quote request failure did not render a useful error.

Support content is unfinished and the add-type action is a dead end. Full keyboard-only workflow review, screen-reader testing, real phone touch/keyboard behavior, contrast in every interaction state and all browser CRUD submissions remain explicit limitations.

## 16. Performance

| Measured operation | Samples | Median (ms) | Observed p95 (ms) |
|---|---|---|---|
| loadRoutes | 15 | 131.1 | 273.1 |
| search-full | 15 | 521.7 | 1049.9 |
| places | 15 | 200.9 | 655.0 |

These timings use the installed nine-route dataset while other audit work was running. Fifteen samples are a small baseline; p95 here is the highest sampled value, not a statistically robust production percentile. No production throughput/latency SLO was supplied or tested.

The build transformed 1773 modules. The primary JavaScript chunk was approximately 273.79 kB / 90.10 kB gzip; Leaflet/map loading was split at approximately 149.87 kB / 43.55 kB gzip. Page components were split into separate assets. No build size error occurred. The clearest measured opportunity is NG-022. The road-request service bounds its queue/cache and public-demo allowance; dedicated free/self-hosted infrastructure and capacity planning should replace reliance on shared-demo availability for real deployment. No paid replacement is prescribed.

## 17. Code quality

All 155 backend source files passed node syntax checks. The custom frontend lint compiled 187 JS/JSX modules and verified 919 local imports. The architecture is organized by feature; many old files are compatibility re-exports. Static reachability found 58 client modules outside the active main import graph; that is a review list, not an automatic deletion list. In particular, the old full Google-capable map implementation is distinct from the active OSM map. Server script entrypoints are naturally unreachable from the running server entrypoint and should not be called dead merely for that reason.

The largest frontend research/editor files contain dense mixed concerns, which may make future maintenance harder. No rewrite is justified by size alone. Prioritize targeted fixes and regression coverage. No TypeScript compiler check exists for this JavaScript project; syntax compilation must not be described as type safety. No sustained heap profiling or exhaustive unused-import semantic lint was executed.

## 18. Missing functionality and data

- Session/token revocation and atomic reset-token consumption are missing security behavior (NG-001/NG-002).
- A configured email sender, real support contact, independently approved terminal/service/fare evidence and broader documented service coverage are missing operational inputs (NG-016/NG-017/NG-019).
- No official distance-tariff linkage is installed; do not fill it with guessed rates. Fixed municipal fares can still work independently.
- Reproducible committed browser/CI gates and fuller semantic lint are improvement opportunities.
- Live GPS, live traffic monitoring, guaranteed arrival times and arbitrary transport categories are documented scope exclusions, not automatically required enhancements.

## 19. Recommended solutions and acceptance criteria

| Priority group | Acceptance evidence required |
|---|---|
| Session/recovery security | Captured logged-out/reset cookies return 401; only one concurrent reset succeeds; old email tokens cannot verify a replacement address; password byte limits are consistent. |
| Driver eligibility | Future and expired assignments cannot authorize edits/reporting; suspended drivers no longer contribute current terminal counts; history remains preserved. |
| Robustness/input handling | One malformed stored path is quarantined without hiding healthy routes; extreme pagination and impossible date ranges return field-level 400/422 responses. |
| Dependencies/configuration | Saved advisories reviewed and patched or justified; no unresolved high exposure for release; real SMTP delivery/failure monitoring and production credential/TLS checks complete. |
| Maps/fares/data | All documented routes remain searchable by stable IDs; staff sign off pins/service directions/fare evidence; moving pins invalidates stale geometry; missing service data stays explicit. |
| UI/accessibility | Selected axe scans have zero violations; map controls have meaningful names; fare API failure shows retry; approved contact replaces placeholder; add-type UI offers achievable actions. |
| Regression/release | New defect reproductions become isolated regressions; required suites/build pass; physical-device/cross-browser, production E2E, backup recovery and representative load tests finish. |

## 20. Prioritized implementation roadmap

**Approval is required before implementing any phase.** The audit did not apply the recommendations. Suggested effort is order-of-magnitude work by one engineer and does not include waiting for official data/service approvals.

| Phase | Scope and order | Findings / dependencies | Indicative effort and exit gate |
|---|---|---|---|
| 1 — Critical bugs and security vulnerabilities | No confirmed critical defect. First add session revocation and atomic reset-token consumption, correct password boundaries/email-token binding, review/patch high dependency exposure and prepare least-privilege production configuration. | NG-001/002/003/004/006/011/012/013; schema and token changes coordinated. | 4–7 engineering days; security reproductions all pass, upgrades regression-tested. |
| 2 — Broken core functionalities | Enforce effective assignment dates and current reporter eligibility; isolate corrupt geometry; restore meaningful fare-error handling; configure and test actual email delivery. | NG-005/007/008/017/018; depends on phase 1 identity rules. | 3–5 days plus SMTP setup; operational and recovery workflows pass success/failure tests. |
| 3 — Maps, terminals, routes and fare accuracy | Municipal/operator review of six unlinked terminals, route 19 naming/endpoints, directions and fare applicability. Improve coverage explanations without inventing services. Retain OSM and road geometry. | NG-019/024; official field/tariff evidence and operator participation required. | 1–2 days software support plus externally scheduled validation; signed data review and repeat route-ID/direction/transfer checks. |
| 4 — Database and backend improvements | Bound pagination, strictly validate report dates, strengthen path integrity and consistency queries; document migration and backup/restore procedures. | NG-008/009/010; preserve historical records and verified migrations. | 1–3 days; API invalid-input and database integrity/restore checks pass. |
| 5 — UI/UX and responsive improvements | Fix contrast and unnamed map control, publish approved contact, remove the impossible type-create action, simplify optional research presentation after staff observation. | NG-014/015/016/020; approved contact content required. | 1–3 days; axe retest, mobile dialog/navigation review and municipal task walkthrough succeed. |
| 6 — Performance and code optimization | Measure representative larger data/concurrency; optimize location projection/in-flight reads; update mapping documentation and review redundant legacy code; improve quality gates. | NG-021/022/023; preserve invalidation/publication semantics and compatibility. | 2–4 days; measured improvement without route/search regression and reproducible CI. |
| 7 — Final regression and deployment preparation | Repeat all defect regressions, browser CRUD commits, cross-browser/real-device/screen-reader checks, production-bundle E2E, real email/TLS/proxy tests, load/soak tests and recovery drill. | All phases; deployment and municipal data sign-off required. | 2–4 days plus external validation; close all release-blocking HIGH findings and document accepted residual risks. |

## 21. Production-readiness assessment

### Scoring methodology

Scores are **evidence-scope assessments, not uptime probabilities or a release certificate**. Each category has five rubric slots: 2=demonstrated satisfactory in the exercised scope, 1=partial/mixed evidence, 0=failed or missing. NOT TESTED slots are null and excluded, with reduced coverage disclosed. Score = earned points / (2 × assessed slots) × 100, rounded. The evidence notes name the rubric order. The overall reliability assessment is the equal-weight mean of the ten assessed category scores, rounded; it is not a separate measured availability result. Untested physical map accuracy, deployment and production capacity receive no invented standalone numeric score.

| Category | Score / 100 | Rubric points | Evidence and scope limits |
|---|---|---|---|
| Frontend functionality | 80 | 2, 2, 2, 1, 1 | Page navigation, registration/guest access and driver status passed; fare error reporting and complete browser CRUD coverage remain partial. |
| Backend functionality | 80 | 2, 2, 2, 1, 1 | Existing integration/API CRUD and access gates passed; extreme inputs and corrupt-path isolation failed. |
| Database integrity | 90 | 2, 2, 2, 2, 1 | 85 FK scans, current data checks, 37-table restore and semantic fresh-schema parity passed; path-shape integrity is weak. |
| Authentication and authorization | 50 | 2, 2, 0, 0, 1 | Registration/storage and role gates pass; session revocation and reset exclusivity fail; password boundaries are inconsistent. |
| Maps and routing accuracy (software scope) | 80 | 2, 2, 2, 1, 1 | Saved routes, live free providers, reverse/transfer logic passed; service coverage and marker accessibility are partial. Physical accuracy/authorized alignment is BLOCKED. |
| UI/UX quality | 60 | 2, 2, 0, 1, 1 | Navigation and dialogs fit; contrast fails; assistive labeling and support/error clarity need work. |
| Mobile responsiveness (tested geometry) | 100 | 2, 2, 2, 2, 2 | Public, commuter, driver and admin page bounds plus six 360px dialogs passed; this score is confined to tested layout geometry, not physical-device certification. |
| Security | 60 | 2, 2, 2, 0, 0 | Role/privacy gates, exercised SQLi/XSS payloads and cross-origin rejection passed; dependency exposure and session/recovery security fail. |
| Performance (measured subset) | 83 | 2, 1, 2, N/T, N/T | Measured small-dataset operations and split production assets work; autocomplete overfetching is partial; concurrent load and long-run heap behavior are untested. |
| Code maintainability | 70 | 2, 2, 2, 1, 0 | Syntax/build and modular structure pass; legacy duplication is partial; semantic/static/browser CI gates are incomplete. |
| Overall system reliability | 75 | Mean of category scores | Local evidence only; HIGH security/operational release blockers override this aggregate. |

Mobile’s 100 is limited to the requested viewport geometry assertions, which all passed. It does not override the separately failed accessibility checks or imply that every mobile workflow/device passed. Performance assesses only three tested rubric slots. Physical terminal accuracy/route legality and production operations remain BLOCKED/NOT TESTED instead of being assigned unsupported scores.

| Target use | Assessment | Conditions |
|---|---|---|
| Development testing | READY with isolated data | Current app, suites and build run; use this report to drive fixes. |
| Academic evaluation | CONDITIONAL | Appropriate as an explicitly disclosed prototype; disclose HIGH findings, missing real email and unverified ground truth. Complete required evaluator workflows first. |
| Municipal demonstration | CONDITIONAL, controlled only | Use a supervised local/demo environment with approved presented data, real support details and clear service/fare limits; avoid exposing real accounts pending security fixes. |
| User acceptance testing | NOT READY for unsupervised real-user UAT | Resolve high identity/authorization issues, configure recovery, and obtain reviewed data; then conduct consented pilot UAT. |
| Production deployment | NOT READY | Close release-blocking HIGH findings, complete production/network/email/device/load/recovery checks and municipal/operator data approval. |

## 22. Final recommendations

Approve a small first fixing batch focused on NG-001/NG-002 and assignment eligibility, with separate reviewed dependency/configuration work. Keep database snapshots, current architecture and OSM integration. Every approved fix should add the failing scenario as a meaningful isolated regression and preserve legitimate history. A functioning pin or successful road-provider request must never be treated as proof of a transport service, an official fare or legal route operation.

This report does not claim every possible defect has been discovered. The completed scope is supported by repeatable local evidence; the listed blocked/untested scenarios are part of the release work, not passes.

## Appendix A — Complete test results table

The normalized ledger below counts each final case once. Actual-result cells are shortened for readability; full evidence is retained in [test-results.json](audit-artifacts/test-results.json) and the source files named there. Grouped existing tests may contain multiple assertions.

| Test ID | Module | Functionality | Expected Result | Actual Result | Status | Severity |
|---|---|---|---|---|---|---|
| SERVER-001 | Unit/integration | health endpoint reports database ok | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-002 | Unit/integration | guest can browse terminals without logging in | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-003 | Unit/integration | route finder respects direction of documented stops | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-004 | Unit/integration | route finder filters by transportation type | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-005 | Unit/integration | route finder returns empty results (not fake data) for unknown places | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-006 | Unit/integration | fares are published with labels | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-007 | Unit/integration | documented alternatives are returned for an obstructed route | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-008 | Unit/integration | commuter registration validates input and hashes password | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-009 | Unit/integration | public registration cannot create an administrator | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-010 | Unit/integration | invalid credentials return a generic error | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-011 | Unit/integration | role-based access control is enforced server-side | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-012 | Unit/integration | commuter submits a complaint and receives a unique reference | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-013 | Unit/integration | evidence uploads are validated by file content | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-014 | Unit/integration | a commuter cannot read another commuter's report | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-015 | Unit/integration | driver registration starts pending and blocks protected features | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-016 | Unit/integration | administrator approves driver; driver gains access | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-017 | Unit/integration | driver can only report availability for assigned vehicles | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-018 | Unit/integration | admin reviews complaint; private notes never reach the commuter | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-019 | Unit/integration | drivers cannot access complaint data | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-020 | Unit/integration | data persists in MySQL | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-021 | Unit/integration | logout clears the session | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-022 | Unit/integration | routing and destination endpoints enforce administrator access and validate before external calls | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-023 | Unit/integration | two-pin preview sends longitude first, returns proposals and caches identical requests | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-024 | Unit/integration | draft save restores both route-specific pins, geometry and time without moving the terminal master pin | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-025 | Unit/integration | generated road geometry publishes immediately; optional confirmation and saved time survive reload | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-026 | Unit/integration | matching verified service geometry is reused before any external routing request | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-027 | Unit/integration | manually pinned boarding locations are created atomically as drafts and can publish with an explicit municipal decision | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-028 | Unit/integration | publication failures roll back newly created boarding locations | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-029 | Unit/integration | an existing terminal without coordinates accepts a route pin and publishes only after explicit boarding confirmation | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-030 | Unit/integration | saved destination lookup includes documented drop-off coordinates | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-031 | Unit/integration | network failure returns an actionable error with no invented geometry | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-032 | Unit/integration | cancellation prevents a queued routing request from reaching its provider | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-033 | Unit/integration | Valhalla tricycle requests use road exclusions and reject restricted or disconnected responses | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-034 | Unit/integration | walking requests use longitude/latitude order and keep authorization server-side | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-035 | Unit/integration | missing credentials and unreliable destinations never contact the provider | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-036 | Unit/integration | provider errors and timeouts have safe, useful responses | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-037 | Unit/integration | invalid geometry or estimates cannot be presented as routes | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-038 | Unit/integration | guests can request walking directions with consent; responses are not cached | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-039 | Unit/integration | invalid consent, coordinates, or IDs never reach the provider | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-040 | Unit/integration | valid public coordinates support directions without verification; missing and demo records are rejected | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-041 | Unit/integration | frontend location checks and walking estimates handle empty values and real units | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-042 | Unit/integration | driving directions profile uses driving-car / auto / OSRM fallback and rejects invalid profiles | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-043 | Unit/integration | T05 & T21: Fare & availability filters and outdated availability classification work accurately | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-044 | Unit/integration | T06, T07, T09: Terminal browsing, terminal detail, and transport category endpoints filter and hide private data | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-045 | Unit/integration | T18: Driver rejection requires a documented reason and blocks driver login/access | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-046 | Unit/integration | T22 & T23: Driver vehicle edit limits and driver update request & review workflow | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-047 | Unit/integration | T24, T25, T26, T27: Admin Terminal CRUD, Route CRUD with stops & alternatives, Fare history, and Vehicle assignments | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-048 | Unit/integration | T33 & T35: Evidence privacy and additional-information request loop | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-049 | Unit/integration | T37: Road obstruction verification, publication gating, and expiration filtering | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-050 | Unit/integration | T42, T43, T44, T45, T46, T49, T50: Input validation, SQLi defence, Rate limiting, Audit logs, Analytics CSV, Password recovery, and Account suspension | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-051 | Unit/integration | decimal distance arithmetic and source-specified discounts use exact integer computation | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-052 | Unit/integration | started-kilometre rounding differs from exact metres only when tariff specifies it | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-053 | Unit/integration | expired, incomplete and unverified tariffs cannot produce official quotes | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-054 | Unit/integration | fixed fare and combined segment totals require every segment and do not stack discounts | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-055 | Unit/integration | rounding never truncates a positive sub-cent distance charge before a ceiling | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-056 | Unit/integration | stop-to-stop, intermediate destination, and special-trip fares calculate accurately | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-057 | Unit/integration | operator-specific, TODA-specific, and stop-pair tariff rule selection resolves specificity and rejects ambiguity | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-058 | Unit/integration | PDF fare matrix extractor validates magic bytes, decompresses text streams, and extracts candidate fare rows | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-059 | Unit/integration | municipal boundary and main-road frontage proximity verification classifies coordinates accurately | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-060 | Unit/integration | research fetch respects robots and does not request disallowed source | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-061 | Unit/integration | research records failed HTTP access honestly and archives successful content by hash | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-062 | Unit/integration | research fetch follows permitted same-domain HTTPS redirects such as api.openstreetmap.org -> www.openstreetmap.org | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-063 | Unit/integration | both fresh-install schema files create complete research and municipal structures with real foreign keys | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-064 | Unit/integration | address search remains manual when no geocoder is configured | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-065 | Unit/integration | geocoder validates coordinates and search terms before making requests | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-066 | Unit/integration | submitted lookups identify NaicGo, cache results and return only usable locations | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-067 | Unit/integration | three registered rides connect in order; no connection is created across a spatial gap | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-068 | Unit/integration | reverse service requires explicit bidirectionality and reverses boarding/drop-off permissions | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-069 | Unit/integration | terminal IDs override misleading names and coordinates; invalid IDs fail | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-070 | Unit/integration | nearby access and transfer walking remain explicit and bounded | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-071 | Unit/integration | fare and availability constraints apply to every connecting leg; zero is a valid cap | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-072 | Unit/integration | partial journeys use only a published fare for the selected stop pair | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-073 | Unit/integration | saved geometry is preferred and routing failure preserves it without fabricating missing paths | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-074 | Unit/integration | minimal terminal saves publish all three types without address, evidence, dates or approval | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-075 | Unit/integration | authentication, coordinate ranges, Naic geography, vehicle relationships and duplicate protection remain enforced | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-076 | Unit/integration | two terminal IDs generate a public suggested road route and optional fare in one transaction | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-077 | Unit/integration | administrator route edits retain stop IDs, numeric boarding flags and stop-specific fare relationships | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-078 | Unit/integration | walking directions use a pedestrian provider without verification approval | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-079 | Unit/integration | fare edits immediately synchronize route, terminal, fare directory and search | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-080 | Unit/integration | moving a terminal preserves the pin and flags connected geometry without hiding the route | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-081 | Unit/integration | deletion safeguards reject linked active terminals and archive safely after route deactivation | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-082 | Unit/integration | dataset keeps unknown values null, separate CN/NC identities, and supported categories only | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-083 | Unit/integration | a same-name record at a conflicting location is not automatically merged | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-084 | Unit/integration | first import creates nine candidates, three operators, and no duplicate Saulog or Grand physical record | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-085 | Unit/integration | reimport is idempotent and does not reset subsequent administrator notes | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-086 | Unit/integration | unknown coordinates, hours and verification remain empty/unverified after import | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-087 | Unit/integration | operator address associations share Grand Central; Four Wheelers has no invented terminal | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-088 | Unit/integration | admin lists all candidates and vehicle filters return exact counts | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-089 | Unit/integration | admin searches names, cooperative associations, landmarks and possible aliases | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-090 | Unit/integration | operator CRUD is administrator-only and preserves the distinction between an operator and a location | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-091 | Unit/integration | directory, counts, autocomplete and detail endpoints hide unpublished candidates | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-092 | Unit/integration | documented destination searches and fare details use actual route-terminal relationships | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-093 | Unit/integration | research imports stay private until a normal administrator save publishes their valid location | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-094 | Unit/integration | manual evidenced publication works and a moved pin returns to private verification | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-095 | Unit/integration | coordinates and unsupported vehicle categories are rejected by the API | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-096 | Unit/integration | map coordinates alone never satisfy publication policy | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-097 | Unit/integration | mapped municipal boundary rejects a point inside the old bounding box | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-098 | Unit/integration | current fares require dated evidence and retain independent shared and special fare history | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-099 | Unit/integration | route draft saves and reloads geometry; explicit evidenced approval publishes the stored trace | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-100 | Unit/integration | official tariff approval, route applicability and fare quote work without publishing announcement minima | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-101 | Unit/integration | coordinate import retains all nine source pairs, holds aliases, preserves verified data, and rolls back atomically | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-102 | Unit/integration | repeated import requests create no duplicate terminals or evidence and preserve later edits | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-103 | Unit/integration | bulk publication and validation are administrator-only and never fabricate verification | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-104 | Unit/integration | unverified terminal publication stays private; explicit confirmation publishes and changed pins return to review | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-105 | Unit/integration | publication rejects invalid geography, missing vehicle types, and unresolved identities without partial inserts | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-106 | Unit/integration | simultaneous imports serialize across independent database connections | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-107 | Unit/integration | all eligible existing database routes are discoverable by boarding terminal and destination stop IDs | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-108 | Unit/integration | real Naic–Indang selection supplies IDs, coordinates and both registered endpoint stops | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-109 | Unit/integration | existing Hillsview bus reaches Indang through an explicit walking transfer to an existing jeepney | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-110 | Unit/integration | guest and an existing active commuter receive the same public search results | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-111 | Unit/integration | invalid input, unavailable terminal IDs and unknown locations are distinguished | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-112 | Unit/integration | distance is summed along the trace, not directly between endpoints | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-113 | Unit/integration | unreviewed suggestions cannot be verified; incomplete drafts retain unknown distance | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-114 | Unit/integration | invalid and empty coordinates are rejected, including invalid GeoJSON | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-115 | Unit/integration | transfers require a selected terminal and continuous geometry | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-116 | Unit/integration | missing road-provider configuration fails without generating a line | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-117 | Unit/integration | provider requests keep credentials server-side and return unverified geometry | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-118 | Unit/integration | missing provider distances cannot be replaced with a fabricated driving estimate | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-119 | Unit/integration | new municipal endpoints enforce active administrator permissions | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-120 | Unit/integration | publication requires explicit accuracy confirmation and valid map coordinates with no partial insert | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-121 | Unit/integration | a basic terminal publishes without research forms; IDs, dates and authenticated actors are automatic | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-122 | Unit/integration | duplicate terminals and disputed identities remain blocked | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-123 | Unit/integration | draft edits leave public searches; republishing preserves the original creator and source | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-124 | Unit/integration | unconfirmed route geometry cannot publish; linked terminals supply coordinates and confirmed distance automatically | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-125 | Unit/integration | duplicate routes do not bypass checks with a different name | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-126 | Unit/integration | fare preview is read-only; publication retains official source, date, confirmation and history | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-127 | Unit/integration | distance fares use only verified applicable official tariffs and the confirmed geometry | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-128 | Unit/integration | minimum and stop-to-stop fares preserve their meaning and validate the stop order | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-129 | Unit/integration | administrator driver creation is atomic, optional email remains absent, and assignments use existing IDs | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-130 | Unit/integration | driver status actions reuse assignments, timestamp changes, and never report On Trip as available | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-131 | Unit/integration | advisories publish directly without documents, then disappear from active public notices when resolved | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-132 | Unit/integration | deactivating a transportation type preserves related records and hides its public routes | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-133 | Unit/integration | new foreign keys reject orphan records and audit decisions remain present | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-134 | Unit/integration | successful municipal mutations notify connected public maps and advisory views | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-135 | Unit/integration | API routes match their documented method, URL, ordering, and controller handler | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-136 | Unit/integration | guests cannot access commuter, driver, or administrator data | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-137 | Unit/integration | commuters cannot cross the driver or administrator access gates | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-138 | Unit/integration | pending drivers remain blocked from operational driver endpoints | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-139 | Unit/integration | approved drivers cannot access private commuter complaints or administration | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-140 | Unit/integration | suspended accounts lose access even with a signed session cookie | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-141 | Unit/integration | cross-origin writes are rejected before reaching feature handlers | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-142 | Unit/integration | public registration validation still runs without accessing the database | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-143 | Unit/integration | road previews and fare previews never broadcast saved transport changes | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-144 | Unit/integration | successful saved transport writes still notify open public views | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-145 | Unit/integration | failed writes do not announce a saved change | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-146 | Unit/integration | read-only methods never broadcast record mutations | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-147 | Unit/integration | duplicate detection normalizes case, punctuation and whitespace, and excludes the edited record | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-148 | Unit/integration | a nearby pin is a warning and empty coordinates are never treated as zero | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-149 | Unit/integration | similar names can warn even without coordinates | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-150 | Unit/integration | structured hours preserve days, 24-hour operation, and overnight closing | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-151 | Unit/integration | unverified records can omit a pin; partial coordinate pairs are rejected | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-152 | Unit/integration | optional legacy verification never requires evidence and cannot spoof reviewer identity | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-153 | Unit/integration | duplicate-check API is administrator-only and validates coordinates | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-154 | Unit/integration | create prevents exact duplicates and requires acknowledgement for nearby terminals | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-155 | Unit/integration | verified create stores schedule, a readable hours label, and the authenticated reviewer | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-156 | Unit/integration | invalid schedules and incomplete verification cannot be saved through the API | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-157 | Unit/integration | editing a terminal excludes itself and retains existing custom hours | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-158 | Unit/integration | frontend form retains legacy hours, handles JSON schedules, and emits paired coordinates without inventing verification | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-159 | Unit/integration | public APIs reject flagged records even when an advisory is marked verified | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-160 | Unit/integration | cleanup rolls back completely when validation or a later operation fails | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-161 | Unit/integration | cleanup removes confirmed fiction and duplicate fares while preserving accounts, genuine evidence and pending records | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-162 | Unit/integration | repeated cleanup preserves later municipal edits and never generates replacement records | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-163 | Unit/integration | new demo records cannot be submitted through administrator validators | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-164 | Unit/integration | retired generation commands exit before opening a database connection | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-165 | Unit/integration | OSM gaps are kept disconnected instead of being replaced by fictitious straight lines | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-166 | Unit/integration | a route tagged Naic but actually beginning in Trece cannot become a Naic-origin service | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-167 | Unit/integration | dataset validation rejects outside-Naic terminals and routes before any write | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-168 | Unit/integration | import creates linked drafts and unapproved mapped geometry, never fares, vehicle counts or verification | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-169 | Unit/integration | reimport is idempotent for terminals, routes, stops, source entries, proposals and missing-fare records | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-170 | Unit/integration | verified administrator pins and text are not overwritten by a matching later source | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-171 | Unit/integration | ambiguous research aliases preserve the existing identity and do not create a duplicate boarding facility | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-172 | Unit/integration | OSRM responses remain proposals with honest duration and credentials-free road geometry | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-173 | Unit/integration | ferry suggestions and stop orders inconsistent with a road trace are rejected or held | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-174 | Unit/integration | an unsuccessful explicit source refresh retains the checked research bundle | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-175 | Unit/integration | bulk review requires accuracy confirmation and rejects a changed record without writing | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-176 | Unit/integration | explicit bulk publication publishes dependencies, reuses route gates and preserves stop identities | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| SERVER-177 | Unit/integration | a later route publication failure rolls back terminal publication in the same batch | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-001 | Frontend unit | read-only road previews do not invalidate unsaved transport forms | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-002 | Frontend unit | Route presentation deduplicates safe sources and suppresses unapproved travel-time proposals | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-003 | Frontend unit | 1. Authentication & role-based landing resolution directs commuter, pending/approved driver, and admin accurately | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-004 | Frontend unit | 2. Guest access & protected routes hierarchy separates public routes from commuter, driver, and admin dashboards | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-005 | Frontend unit | 3. Terminal search, form normalization, schedule building, and marker projection handle verified & unverified terminals safely | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-006 | Frontend unit | 4. Route search & map projection suppresses unapproved draft geometry while projecting approved road segments and stops | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-007 | Frontend unit | 5. Fare calculation interface & formatting distinguishes verified fixed/range fares from unverified or unavailable fares | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-008 | Frontend unit | 6. Map fallback behavior & walking directions utilities validate coordinates, units, and OpenStreetMap fallback | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-009 | Frontend unit | 7. Driver availability reporting & summary states distinguish unreported availability from 0 currently available and positive counts | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-010 | Frontend unit | 8. Administrator CRUD operations and form validation normalize empty and numeric fields cleanly | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-011 | Frontend unit | 9. Commuter reports categories, status labels, and local MySQL date parsing preserve exact timestamps | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-012 | Frontend unit | 10. Loading, EmptyState, ErrorState, and ObstructionNotice UI components compile and render accessible markup | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-013 | Frontend unit | location paste preserves place coordinates over camera coordinates, rejects reversed pairs and handles malformed URLs | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-014 | Frontend unit | terminal markers tolerate transportation options loading after records | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-015 | Frontend unit | vehicle pin markup, directions profile switcher, and route preview/regenerate actions render cleanly | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| CLIENT-016 | Frontend unit | route selection round-trips stable IDs and paired coordinates through URLs and clears identity on edited text | Existing named regression assertions succeed | Runner reported pass | PASSED | — |
| GATE-001 | authorization | GET /notifications rejects guests | Named assertion succeeds | {"url":"/api/notifications","http":401} | PASSED | — |
| GATE-002 | authorization | PATCH /notifications/:id/read rejects guests | Named assertion succeeds | {"url":"/api/notifications/999999/read","http":401} | PASSED | — |
| GATE-003 | authorization | POST /notifications/read-all rejects guests | Named assertion succeeds | {"url":"/api/notifications/read-all","http":401} | PASSED | — |
| GATE-004 | authorization | GET /commuter/profile rejects guests | Named assertion succeeds | {"url":"/api/commuter/profile","http":401} | PASSED | — |
| GATE-005 | authorization | PATCH /commuter/profile rejects guests | Named assertion succeeds | {"url":"/api/commuter/profile","http":401} | PASSED | — |
| GATE-006 | authorization | GET /commuter/reports rejects guests | Named assertion succeeds | {"url":"/api/commuter/reports","http":401} | PASSED | — |
| GATE-007 | authorization | POST /commuter/reports rejects guests | Named assertion succeeds | {"url":"/api/commuter/reports","http":401} | PASSED | — |
| GATE-008 | authorization | GET /commuter/reports/:id rejects guests | Named assertion succeeds | {"url":"/api/commuter/reports/999999","http":401} | PASSED | — |
| GATE-009 | authorization | POST /commuter/reports/:id/responses rejects guests | Named assertion succeeds | {"url":"/api/commuter/reports/999999/responses","http":401} | PASSED | — |
| GATE-010 | authorization | GET /commuter/reports/:id/evidence/:fileId rejects guests | Named assertion succeeds | {"url":"/api/commuter/reports/999999/evidence/999999","http":401} | PASSED | — |
| GATE-011 | authorization | GET /driver/profile rejects guests | Named assertion succeeds | {"url":"/api/driver/profile","http":401} | PASSED | — |
| GATE-012 | authorization | PATCH /driver/profile rejects guests | Named assertion succeeds | {"url":"/api/driver/profile","http":401} | PASSED | — |
| GATE-013 | authorization | GET /driver/dashboard rejects guests | Named assertion succeeds | {"url":"/api/driver/dashboard","http":401} | PASSED | — |
| GATE-014 | authorization | GET /driver/assignments rejects guests | Named assertion succeeds | {"url":"/api/driver/assignments","http":401} | PASSED | — |
| GATE-015 | authorization | GET /driver/vehicles rejects guests | Named assertion succeeds | {"url":"/api/driver/vehicles","http":401} | PASSED | — |
| GATE-016 | authorization | PATCH /driver/vehicles/:id rejects guests | Named assertion succeeds | {"url":"/api/driver/vehicles/999999","http":401} | PASSED | — |
| GATE-017 | authorization | GET /driver/availability rejects guests | Named assertion succeeds | {"url":"/api/driver/availability","http":401} | PASSED | — |
| GATE-018 | authorization | POST /driver/availability rejects guests | Named assertion succeeds | {"url":"/api/driver/availability","http":401} | PASSED | — |
| GATE-019 | authorization | GET /driver/update-requests rejects guests | Named assertion succeeds | {"url":"/api/driver/update-requests","http":401} | PASSED | — |
| GATE-020 | authorization | POST /driver/update-requests rejects guests | Named assertion succeeds | {"url":"/api/driver/update-requests","http":401} | PASSED | — |
| GATE-021 | authorization | GET /driver/options rejects guests | Named assertion succeeds | {"url":"/api/driver/options","http":401} | PASSED | — |
| GATE-022 | authorization | GET /admin/dashboard rejects guests | Named assertion succeeds | {"url":"/api/admin/dashboard","http":401} | PASSED | — |
| GATE-023 | authorization | GET /admin/options rejects guests | Named assertion succeeds | {"url":"/api/admin/options","http":401} | PASSED | — |
| GATE-024 | authorization | GET /admin/transportation-types rejects guests | Named assertion succeeds | {"url":"/api/admin/transportation-types","http":401} | PASSED | — |
| GATE-025 | authorization | POST /admin/transportation-types rejects guests | Named assertion succeeds | {"url":"/api/admin/transportation-types","http":401} | PASSED | — |
| GATE-026 | authorization | PUT /admin/transportation-types/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/transportation-types/999999","http":401} | PASSED | — |
| GATE-027 | authorization | GET /admin/locations/search rejects guests | Named assertion succeeds | {"url":"/api/admin/locations/search","http":401} | PASSED | — |
| GATE-028 | authorization | GET /admin/locations/destinations rejects guests | Named assertion succeeds | {"url":"/api/admin/locations/destinations","http":401} | PASSED | — |
| GATE-029 | authorization | GET /admin/locations/reverse rejects guests | Named assertion succeeds | {"url":"/api/admin/locations/reverse","http":401} | PASSED | — |
| GATE-030 | authorization | GET /admin/research/completeness rejects guests | Named assertion succeeds | {"url":"/api/admin/research/completeness","http":401} | PASSED | — |
| GATE-031 | authorization | GET /admin/research/completion rejects guests | Named assertion succeeds | {"url":"/api/admin/research/completion","http":401} | PASSED | — |
| GATE-032 | authorization | POST /admin/research/completion/run rejects guests | Named assertion succeeds | {"url":"/api/admin/research/completion/run","http":401} | PASSED | — |
| GATE-033 | authorization | POST /admin/research/completion/review rejects guests | Named assertion succeeds | {"url":"/api/admin/research/completion/review","http":401} | PASSED | — |
| GATE-034 | authorization | POST /admin/research/run rejects guests | Named assertion succeeds | {"url":"/api/admin/research/run","http":401} | PASSED | — |
| GATE-035 | authorization | GET /admin/research/runs/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/research/runs/999999","http":401} | PASSED | — |
| GATE-036 | authorization | GET /admin/research/queue rejects guests | Named assertion succeeds | {"url":"/api/admin/research/queue","http":401} | PASSED | — |
| GATE-037 | authorization | POST /admin/research/review rejects guests | Named assertion succeeds | {"url":"/api/admin/research/review","http":401} | PASSED | — |
| GATE-038 | authorization | GET /admin/research/autofill rejects guests | Named assertion succeeds | {"url":"/api/admin/research/autofill","http":401} | PASSED | — |
| GATE-039 | authorization | GET /admin/research/route-autofill rejects guests | Named assertion succeeds | {"url":"/api/admin/research/route-autofill","http":401} | PASSED | — |
| GATE-040 | authorization | POST /admin/research/sources rejects guests | Named assertion succeeds | {"url":"/api/admin/research/sources","http":401} | PASSED | — |
| GATE-041 | authorization | POST /admin/research/pdf-extract rejects guests | Named assertion succeeds | {"url":"/api/admin/research/pdf-extract","http":401} | PASSED | — |
| GATE-042 | authorization | POST /admin/research/pdf-draft-rule rejects guests | Named assertion succeeds | {"url":"/api/admin/research/pdf-draft-rule","http":401} | PASSED | — |
| GATE-043 | authorization | PUT /admin/research/rules/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/research/rules/999999","http":401} | PASSED | — |
| GATE-044 | authorization | POST /admin/research/fare-links rejects guests | Named assertion succeeds | {"url":"/api/admin/research/fare-links","http":401} | PASSED | — |
| GATE-045 | authorization | GET /admin/operators rejects guests | Named assertion succeeds | {"url":"/api/admin/operators","http":401} | PASSED | — |
| GATE-046 | authorization | POST /admin/operators rejects guests | Named assertion succeeds | {"url":"/api/admin/operators","http":401} | PASSED | — |
| GATE-047 | authorization | PUT /admin/operators/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/operators/999999","http":401} | PASSED | — |
| GATE-048 | authorization | GET /admin/terminals rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals","http":401} | PASSED | — |
| GATE-049 | authorization | POST /admin/terminals/import-research rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals/import-research","http":401} | PASSED | — |
| GATE-050 | authorization | GET /admin/terminals/validate-coordinates rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals/validate-coordinates","http":401} | PASSED | — |
| GATE-051 | authorization | POST /admin/terminals/publish-eligible rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals/publish-eligible","http":401} | PASSED | — |
| GATE-052 | authorization | POST /admin/terminals/synchronize rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals/synchronize","http":401} | PASSED | — |
| GATE-053 | authorization | GET /admin/terminals/duplicates rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals/duplicates","http":401} | PASSED | — |
| GATE-054 | authorization | POST /admin/terminals rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals","http":401} | PASSED | — |
| GATE-055 | authorization | PUT /admin/terminals/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals/999999","http":401} | PASSED | — |
| GATE-056 | authorization | DELETE /admin/terminals/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals/999999","http":401} | PASSED | — |
| GATE-057 | authorization | PATCH /admin/terminals/:id/status rejects guests | Named assertion succeeds | {"url":"/api/admin/terminals/999999/status","http":401} | PASSED | — |
| GATE-058 | authorization | POST /admin/routes/road-preview rejects guests | Named assertion succeeds | {"url":"/api/admin/routes/road-preview","http":401} | PASSED | — |
| GATE-059 | authorization | GET /admin/routes rejects guests | Named assertion succeeds | {"url":"/api/admin/routes","http":401} | PASSED | — |
| GATE-060 | authorization | GET /admin/routes/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/routes/999999","http":401} | PASSED | — |
| GATE-061 | authorization | POST /admin/routes rejects guests | Named assertion succeeds | {"url":"/api/admin/routes","http":401} | PASSED | — |
| GATE-062 | authorization | PUT /admin/routes/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/routes/999999","http":401} | PASSED | — |
| GATE-063 | authorization | DELETE /admin/routes/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/routes/999999","http":401} | PASSED | — |
| GATE-064 | authorization | PATCH /admin/routes/:id/status rejects guests | Named assertion succeeds | {"url":"/api/admin/routes/999999/status","http":401} | PASSED | — |
| GATE-065 | authorization | GET /admin/fares rejects guests | Named assertion succeeds | {"url":"/api/admin/fares","http":401} | PASSED | — |
| GATE-066 | authorization | POST /admin/fares/preview rejects guests | Named assertion succeeds | {"url":"/api/admin/fares/preview","http":401} | PASSED | — |
| GATE-067 | authorization | POST /admin/fares rejects guests | Named assertion succeeds | {"url":"/api/admin/fares","http":401} | PASSED | — |
| GATE-068 | authorization | PUT /admin/fares/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/fares/999999","http":401} | PASSED | — |
| GATE-069 | authorization | GET /admin/vehicles rejects guests | Named assertion succeeds | {"url":"/api/admin/vehicles","http":401} | PASSED | — |
| GATE-070 | authorization | POST /admin/vehicles rejects guests | Named assertion succeeds | {"url":"/api/admin/vehicles","http":401} | PASSED | — |
| GATE-071 | authorization | PUT /admin/vehicles/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/vehicles/999999","http":401} | PASSED | — |
| GATE-072 | authorization | PATCH /admin/vehicles/:id/status rejects guests | Named assertion succeeds | {"url":"/api/admin/vehicles/999999/status","http":401} | PASSED | — |
| GATE-073 | authorization | GET /admin/vehicles/:id/availability rejects guests | Named assertion succeeds | {"url":"/api/admin/vehicles/999999/availability","http":401} | PASSED | — |
| GATE-074 | authorization | GET /admin/assignments rejects guests | Named assertion succeeds | {"url":"/api/admin/assignments","http":401} | PASSED | — |
| GATE-075 | authorization | POST /admin/assignments rejects guests | Named assertion succeeds | {"url":"/api/admin/assignments","http":401} | PASSED | — |
| GATE-076 | authorization | PATCH /admin/assignments/:id/end rejects guests | Named assertion succeeds | {"url":"/api/admin/assignments/999999/end","http":401} | PASSED | — |
| GATE-077 | authorization | GET /admin/drivers rejects guests | Named assertion succeeds | {"url":"/api/admin/drivers","http":401} | PASSED | — |
| GATE-078 | authorization | POST /admin/drivers rejects guests | Named assertion succeeds | {"url":"/api/admin/drivers","http":401} | PASSED | — |
| GATE-079 | authorization | PUT /admin/drivers/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/drivers/999999","http":401} | PASSED | — |
| GATE-080 | authorization | POST /admin/drivers/:id/approve rejects guests | Named assertion succeeds | {"url":"/api/admin/drivers/999999/approve","http":401} | PASSED | — |
| GATE-081 | authorization | POST /admin/drivers/:id/reject rejects guests | Named assertion succeeds | {"url":"/api/admin/drivers/999999/reject","http":401} | PASSED | — |
| GATE-082 | authorization | GET /admin/users rejects guests | Named assertion succeeds | {"url":"/api/admin/users","http":401} | PASSED | — |
| GATE-083 | authorization | PATCH /admin/users/:id/status rejects guests | Named assertion succeeds | {"url":"/api/admin/users/999999/status","http":401} | PASSED | — |
| GATE-084 | authorization | GET /admin/update-requests rejects guests | Named assertion succeeds | {"url":"/api/admin/update-requests","http":401} | PASSED | — |
| GATE-085 | authorization | PATCH /admin/update-requests/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/update-requests/999999","http":401} | PASSED | — |
| GATE-086 | authorization | GET /admin/reports rejects guests | Named assertion succeeds | {"url":"/api/admin/reports","http":401} | PASSED | — |
| GATE-087 | authorization | GET /admin/reports/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/reports/999999","http":401} | PASSED | — |
| GATE-088 | authorization | PATCH /admin/reports/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/reports/999999","http":401} | PASSED | — |
| GATE-089 | authorization | GET /admin/reports/:id/evidence/:fileId rejects guests | Named assertion succeeds | {"url":"/api/admin/reports/999999/evidence/999999","http":401} | PASSED | — |
| GATE-090 | authorization | GET /admin/obstructions rejects guests | Named assertion succeeds | {"url":"/api/admin/obstructions","http":401} | PASSED | — |
| GATE-091 | authorization | POST /admin/obstructions rejects guests | Named assertion succeeds | {"url":"/api/admin/obstructions","http":401} | PASSED | — |
| GATE-092 | authorization | PUT /admin/obstructions/:id rejects guests | Named assertion succeeds | {"url":"/api/admin/obstructions/999999","http":401} | PASSED | — |
| GATE-093 | authorization | PATCH /admin/obstructions/:id/resolve rejects guests | Named assertion succeeds | {"url":"/api/admin/obstructions/999999/resolve","http":401} | PASSED | — |
| GATE-094 | authorization | GET /admin/analytics rejects guests | Named assertion succeeds | {"url":"/api/admin/analytics","http":401} | PASSED | — |
| GATE-095 | authorization | GET /admin/analytics/:type rejects guests | Named assertion succeeds | {"url":"/api/admin/analytics/terminals","http":401} | PASSED | — |
| GATE-096 | authorization | GET /admin/audit-logs rejects guests | Named assertion succeeds | {"url":"/api/admin/audit-logs","http":401} | PASSED | — |
| ROLE-097 | authorization | GET /admin/dashboard rejects commuters | Named assertion succeeds | {"url":"/api/admin/dashboard","http":403} | PASSED | — |
| ROLE-098 | authorization | GET /admin/options rejects commuters | Named assertion succeeds | {"url":"/api/admin/options","http":403} | PASSED | — |
| ROLE-099 | authorization | GET /admin/transportation-types rejects commuters | Named assertion succeeds | {"url":"/api/admin/transportation-types","http":403} | PASSED | — |
| ROLE-100 | authorization | POST /admin/transportation-types rejects commuters | Named assertion succeeds | {"url":"/api/admin/transportation-types","http":403} | PASSED | — |
| ROLE-101 | authorization | PUT /admin/transportation-types/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/transportation-types/999999","http":403} | PASSED | — |
| ROLE-102 | authorization | GET /admin/locations/search rejects commuters | Named assertion succeeds | {"url":"/api/admin/locations/search","http":403} | PASSED | — |
| ROLE-103 | authorization | GET /admin/locations/destinations rejects commuters | Named assertion succeeds | {"url":"/api/admin/locations/destinations","http":403} | PASSED | — |
| ROLE-104 | authorization | GET /admin/locations/reverse rejects commuters | Named assertion succeeds | {"url":"/api/admin/locations/reverse","http":403} | PASSED | — |
| ROLE-105 | authorization | GET /admin/research/completeness rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/completeness","http":403} | PASSED | — |
| ROLE-106 | authorization | GET /admin/research/completion rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/completion","http":403} | PASSED | — |
| ROLE-107 | authorization | POST /admin/research/completion/run rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/completion/run","http":403} | PASSED | — |
| ROLE-108 | authorization | POST /admin/research/completion/review rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/completion/review","http":403} | PASSED | — |
| ROLE-109 | authorization | POST /admin/research/run rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/run","http":403} | PASSED | — |
| ROLE-110 | authorization | GET /admin/research/runs/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/runs/999999","http":403} | PASSED | — |
| ROLE-111 | authorization | GET /admin/research/queue rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/queue","http":403} | PASSED | — |
| ROLE-112 | authorization | POST /admin/research/review rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/review","http":403} | PASSED | — |
| ROLE-113 | authorization | GET /admin/research/autofill rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/autofill","http":403} | PASSED | — |
| ROLE-114 | authorization | GET /admin/research/route-autofill rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/route-autofill","http":403} | PASSED | — |
| ROLE-115 | authorization | POST /admin/research/sources rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/sources","http":403} | PASSED | — |
| ROLE-116 | authorization | POST /admin/research/pdf-extract rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/pdf-extract","http":403} | PASSED | — |
| ROLE-117 | authorization | POST /admin/research/pdf-draft-rule rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/pdf-draft-rule","http":403} | PASSED | — |
| ROLE-118 | authorization | PUT /admin/research/rules/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/rules/999999","http":403} | PASSED | — |
| ROLE-119 | authorization | POST /admin/research/fare-links rejects commuters | Named assertion succeeds | {"url":"/api/admin/research/fare-links","http":403} | PASSED | — |
| ROLE-120 | authorization | GET /admin/operators rejects commuters | Named assertion succeeds | {"url":"/api/admin/operators","http":403} | PASSED | — |
| ROLE-121 | authorization | POST /admin/operators rejects commuters | Named assertion succeeds | {"url":"/api/admin/operators","http":403} | PASSED | — |
| ROLE-122 | authorization | PUT /admin/operators/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/operators/999999","http":403} | PASSED | — |
| ROLE-123 | authorization | GET /admin/terminals rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals","http":403} | PASSED | — |
| ROLE-124 | authorization | POST /admin/terminals/import-research rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals/import-research","http":403} | PASSED | — |
| ROLE-125 | authorization | GET /admin/terminals/validate-coordinates rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals/validate-coordinates","http":403} | PASSED | — |
| ROLE-126 | authorization | POST /admin/terminals/publish-eligible rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals/publish-eligible","http":403} | PASSED | — |
| ROLE-127 | authorization | POST /admin/terminals/synchronize rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals/synchronize","http":403} | PASSED | — |
| ROLE-128 | authorization | GET /admin/terminals/duplicates rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals/duplicates","http":403} | PASSED | — |
| ROLE-129 | authorization | POST /admin/terminals rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals","http":403} | PASSED | — |
| ROLE-130 | authorization | PUT /admin/terminals/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals/999999","http":403} | PASSED | — |
| ROLE-131 | authorization | DELETE /admin/terminals/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals/999999","http":403} | PASSED | — |
| ROLE-132 | authorization | PATCH /admin/terminals/:id/status rejects commuters | Named assertion succeeds | {"url":"/api/admin/terminals/999999/status","http":403} | PASSED | — |
| ROLE-133 | authorization | POST /admin/routes/road-preview rejects commuters | Named assertion succeeds | {"url":"/api/admin/routes/road-preview","http":403} | PASSED | — |
| ROLE-134 | authorization | GET /admin/routes rejects commuters | Named assertion succeeds | {"url":"/api/admin/routes","http":403} | PASSED | — |
| ROLE-135 | authorization | GET /admin/routes/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/routes/999999","http":403} | PASSED | — |
| ROLE-136 | authorization | POST /admin/routes rejects commuters | Named assertion succeeds | {"url":"/api/admin/routes","http":403} | PASSED | — |
| ROLE-137 | authorization | PUT /admin/routes/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/routes/999999","http":403} | PASSED | — |
| ROLE-138 | authorization | DELETE /admin/routes/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/routes/999999","http":403} | PASSED | — |
| ROLE-139 | authorization | PATCH /admin/routes/:id/status rejects commuters | Named assertion succeeds | {"url":"/api/admin/routes/999999/status","http":403} | PASSED | — |
| ROLE-140 | authorization | GET /admin/fares rejects commuters | Named assertion succeeds | {"url":"/api/admin/fares","http":403} | PASSED | — |
| ROLE-141 | authorization | POST /admin/fares/preview rejects commuters | Named assertion succeeds | {"url":"/api/admin/fares/preview","http":403} | PASSED | — |
| ROLE-142 | authorization | POST /admin/fares rejects commuters | Named assertion succeeds | {"url":"/api/admin/fares","http":403} | PASSED | — |
| ROLE-143 | authorization | PUT /admin/fares/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/fares/999999","http":403} | PASSED | — |
| ROLE-144 | authorization | GET /admin/vehicles rejects commuters | Named assertion succeeds | {"url":"/api/admin/vehicles","http":403} | PASSED | — |
| ROLE-145 | authorization | POST /admin/vehicles rejects commuters | Named assertion succeeds | {"url":"/api/admin/vehicles","http":403} | PASSED | — |
| ROLE-146 | authorization | PUT /admin/vehicles/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/vehicles/999999","http":403} | PASSED | — |
| ROLE-147 | authorization | PATCH /admin/vehicles/:id/status rejects commuters | Named assertion succeeds | {"url":"/api/admin/vehicles/999999/status","http":403} | PASSED | — |
| ROLE-148 | authorization | GET /admin/vehicles/:id/availability rejects commuters | Named assertion succeeds | {"url":"/api/admin/vehicles/999999/availability","http":403} | PASSED | — |
| ROLE-149 | authorization | GET /admin/assignments rejects commuters | Named assertion succeeds | {"url":"/api/admin/assignments","http":403} | PASSED | — |
| ROLE-150 | authorization | POST /admin/assignments rejects commuters | Named assertion succeeds | {"url":"/api/admin/assignments","http":403} | PASSED | — |
| ROLE-151 | authorization | PATCH /admin/assignments/:id/end rejects commuters | Named assertion succeeds | {"url":"/api/admin/assignments/999999/end","http":403} | PASSED | — |
| ROLE-152 | authorization | GET /admin/drivers rejects commuters | Named assertion succeeds | {"url":"/api/admin/drivers","http":403} | PASSED | — |
| ROLE-153 | authorization | POST /admin/drivers rejects commuters | Named assertion succeeds | {"url":"/api/admin/drivers","http":403} | PASSED | — |
| ROLE-154 | authorization | PUT /admin/drivers/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/drivers/999999","http":403} | PASSED | — |
| ROLE-155 | authorization | POST /admin/drivers/:id/approve rejects commuters | Named assertion succeeds | {"url":"/api/admin/drivers/999999/approve","http":403} | PASSED | — |
| ROLE-156 | authorization | POST /admin/drivers/:id/reject rejects commuters | Named assertion succeeds | {"url":"/api/admin/drivers/999999/reject","http":403} | PASSED | — |
| ROLE-157 | authorization | GET /admin/users rejects commuters | Named assertion succeeds | {"url":"/api/admin/users","http":403} | PASSED | — |
| ROLE-158 | authorization | PATCH /admin/users/:id/status rejects commuters | Named assertion succeeds | {"url":"/api/admin/users/999999/status","http":403} | PASSED | — |
| ROLE-159 | authorization | GET /admin/update-requests rejects commuters | Named assertion succeeds | {"url":"/api/admin/update-requests","http":403} | PASSED | — |
| ROLE-160 | authorization | PATCH /admin/update-requests/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/update-requests/999999","http":403} | PASSED | — |
| ROLE-161 | authorization | GET /admin/reports rejects commuters | Named assertion succeeds | {"url":"/api/admin/reports","http":403} | PASSED | — |
| ROLE-162 | authorization | GET /admin/reports/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/reports/999999","http":403} | PASSED | — |
| ROLE-163 | authorization | PATCH /admin/reports/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/reports/999999","http":403} | PASSED | — |
| ROLE-164 | authorization | GET /admin/reports/:id/evidence/:fileId rejects commuters | Named assertion succeeds | {"url":"/api/admin/reports/999999/evidence/999999","http":403} | PASSED | — |
| ROLE-165 | authorization | GET /admin/obstructions rejects commuters | Named assertion succeeds | {"url":"/api/admin/obstructions","http":403} | PASSED | — |
| ROLE-166 | authorization | POST /admin/obstructions rejects commuters | Named assertion succeeds | {"url":"/api/admin/obstructions","http":403} | PASSED | — |
| ROLE-167 | authorization | PUT /admin/obstructions/:id rejects commuters | Named assertion succeeds | {"url":"/api/admin/obstructions/999999","http":403} | PASSED | — |
| ROLE-168 | authorization | PATCH /admin/obstructions/:id/resolve rejects commuters | Named assertion succeeds | {"url":"/api/admin/obstructions/999999/resolve","http":403} | PASSED | — |
| ROLE-169 | authorization | GET /admin/analytics rejects commuters | Named assertion succeeds | {"url":"/api/admin/analytics","http":403} | PASSED | — |
| ROLE-170 | authorization | GET /admin/analytics/:type rejects commuters | Named assertion succeeds | {"url":"/api/admin/analytics/terminals","http":403} | PASSED | — |
| ROLE-171 | authorization | GET /admin/audit-logs rejects commuters | Named assertion succeeds | {"url":"/api/admin/audit-logs","http":403} | PASSED | — |
| GET-172 | API | Successful GET /health | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-173 | API | Successful GET /overview | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-174 | API | Successful GET /places | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-175 | API | Successful GET /vehicle-types | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-176 | API | Successful GET /terminals | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-177 | API | Successful GET /terminals/19 | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-178 | API | Successful GET /routes | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-179 | API | Successful GET /routes/11 | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-180 | API | Successful GET /routes/11/alternatives | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-181 | API | Successful GET /fares | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-182 | API | Successful GET /availability | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-183 | API | Successful GET /road-obstructions | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-184 | API | Successful GET /fare-quote?routes=11 | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-185 | API | Successful GET /auth/me | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-186 | API | Successful GET /commuter/profile | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-187 | API | Successful GET /commuter/reports | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-188 | API | Successful GET /notifications | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-189 | API | Successful GET /admin/dashboard | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-190 | API | Successful GET /admin/options | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-191 | API | Successful GET /admin/transportation-types | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-192 | API | Successful GET /admin/research/completeness | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-193 | API | Successful GET /admin/research/completion | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-194 | API | Successful GET /admin/research/queue | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-195 | API | Successful GET /admin/operators | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-196 | API | Successful GET /admin/terminals | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-197 | API | Successful GET /admin/terminals/validate-coordinates | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-198 | API | Successful GET /admin/terminals/duplicates?name=Saulog | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-199 | API | Successful GET /admin/routes | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-200 | API | Successful GET /admin/routes/11 | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-201 | API | Successful GET /admin/fares | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-202 | API | Successful GET /admin/vehicles | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-203 | API | Successful GET /admin/assignments | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-204 | API | Successful GET /admin/drivers | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-205 | API | Successful GET /admin/users | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-206 | API | Successful GET /admin/update-requests | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-207 | API | Successful GET /admin/reports | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-208 | API | Successful GET /admin/obstructions | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-209 | API | Successful GET /admin/analytics | Named assertion succeeds | {"http":200} | PASSED | — |
| GET-210 | API | Successful GET /admin/audit-logs | Named assertion succeeds | {"http":200} | PASSED | — |
| CSV-terminals | analytics | CSV export terminals | Named assertion succeeds | {"http":200,"bytes":3025} | PASSED | — |
| CSV-routes | analytics | CSV export routes | Named assertion succeeds | {"http":200,"bytes":1678} | PASSED | — |
| CSV-categories | analytics | CSV export categories | Named assertion succeeds | {"http":200,"bytes":260} | PASSED | — |
| CSV-driver_registrations | analytics | CSV export driver_registrations | Named assertion succeeds | {"http":200,"bytes":140} | PASSED | — |
| CSV-availability | analytics | CSV export availability | Named assertion succeeds | {"http":200,"bytes":152} | PASSED | — |
| CSV-fare_changes | analytics | CSV export fare_changes | Named assertion succeeds | {"http":200,"bytes":1336} | PASSED | — |
| CSV-complaints | analytics | CSV export complaints | Named assertion succeeds | {"http":200,"bytes":159} | PASSED | — |
| CSV-obstructions | analytics | CSV export obstructions | Named assertion succeeds | {"http":200,"bytes":336} | PASSED | — |
| INPUT-211 | validation | Reject invalid GET /routes?fromLat=999&fromLng=120 | Named assertion succeeds | {"http":400} | PASSED | — |
| INPUT-212 | validation | Reject invalid GET /routes?fromTerminalId=-1 | Named assertion succeeds | {"http":400} | PASSED | — |
| INPUT-213 | validation | Reject invalid GET /routes?type=spaceship | Named assertion succeeds | {"http":400} | PASSED | — |
| INPUT-214 | validation | Reject invalid GET /routes/abc | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-215 | validation | Reject invalid GET /terminals/999999 | Named assertion succeeds | {"http":404} | PASSED | — |
| INPUT-216 | validation | Reject invalid POST /journeys/directions | Named assertion succeeds | {"http":400} | PASSED | — |
| INPUT-217 | validation | Reject invalid POST /terminals/19/directions | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-218 | validation | Reject invalid POST /auth/login | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-219 | validation | Reject invalid POST /auth/reset-password | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-220 | validation | Reject invalid POST /auth/verify-email | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-221 | validation | Reject invalid POST /admin/terminals | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-222 | validation | Reject invalid POST /admin/routes | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-223 | validation | Reject invalid POST /admin/fares | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-224 | validation | Reject invalid POST /admin/vehicles | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-225 | validation | Reject invalid POST /admin/assignments | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-226 | validation | Reject invalid POST /admin/drivers | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-227 | validation | Reject invalid POST /admin/obstructions | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-228 | validation | Reject invalid PATCH /admin/users/999999/status | Named assertion succeeds | {"http":422} | PASSED | — |
| INPUT-229 | validation | Reject invalid PATCH /admin/terminals/19/status | Named assertion succeeds | {"http":400} | PASSED | — |
| INPUT-230 | validation | Reject invalid POST /admin/routes/road-preview | Named assertion succeeds | {"http":400} | PASSED | — |
| SEC-01 | authentication | Captured session rejected after logout | Named assertion succeeds | Captured pre-logout cookie still accepted: HTTP 200 | FAILED | HIGH |
| SEC-02 | authentication | Existing sessions revoked after password change | Named assertion succeeds | Pre-change cookie still accepted: HTTP 200 | FAILED | HIGH |
| SEC-03 | authentication | Existing sessions revoked after password reset | Named assertion succeeds | Pre-reset cookie still accepted: HTTP 200 | FAILED | HIGH |
| SEC-04 | authentication | A one-time reset token cannot succeed concurrently twice | Named assertion succeeds | Same reset token accepted concurrently: 200,200 | FAILED | HIGH |
| SEC-05 | authentication | Passwords differing after byte 72 do not authenticate as identical | Named assertion succeeds | Different password suffix accepted: HTTP 200 (same 72-byte prefix) | FAILED | MEDIUM |
| SEC-06 | authentication | Registration and login accept the same password length range | Named assertion succeeds | 201-character password registered; login returns 422 | FAILED | MEDIUM |
| SEC-07 | CSRF | Foreign Origin rejected on a cookie-authenticated write | Named assertion succeeds | 403 | PASSED | — |
| SEC-08 | SQL injection | SQL injection payload does not bypass authentication | Named assertion succeeds | 401 | PASSED | — |
| SEC-09 | SQL injection | Search and sort SQL injection payloads remain inert | Named assertion succeeds | Both HTTP 200; no SQL errors or authentication bypass | PASSED | — |
| SEC-10 | authorization | Public registration cannot assign admin role | Named assertion succeeds | commuter | PASSED | — |
| SEC-11 | privacy | Public API payloads exclude password hashes and contact numbers | Named assertion succeeds | Four public endpoint payloads checked | PASSED | — |
| SEC-12 | headers | Authentication JSON carries no-store cache protection | Named assertion succeeds | Successful login response omits Cache-Control: no-store; status 200 | FAILED | MEDIUM |
| DATA-01 | availability | Future assignments do not grant current vehicle access | Named assertion succeeds | Future assignment grants current availability write: HTTP 201 | FAILED | HIGH |
| DATA-02 | analytics | Invalid calendar dates produce validation errors | Named assertion succeeds | Invalid dates accepted as 200 | FAILED | MEDIUM |
| DATA-03 | maps | Malformed persisted path yields a controlled client-safe response | Named assertion succeeds | One malformed route path breaks all route searches: HTTP 500 | FAILED | HIGH |
| DATA-04 | database | Invalid geometry elements rejected by the database shape contract | Named assertion succeeds | Database accepted route_paths.segments array containing null | FAILED | MEDIUM |
| INPUT-PAGE | validation | Extreme pagination rejected without an internal server error | Named assertion succeeds | Extreme page returns HTTP 500 | FAILED | MEDIUM |
| TYPE-CREATE | admin | Offered add-type operation has a valid supported name | Named assertion succeeds | All supported add-type names rejected: 409,409,409 | FAILED | LOW |
| TYPE-SCOPE | admin | Unsupported transportation type rejected | Named assertion succeeds | 400 | PASSED | — |
| EXPIRED-ASSIGNMENT | availability | Expired assignments do not authorize availability updates | Named assertion succeeds | Expired assignment accepted availability: HTTP 201 | FAILED | HIGH |
| EMAIL-OLD-TOKEN | authentication | Changing driver email invalidates old email-verification links | Named assertion succeeds | Link issued to old address verifies changed address: HTTP 200 | FAILED | MEDIUM |
| PUBLIC-SUSPENDED | availability | Suspending a driver removes their terminal availability | Named assertion succeeds | Suspended driver still contributes fresh terminal availability despite ended assignments | FAILED | MEDIUM |
| PROFILE-SUSPENDED | authorization | Suspended driver cannot update a profile or inject a role | Named assertion succeeds | 401 | PASSED | — |
| OUTAGE-1 | backend | /api/health under database outage | Named assertion succeeds | {"http":503,"message":"Database unavailable"} | PASSED | — |
| OUTAGE-2 | backend | /api/overview under database outage | Named assertion succeeds | {"http":503,"message":"The database is unavailable. Please make sure MySQL is running."} | PASSED | — |
| OUTAGE-3 | backend | /api/terminals under database outage | Named assertion succeeds | {"http":503,"message":"The database is unavailable. Please make sure MySQL is running."} | PASSED | — |
| OUTAGE-4 | backend | /api/routes under database outage | Named assertion succeeds | {"http":503,"message":"The database is unavailable. Please make sure MySQL is running."} | PASSED | — |
| OUTAGE-5 | backend | /api/places under database outage | Named assertion succeeds | {"http":503,"message":"The database is unavailable. Please make sure MySQL is running."} | PASSED | — |
| OUTAGE-6 | backend | /api/fares under database outage | Named assertion succeeds | {"http":503,"message":"The database is unavailable. Please make sure MySQL is running."} | PASSED | — |
| OUTAGE-7 | backend | /api/availability under database outage | Named assertion succeeds | {"http":503,"message":"The database is unavailable. Please make sure MySQL is running."} | PASSED | — |
| ERROR-JSON | validation | Malformed JSON returns 400 | Named assertion succeeds | 400 | PASSED | — |
| ERROR-404 | backend | Unknown API endpoint returns JSON 404 | Named assertion succeeds | 404 | PASSED | — |
| ROUTE-19 | routing | Saved route 19 searchable by endpoint IDs | Named assertion succeeds | {"direct":[19,15],"connections":[]} | PASSED | — |
| REVERSE-19 | routing | Reverse respects bidirectional flag for route 19 | Named assertion succeeds | {"bidirectional":true,"reverseFound":true} | PASSED | — |
| ROUTE-11 | routing | Saved route 11 searchable by endpoint IDs | Named assertion succeeds | {"direct":[11],"connections":[]} | PASSED | — |
| REVERSE-11 | routing | Reverse respects bidirectional flag for route 11 | Named assertion succeeds | {"bidirectional":false,"reverseFound":false} | PASSED | — |
| ROUTE-14 | routing | Saved route 14 searchable by endpoint IDs | Named assertion succeeds | {"direct":[14],"connections":[[19,16]]} | PASSED | — |
| REVERSE-14 | routing | Reverse respects bidirectional flag for route 14 | Named assertion succeeds | {"bidirectional":false,"reverseFound":false} | PASSED | — |
| ROUTE-13 | routing | Saved route 13 searchable by endpoint IDs | Named assertion succeeds | {"direct":[13],"connections":[]} | PASSED | — |
| REVERSE-13 | routing | Reverse respects bidirectional flag for route 13 | Named assertion succeeds | {"bidirectional":false,"reverseFound":false} | PASSED | — |
| ROUTE-12 | routing | Saved route 12 searchable by endpoint IDs | Named assertion succeeds | {"direct":[12],"connections":[]} | PASSED | — |
| REVERSE-12 | routing | Reverse respects bidirectional flag for route 12 | Named assertion succeeds | {"bidirectional":false,"reverseFound":false} | PASSED | — |
| ROUTE-16 | routing | Saved route 16 searchable by endpoint IDs | Named assertion succeeds | {"direct":[16],"connections":[]} | PASSED | — |
| REVERSE-16 | routing | Reverse respects bidirectional flag for route 16 | Named assertion succeeds | {"bidirectional":false,"reverseFound":false} | PASSED | — |
| ROUTE-15 | routing | Saved route 15 searchable by endpoint IDs | Named assertion succeeds | {"direct":[15,19],"connections":[]} | PASSED | — |
| REVERSE-15 | routing | Reverse respects bidirectional flag for route 15 | Named assertion succeeds | {"bidirectional":false,"reverseFound":false} | PASSED | — |
| ROUTE-18 | routing | Saved route 18 searchable by endpoint IDs | Named assertion succeeds | {"direct":[18,18],"connections":[[19,15]]} | PASSED | — |
| REVERSE-18 | routing | Reverse respects bidirectional flag for route 18 | Named assertion succeeds | {"bidirectional":true,"reverseFound":true} | PASSED | — |
| ROUTE-17 | routing | Saved route 17 searchable by endpoint IDs | Named assertion succeeds | {"direct":[17],"connections":[]} | PASSED | — |
| REVERSE-17 | routing | Reverse respects bidirectional flag for route 17 | Named assertion succeeds | {"bidirectional":true,"reverseFound":true} | PASSED | — |
| RESTORE-audit_logs | database | Backup/restore parity for audit_logs | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-commuter_profiles | database | Backup/restore parity for commuter_profiles | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-driver_profiles | database | Backup/restore parity for driver_profiles | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-driver_report_evidence | database | Backup/restore parity for driver_report_evidence | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-driver_report_history | database | Backup/restore parity for driver_report_history | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-driver_reports | database | Backup/restore parity for driver_reports | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-driver_update_requests | database | Backup/restore parity for driver_update_requests | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-email_verification_tokens | database | Backup/restore parity for email_verification_tokens | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-fare_rules | database | Backup/restore parity for fare_rules | Named assertion succeeds | {"originalRows":10,"restoredRows":10} | PASSED | — |
| RESTORE-fares | database | Backup/restore parity for fares | Named assertion succeeds | {"originalRows":8,"restoredRows":8} | PASSED | — |
| RESTORE-notifications | database | Backup/restore parity for notifications | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-operator_vehicle_types | database | Backup/restore parity for operator_vehicle_types | Named assertion succeeds | {"originalRows":5,"restoredRows":5} | PASSED | — |
| RESTORE-password_reset_tokens | database | Backup/restore parity for password_reset_tokens | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-research_reviews | database | Backup/restore parity for research_reviews | Named assertion succeeds | {"originalRows":56,"restoredRows":56} | PASSED | — |
| RESTORE-research_runs | database | Backup/restore parity for research_runs | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-research_sources | database | Backup/restore parity for research_sources | Named assertion succeeds | {"originalRows":56,"restoredRows":56} | PASSED | — |
| RESTORE-road_obstruction_reports | database | Backup/restore parity for road_obstruction_reports | Named assertion succeeds | {"originalRows":1,"restoredRows":1} | PASSED | — |
| RESTORE-route_alternatives | database | Backup/restore parity for route_alternatives | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-route_fare_rules | database | Backup/restore parity for route_fare_rules | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-route_paths | database | Backup/restore parity for route_paths | Named assertion succeeds | {"originalRows":9,"restoredRows":9} | PASSED | — |
| RESTORE-route_research_candidates | database | Backup/restore parity for route_research_candidates | Named assertion succeeds | {"originalRows":17,"restoredRows":17} | PASSED | — |
| RESTORE-route_stops | database | Backup/restore parity for route_stops | Named assertion succeeds | {"originalRows":41,"restoredRows":41} | PASSED | — |
| RESTORE-route_terminals | database | Backup/restore parity for route_terminals | Named assertion succeeds | {"originalRows":13,"restoredRows":13} | PASSED | — |
| RESTORE-routes | database | Backup/restore parity for routes | Named assertion succeeds | {"originalRows":9,"restoredRows":9} | PASSED | — |
| RESTORE-terminal_import_mutex | database | Backup/restore parity for terminal_import_mutex | Named assertion succeeds | {"originalRows":1,"restoredRows":1} | PASSED | — |
| RESTORE-terminal_import_runs | database | Backup/restore parity for terminal_import_runs | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-terminal_operators | database | Backup/restore parity for terminal_operators | Named assertion succeeds | {"originalRows":3,"restoredRows":3} | PASSED | — |
| RESTORE-terminal_research_entries | database | Backup/restore parity for terminal_research_entries | Named assertion succeeds | {"originalRows":41,"restoredRows":41} | PASSED | — |
| RESTORE-terminal_research_profiles | database | Backup/restore parity for terminal_research_profiles | Named assertion succeeds | {"originalRows":16,"restoredRows":16} | PASSED | — |
| RESTORE-terminal_vehicle_types | database | Backup/restore parity for terminal_vehicle_types | Named assertion succeeds | {"originalRows":17,"restoredRows":17} | PASSED | — |
| RESTORE-terminals | database | Backup/restore parity for terminals | Named assertion succeeds | {"originalRows":16,"restoredRows":16} | PASSED | — |
| RESTORE-transport_operators | database | Backup/restore parity for transport_operators | Named assertion succeeds | {"originalRows":6,"restoredRows":6} | PASSED | — |
| RESTORE-users | database | Backup/restore parity for users | Named assertion succeeds | {"originalRows":8,"restoredRows":8} | PASSED | — |
| RESTORE-vehicle_assignments | database | Backup/restore parity for vehicle_assignments | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-vehicle_availability_reports | database | Backup/restore parity for vehicle_availability_reports | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| RESTORE-vehicle_types | database | Backup/restore parity for vehicle_types | Named assertion succeeds | {"originalRows":3,"restoredRows":3} | PASSED | — |
| RESTORE-vehicles | database | Backup/restore parity for vehicles | Named assertion succeeds | {"originalRows":0,"restoredRows":0} | PASSED | — |
| SCHEMA-PARITY | database | Installed table columns match fresh schema | Named assertion succeeds | {"differentTables":[],"columnOrderOnly":["fares","route_paths","routes","terminal_research_profiles","terminals","transport_operators"]} | PASSED | — |
| PRESERVE-audit_logs | database | Installed audit_logs unchanged during targeted audit | Named assertion succeeds | {"beforeRows":102,"afterRows":102,"equalHashes":true} | PASSED | — |
| PRESERVE-commuter_profiles | database | Installed commuter_profiles unchanged during targeted audit | Named assertion succeeds | {"beforeRows":3,"afterRows":3,"equalHashes":true} | PASSED | — |
| PRESERVE-driver_profiles | database | Installed driver_profiles unchanged during targeted audit | Named assertion succeeds | {"beforeRows":4,"afterRows":4,"equalHashes":true} | PASSED | — |
| PRESERVE-driver_report_evidence | database | Installed driver_report_evidence unchanged during targeted audit | Named assertion succeeds | {"beforeRows":0,"afterRows":0,"equalHashes":true} | PASSED | — |
| PRESERVE-driver_report_history | database | Installed driver_report_history unchanged during targeted audit | Named assertion succeeds | {"beforeRows":5,"afterRows":5,"equalHashes":true} | PASSED | — |
| PRESERVE-driver_reports | database | Installed driver_reports unchanged during targeted audit | Named assertion succeeds | {"beforeRows":1,"afterRows":1,"equalHashes":true} | PASSED | — |
| PRESERVE-driver_update_requests | database | Installed driver_update_requests unchanged during targeted audit | Named assertion succeeds | {"beforeRows":0,"afterRows":0,"equalHashes":true} | PASSED | — |
| PRESERVE-email_verification_tokens | database | Installed email_verification_tokens unchanged during targeted audit | Named assertion succeeds | {"beforeRows":5,"afterRows":5,"equalHashes":true} | PASSED | — |
| PRESERVE-fare_rules | database | Installed fare_rules unchanged during targeted audit | Named assertion succeeds | {"beforeRows":10,"afterRows":10,"equalHashes":true} | PASSED | — |
| PRESERVE-fares | database | Installed fares unchanged during targeted audit | Named assertion succeeds | {"beforeRows":8,"afterRows":8,"equalHashes":true} | PASSED | — |
| PRESERVE-notifications | database | Installed notifications unchanged during targeted audit | Named assertion succeeds | {"beforeRows":8,"afterRows":8,"equalHashes":true} | PASSED | — |
| PRESERVE-operator_vehicle_types | database | Installed operator_vehicle_types unchanged during targeted audit | Named assertion succeeds | {"beforeRows":5,"afterRows":5,"equalHashes":true} | PASSED | — |
| PRESERVE-password_reset_tokens | database | Installed password_reset_tokens unchanged during targeted audit | Named assertion succeeds | {"beforeRows":0,"afterRows":0,"equalHashes":true} | PASSED | — |
| PRESERVE-research_reviews | database | Installed research_reviews unchanged during targeted audit | Named assertion succeeds | {"beforeRows":56,"afterRows":56,"equalHashes":true} | PASSED | — |
| PRESERVE-research_runs | database | Installed research_runs unchanged during targeted audit | Named assertion succeeds | {"beforeRows":0,"afterRows":0,"equalHashes":true} | PASSED | — |
| PRESERVE-research_sources | database | Installed research_sources unchanged during targeted audit | Named assertion succeeds | {"beforeRows":56,"afterRows":56,"equalHashes":true} | PASSED | — |
| PRESERVE-road_obstruction_reports | database | Installed road_obstruction_reports unchanged during targeted audit | Named assertion succeeds | {"beforeRows":1,"afterRows":1,"equalHashes":true} | PASSED | — |
| PRESERVE-route_alternatives | database | Installed route_alternatives unchanged during targeted audit | Named assertion succeeds | {"beforeRows":0,"afterRows":0,"equalHashes":true} | PASSED | — |
| PRESERVE-route_fare_rules | database | Installed route_fare_rules unchanged during targeted audit | Named assertion succeeds | {"beforeRows":0,"afterRows":0,"equalHashes":true} | PASSED | — |
| PRESERVE-route_paths | database | Installed route_paths unchanged during targeted audit | Named assertion succeeds | {"beforeRows":9,"afterRows":9,"equalHashes":true} | PASSED | — |
| PRESERVE-route_research_candidates | database | Installed route_research_candidates unchanged during targeted audit | Named assertion succeeds | {"beforeRows":17,"afterRows":17,"equalHashes":true} | PASSED | — |
| PRESERVE-route_stops | database | Installed route_stops unchanged during targeted audit | Named assertion succeeds | {"beforeRows":41,"afterRows":41,"equalHashes":true} | PASSED | — |
| PRESERVE-route_terminals | database | Installed route_terminals unchanged during targeted audit | Named assertion succeeds | {"beforeRows":13,"afterRows":13,"equalHashes":true} | PASSED | — |
| PRESERVE-routes | database | Installed routes unchanged during targeted audit | Named assertion succeeds | {"beforeRows":9,"afterRows":9,"equalHashes":true} | PASSED | — |
| PRESERVE-terminal_import_mutex | database | Installed terminal_import_mutex unchanged during targeted audit | Named assertion succeeds | {"beforeRows":1,"afterRows":1,"equalHashes":true} | PASSED | — |
| PRESERVE-terminal_import_runs | database | Installed terminal_import_runs unchanged during targeted audit | Named assertion succeeds | {"beforeRows":2,"afterRows":2,"equalHashes":true} | PASSED | — |
| PRESERVE-terminal_operators | database | Installed terminal_operators unchanged during targeted audit | Named assertion succeeds | {"beforeRows":3,"afterRows":3,"equalHashes":true} | PASSED | — |
| PRESERVE-terminal_research_entries | database | Installed terminal_research_entries unchanged during targeted audit | Named assertion succeeds | {"beforeRows":41,"afterRows":41,"equalHashes":true} | PASSED | — |
| PRESERVE-terminal_research_profiles | database | Installed terminal_research_profiles unchanged during targeted audit | Named assertion succeeds | {"beforeRows":16,"afterRows":16,"equalHashes":true} | PASSED | — |
| PRESERVE-terminal_vehicle_types | database | Installed terminal_vehicle_types unchanged during targeted audit | Named assertion succeeds | {"beforeRows":17,"afterRows":17,"equalHashes":true} | PASSED | — |
| PRESERVE-terminals | database | Installed terminals unchanged during targeted audit | Named assertion succeeds | {"beforeRows":16,"afterRows":16,"equalHashes":true} | PASSED | — |
| PRESERVE-transport_operators | database | Installed transport_operators unchanged during targeted audit | Named assertion succeeds | {"beforeRows":6,"afterRows":6,"equalHashes":true} | PASSED | — |
| PRESERVE-users | database | Installed users unchanged during targeted audit | Named assertion succeeds | {"beforeRows":8,"afterRows":8,"equalHashes":true} | PASSED | — |
| PRESERVE-vehicle_assignments | database | Installed vehicle_assignments unchanged during targeted audit | Named assertion succeeds | {"beforeRows":1,"afterRows":1,"equalHashes":true} | PASSED | — |
| PRESERVE-vehicle_availability_reports | database | Installed vehicle_availability_reports unchanged during targeted audit | Named assertion succeeds | {"beforeRows":6,"afterRows":6,"equalHashes":true} | PASSED | — |
| PRESERVE-vehicle_types | database | Installed vehicle_types unchanged during targeted audit | Named assertion succeeds | {"beforeRows":3,"afterRows":3,"equalHashes":true} | PASSED | — |
| PRESERVE-vehicles | database | Installed vehicles unchanged during targeted audit | Named assertion succeeds | {"beforeRows":1,"afterRows":1,"equalHashes":true} | PASSED | — |
| SOURCE-PRESERVATION | audit safety | All inventoried existing files retained without content changes | Named assertion succeeds | {"inventoried":568,"changed":[],"deleted":[]} | PASSED | — |
| LIVE-OSRM | Maps/external integration | Live free OSRM road routing for existing route 11 | Named assertion succeeds | {"provider":"osrm","vertices":929,"distance_km":34.7105,"duration_seconds":2157.8,"approved":false} | PASSED | — |
| LIVE-TRICYCLE | Maps/external integration | Live free Valhalla tricycle routing for existing route 17 | Named assertion succeeds | {"provider":"valhalla","vertices":186,"distance_km":7.02,"duration_seconds":1027.058,"approved":false} | PASSED | — |
| LIVE-WALK | Maps/external integration | Live walking service between existing nearby terminals | Named assertion succeeds | {"duration_seconds":107.123} | PASSED | — |
| LIVE-TILE | Maps/external integration | OpenStreetMap tile endpoint availability | Named assertion succeeds | {"http":200,"type":"image/png"} | PASSED | — |
| LIVE-GEOCODER | maps | Configured geocoder submitted address search | Named assertion succeeds | {"results":1,"validCoordinates":true} | PASSED | — |
| FARE-ERROR | fares | Fare quote failures show a retryable error rather than missing data | Named assertion succeeds | Injected HTTP 503 is hidden as "Fare information unavailable."; no quote error or retry shown | FAILED | MEDIUM |
| XSS-REACT | security | Stored profile markup does not execute in React | Named assertion succeeds | Markup appeared as escaped text; script did not run. | PASSED | — |
| DRIVER-UI-STATUS | driver | Driver availability button saves and persists after reload | Named assertion succeeds | {"http":201,"latest":"available"} | PASSED | — |
| UI-001 | guest | Layout smoke: / at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Navigate Naic, Travel Smarter with NaicGo","url":"/","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-002 | guest | Layout smoke: /routes at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Route Finder","url":"/routes","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-003 | guest | Layout smoke: /terminals at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Terminal Directory","url":"/terminals","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-004 | guest | Layout smoke: /transport/bus at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Bus","url":"/transport/bus","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-005 | guest | Layout smoke: /transport/jeepney at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Jeepney","url":"/transport/jeepney","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-006 | guest | Layout smoke: /transport/tricycle at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Tricycle","url":"/transport/tricycle","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-007 | guest | Layout smoke: /fares at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Fare Guide","url":"/fares","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-008 | guest | Layout smoke: /advisories at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Road Advisories","url":"/advisories","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-009 | guest | Layout smoke: /about at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"About NaicGo","url":"/about","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-010 | guest | Layout smoke: /contact at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Contact","url":"/contact","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-011 | guest | Layout smoke: /privacy at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Privacy Policy","url":"/privacy","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-012 | guest | Layout smoke: /terms at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Terms of Use","url":"/terms","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-013 | guest | Layout smoke: /login at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Log in to NaicGo","url":"/login","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-014 | guest | Layout smoke: /register at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Create a commuter account","url":"/register","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-015 | guest | Layout smoke: /register/driver at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Driver registration","url":"/register/driver","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-016 | guest | Layout smoke: /forgot-password at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Forgot your password?","url":"/forgot-password","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-017 | guest | Layout smoke: /reset-password at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Choose a new password","url":"/reset-password","cropped":[],"alerts":["This reset link is incomplete. Please request a new one."],"width":360} | PASSED | — |
| UI-018 | guest | Layout smoke: /verify-email at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Email verification","url":"/verify-email","cropped":[],"alerts":["This verification link is incomplete."],"width":360} | PASSED | — |
| UI-019 | guest | Layout smoke: /missing-page at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"This stop isn't on our map","url":"/missing-page","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-020 | guest | Layout smoke: /terminals/19 at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Saulog Transit — Naic Terminal","url":"/terminals/19","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-021 | guest | Layout smoke: /routes/11 at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Saulog Transit — Naic Terminal → PITX, Parañaque","url":"/routes/11","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-022 | guest | Layout smoke: / at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Navigate Naic, Travel Smarter with NaicGo","url":"/","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-023 | guest | Layout smoke: /routes at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Route Finder","url":"/routes","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-024 | guest | Layout smoke: /terminals at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Terminal Directory","url":"/terminals","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-025 | guest | Layout smoke: /transport/bus at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Bus","url":"/transport/bus","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-026 | guest | Layout smoke: /transport/jeepney at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Jeepney","url":"/transport/jeepney","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-027 | guest | Layout smoke: /transport/tricycle at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Tricycle","url":"/transport/tricycle","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-028 | guest | Layout smoke: /fares at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Fare Guide","url":"/fares","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-029 | guest | Layout smoke: /advisories at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Road Advisories","url":"/advisories","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-030 | guest | Layout smoke: /about at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"About NaicGo","url":"/about","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-031 | guest | Layout smoke: /contact at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Contact","url":"/contact","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-032 | guest | Layout smoke: /privacy at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Privacy Policy","url":"/privacy","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-033 | guest | Layout smoke: /terms at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Terms of Use","url":"/terms","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-034 | guest | Layout smoke: /login at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Log in to NaicGo","url":"/login","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-035 | guest | Layout smoke: /register at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Create a commuter account","url":"/register","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-036 | guest | Layout smoke: /register/driver at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Driver registration","url":"/register/driver","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-037 | guest | Layout smoke: /forgot-password at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Forgot your password?","url":"/forgot-password","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-038 | guest | Layout smoke: /reset-password at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Choose a new password","url":"/reset-password","cropped":[],"alerts":["This reset link is incomplete. Please request a new one."],"width":390} | PASSED | — |
| UI-039 | guest | Layout smoke: /verify-email at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Email verification","url":"/verify-email","cropped":[],"alerts":["This verification link is incomplete."],"width":390} | PASSED | — |
| UI-040 | guest | Layout smoke: /missing-page at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"This stop isn't on our map","url":"/missing-page","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-041 | guest | Layout smoke: /terminals/19 at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Saulog Transit — Naic Terminal","url":"/terminals/19","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-042 | guest | Layout smoke: /routes/11 at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Saulog Transit — Naic Terminal → PITX, Parañaque","url":"/routes/11","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-043 | guest | Layout smoke: / at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Navigate Naic, Travel Smarter with NaicGo","url":"/","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-044 | guest | Layout smoke: /routes at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Route Finder","url":"/routes","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-045 | guest | Layout smoke: /terminals at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Terminal Directory","url":"/terminals","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-046 | guest | Layout smoke: /transport/bus at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Bus","url":"/transport/bus","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-047 | guest | Layout smoke: /transport/jeepney at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Jeepney","url":"/transport/jeepney","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-048 | guest | Layout smoke: /transport/tricycle at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Tricycle","url":"/transport/tricycle","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-049 | guest | Layout smoke: /fares at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Fare Guide","url":"/fares","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-050 | guest | Layout smoke: /advisories at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Road Advisories","url":"/advisories","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-051 | guest | Layout smoke: /about at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"About NaicGo","url":"/about","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-052 | guest | Layout smoke: /contact at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Contact","url":"/contact","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-053 | guest | Layout smoke: /privacy at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Privacy Policy","url":"/privacy","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-054 | guest | Layout smoke: /terms at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Terms of Use","url":"/terms","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-055 | guest | Layout smoke: /login at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Log in to NaicGo","url":"/login","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-056 | guest | Layout smoke: /register at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Create a commuter account","url":"/register","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-057 | guest | Layout smoke: /register/driver at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Driver registration","url":"/register/driver","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-058 | guest | Layout smoke: /forgot-password at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Forgot your password?","url":"/forgot-password","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-059 | guest | Layout smoke: /reset-password at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Choose a new password","url":"/reset-password","cropped":[],"alerts":["This reset link is incomplete. Please request a new one."],"width":768} | PASSED | — |
| UI-060 | guest | Layout smoke: /verify-email at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Email verification","url":"/verify-email","cropped":[],"alerts":["This verification link is incomplete."],"width":768} | PASSED | — |
| UI-061 | guest | Layout smoke: /missing-page at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"This stop isn't on our map","url":"/missing-page","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-062 | guest | Layout smoke: /terminals/19 at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Saulog Transit — Naic Terminal","url":"/terminals/19","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-063 | guest | Layout smoke: /routes/11 at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Saulog Transit — Naic Terminal → PITX, Parañaque","url":"/routes/11","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-064 | guest | Layout smoke: / at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Navigate Naic, Travel Smarter with NaicGo","url":"/","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-065 | guest | Layout smoke: /routes at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Route Finder","url":"/routes","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-066 | guest | Layout smoke: /terminals at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Terminal Directory","url":"/terminals","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-067 | guest | Layout smoke: /transport/bus at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Bus","url":"/transport/bus","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-068 | guest | Layout smoke: /transport/jeepney at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Jeepney","url":"/transport/jeepney","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-069 | guest | Layout smoke: /transport/tricycle at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Tricycle","url":"/transport/tricycle","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-070 | guest | Layout smoke: /fares at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Fare Guide","url":"/fares","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-071 | guest | Layout smoke: /advisories at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Road Advisories","url":"/advisories","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-072 | guest | Layout smoke: /about at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"About NaicGo","url":"/about","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-073 | guest | Layout smoke: /contact at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Contact","url":"/contact","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-074 | guest | Layout smoke: /privacy at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Privacy Policy","url":"/privacy","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-075 | guest | Layout smoke: /terms at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Terms of Use","url":"/terms","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-076 | guest | Layout smoke: /login at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Log in to NaicGo","url":"/login","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-077 | guest | Layout smoke: /register at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Create a commuter account","url":"/register","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-078 | guest | Layout smoke: /register/driver at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Driver registration","url":"/register/driver","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-079 | guest | Layout smoke: /forgot-password at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Forgot your password?","url":"/forgot-password","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-080 | guest | Layout smoke: /reset-password at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Choose a new password","url":"/reset-password","cropped":[],"alerts":["This reset link is incomplete. Please request a new one."],"width":1024} | PASSED | — |
| UI-081 | guest | Layout smoke: /verify-email at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Email verification","url":"/verify-email","cropped":[],"alerts":["This verification link is incomplete."],"width":1024} | PASSED | — |
| UI-082 | guest | Layout smoke: /missing-page at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"This stop isn't on our map","url":"/missing-page","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-083 | guest | Layout smoke: /terminals/19 at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Saulog Transit — Naic Terminal","url":"/terminals/19","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-084 | guest | Layout smoke: /routes/11 at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Saulog Transit — Naic Terminal → PITX, Parañaque","url":"/routes/11","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-085 | guest | Layout smoke: / at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Navigate Naic, Travel Smarter with NaicGo","url":"/","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-086 | guest | Layout smoke: /routes at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Route Finder","url":"/routes","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-087 | guest | Layout smoke: /terminals at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Terminal Directory","url":"/terminals","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-088 | guest | Layout smoke: /transport/bus at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Bus","url":"/transport/bus","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-089 | guest | Layout smoke: /transport/jeepney at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Jeepney","url":"/transport/jeepney","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-090 | guest | Layout smoke: /transport/tricycle at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Tricycle","url":"/transport/tricycle","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-091 | guest | Layout smoke: /fares at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Fare Guide","url":"/fares","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-092 | guest | Layout smoke: /advisories at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Road Advisories","url":"/advisories","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-093 | guest | Layout smoke: /about at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"About NaicGo","url":"/about","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-094 | guest | Layout smoke: /contact at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Contact","url":"/contact","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-095 | guest | Layout smoke: /privacy at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Privacy Policy","url":"/privacy","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-096 | guest | Layout smoke: /terms at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Terms of Use","url":"/terms","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-097 | guest | Layout smoke: /login at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Log in to NaicGo","url":"/login","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-098 | guest | Layout smoke: /register at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Create a commuter account","url":"/register","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-099 | guest | Layout smoke: /register/driver at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Driver registration","url":"/register/driver","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-100 | guest | Layout smoke: /forgot-password at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Forgot your password?","url":"/forgot-password","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-101 | guest | Layout smoke: /reset-password at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Choose a new password","url":"/reset-password","cropped":[],"alerts":["This reset link is incomplete. Please request a new one."],"width":1280} | PASSED | — |
| UI-102 | guest | Layout smoke: /verify-email at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Email verification","url":"/verify-email","cropped":[],"alerts":["This verification link is incomplete."],"width":1280} | PASSED | — |
| UI-103 | guest | Layout smoke: /missing-page at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"This stop isn't on our map","url":"/missing-page","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-104 | guest | Layout smoke: /terminals/19 at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Saulog Transit — Naic Terminal","url":"/terminals/19","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-105 | guest | Layout smoke: /routes/11 at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Saulog Transit — Naic Terminal → PITX, Parañaque","url":"/routes/11","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-106 | guest | Layout smoke: / at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Navigate Naic, Travel Smarter with NaicGo","url":"/","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-107 | guest | Layout smoke: /routes at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Route Finder","url":"/routes","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-108 | guest | Layout smoke: /terminals at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Terminal Directory","url":"/terminals","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-109 | guest | Layout smoke: /transport/bus at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Bus","url":"/transport/bus","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-110 | guest | Layout smoke: /transport/jeepney at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Jeepney","url":"/transport/jeepney","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-111 | guest | Layout smoke: /transport/tricycle at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Tricycle","url":"/transport/tricycle","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-112 | guest | Layout smoke: /fares at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Fare Guide","url":"/fares","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-113 | guest | Layout smoke: /advisories at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Road Advisories","url":"/advisories","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-114 | guest | Layout smoke: /about at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"About NaicGo","url":"/about","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-115 | guest | Layout smoke: /contact at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Contact","url":"/contact","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-116 | guest | Layout smoke: /privacy at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Privacy Policy","url":"/privacy","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-117 | guest | Layout smoke: /terms at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Terms of Use","url":"/terms","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-118 | guest | Layout smoke: /login at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Log in to NaicGo","url":"/login","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-119 | guest | Layout smoke: /register at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Create a commuter account","url":"/register","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-120 | guest | Layout smoke: /register/driver at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Driver registration","url":"/register/driver","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-121 | guest | Layout smoke: /forgot-password at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Forgot your password?","url":"/forgot-password","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-122 | guest | Layout smoke: /reset-password at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Choose a new password","url":"/reset-password","cropped":[],"alerts":["This reset link is incomplete. Please request a new one."],"width":1440} | PASSED | — |
| UI-123 | guest | Layout smoke: /verify-email at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Email verification","url":"/verify-email","cropped":[],"alerts":["This verification link is incomplete."],"width":1440} | PASSED | — |
| UI-124 | guest | Layout smoke: /missing-page at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"This stop isn't on our map","url":"/missing-page","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-125 | guest | Layout smoke: /terminals/19 at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Saulog Transit — Naic Terminal","url":"/terminals/19","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-126 | guest | Layout smoke: /routes/11 at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Saulog Transit — Naic Terminal → PITX, Parañaque","url":"/routes/11","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-127 | guest | Layout smoke: / at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Navigate Naic, Travel Smarter with NaicGo","url":"/","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-128 | guest | Layout smoke: /routes at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Route Finder","url":"/routes","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-129 | guest | Layout smoke: /terminals at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Terminal Directory","url":"/terminals","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-130 | guest | Layout smoke: /transport/bus at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Bus","url":"/transport/bus","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-131 | guest | Layout smoke: /transport/jeepney at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Jeepney","url":"/transport/jeepney","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-132 | guest | Layout smoke: /transport/tricycle at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Tricycle","url":"/transport/tricycle","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-133 | guest | Layout smoke: /fares at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Fare Guide","url":"/fares","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-134 | guest | Layout smoke: /advisories at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Road Advisories","url":"/advisories","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-135 | guest | Layout smoke: /about at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"About NaicGo","url":"/about","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-136 | guest | Layout smoke: /contact at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Contact","url":"/contact","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-137 | guest | Layout smoke: /privacy at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Privacy Policy","url":"/privacy","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-138 | guest | Layout smoke: /terms at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Terms of Use","url":"/terms","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-139 | guest | Layout smoke: /login at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Log in to NaicGo","url":"/login","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-140 | guest | Layout smoke: /register at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Create a commuter account","url":"/register","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-141 | guest | Layout smoke: /register/driver at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Driver registration","url":"/register/driver","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-142 | guest | Layout smoke: /forgot-password at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Forgot your password?","url":"/forgot-password","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-143 | guest | Layout smoke: /reset-password at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Choose a new password","url":"/reset-password","cropped":[],"alerts":["This reset link is incomplete. Please request a new one."],"width":1920} | PASSED | — |
| UI-144 | guest | Layout smoke: /verify-email at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Email verification","url":"/verify-email","cropped":[],"alerts":["This verification link is incomplete."],"width":1920} | PASSED | — |
| UI-145 | guest | Layout smoke: /missing-page at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"This stop isn't on our map","url":"/missing-page","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-146 | guest | Layout smoke: /terminals/19 at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Saulog Transit — Naic Terminal","url":"/terminals/19","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-147 | guest | Layout smoke: /routes/11 at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Saulog Transit — Naic Terminal → PITX, Parañaque","url":"/routes/11","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| FLOW-01 | guest | FLOW-01 | Expected navigation/layout or named interaction assertion succeeds | {"url":"http://127.0.0.1:5177/routes?from=Saulog+Transit+%E2%80%94+Naic+Terminal&fromTerminalId=19&fromLat=14.32178&fromLng=120.77184&to=PITX%2C+Para%C3%B1aque&toStopId=67&toLat=14.5109693&toLng=120.9916823","text":"Route Finder\n\nFind registered transportation, nearby boarding terminals and connecting journeys.\n\nStarting location\nUse current location\nSearch addresses / landmarks\nDestination\nSearch addresse… | PASSED | — |
| FLOW-02 | guest | FLOW-02 | Expected navigation/layout or named interaction assertion succeeds | Loading… | PASSED | — |
| FLOW-03 | guest | FLOW-03 | Expected navigation/layout or named interaction assertion succeeds | Directory map marker popup and zoom verified. Supersedes wrong marker-type assertion in first matrix. | PASSED | — |
| FLOW-04 | guest | FLOW-04 | Expected navigation/layout or named interaction assertion succeeds | Unauthorized dashboard redirects to login | PASSED | — |
| FLOW-05 | guest | FLOW-05 | Expected navigation/layout or named interaction assertion succeeds | Error state displayed after injected API failure | PASSED | — |
| FLOW-06 | guest | FLOW-06 | Expected navigation/layout or named interaction assertion succeeds | {"value":"Saulog Transit — Naic Terminal"} | PASSED | — |
| UI-148 | commuter | Layout smoke: /commuter/dashboard at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Hello, Audit!","url":"/commuter/dashboard","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-149 | commuter | Layout smoke: /commuter/profile at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Profile & security","url":"/commuter/profile","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-150 | commuter | Layout smoke: /commuter/reports at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"My reports","url":"/commuter/reports","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-151 | commuter | Layout smoke: /commuter/reports/new at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Report a driver or problem","url":"/commuter/reports/new","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-152 | commuter | Layout smoke: /commuter/reports/3 at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/commuter/reports/3","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-153 | commuter | Layout smoke: /notifications at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-154 | commuter | Layout smoke: /commuter/dashboard at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Hello, Audit!","url":"/commuter/dashboard","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-155 | commuter | Layout smoke: /commuter/profile at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Profile & security","url":"/commuter/profile","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-156 | commuter | Layout smoke: /commuter/reports at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"My reports","url":"/commuter/reports","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-157 | commuter | Layout smoke: /commuter/reports/new at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Report a driver or problem","url":"/commuter/reports/new","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-158 | commuter | Layout smoke: /commuter/reports/3 at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/commuter/reports/3","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-159 | commuter | Layout smoke: /notifications at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-160 | commuter | Layout smoke: /commuter/dashboard at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Hello, Audit!","url":"/commuter/dashboard","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-161 | commuter | Layout smoke: /commuter/profile at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Profile & security","url":"/commuter/profile","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-162 | commuter | Layout smoke: /commuter/reports at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"My reports","url":"/commuter/reports","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-163 | commuter | Layout smoke: /commuter/reports/new at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Report a driver or problem","url":"/commuter/reports/new","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-164 | commuter | Layout smoke: /commuter/reports/3 at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/commuter/reports/3","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-165 | commuter | Layout smoke: /notifications at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-166 | commuter | Layout smoke: /commuter/dashboard at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Hello, Audit!","url":"/commuter/dashboard","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-167 | commuter | Layout smoke: /commuter/profile at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Profile & security","url":"/commuter/profile","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-168 | commuter | Layout smoke: /commuter/reports at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"My reports","url":"/commuter/reports","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-169 | commuter | Layout smoke: /commuter/reports/new at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Report a driver or problem","url":"/commuter/reports/new","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-170 | commuter | Layout smoke: /commuter/reports/3 at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/commuter/reports/3","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-171 | commuter | Layout smoke: /notifications at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-172 | commuter | Layout smoke: /commuter/dashboard at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Hello, Audit!","url":"/commuter/dashboard","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-173 | commuter | Layout smoke: /commuter/profile at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Profile & security","url":"/commuter/profile","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-174 | commuter | Layout smoke: /commuter/reports at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"My reports","url":"/commuter/reports","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-175 | commuter | Layout smoke: /commuter/reports/new at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Report a driver or problem","url":"/commuter/reports/new","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-176 | commuter | Layout smoke: /commuter/reports/3 at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/commuter/reports/3","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-177 | commuter | Layout smoke: /notifications at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-178 | commuter | Layout smoke: /commuter/dashboard at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Hello, Audit!","url":"/commuter/dashboard","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-179 | commuter | Layout smoke: /commuter/profile at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Profile & security","url":"/commuter/profile","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-180 | commuter | Layout smoke: /commuter/reports at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"My reports","url":"/commuter/reports","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-181 | commuter | Layout smoke: /commuter/reports/new at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Report a driver or problem","url":"/commuter/reports/new","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-182 | commuter | Layout smoke: /commuter/reports/3 at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/commuter/reports/3","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-183 | commuter | Layout smoke: /notifications at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-184 | commuter | Layout smoke: /commuter/dashboard at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Hello, Audit!","url":"/commuter/dashboard","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-185 | commuter | Layout smoke: /commuter/profile at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Profile & security","url":"/commuter/profile","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-186 | commuter | Layout smoke: /commuter/reports at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"My reports","url":"/commuter/reports","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-187 | commuter | Layout smoke: /commuter/reports/new at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Report a driver or problem","url":"/commuter/reports/new","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-188 | commuter | Layout smoke: /commuter/reports/3 at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/commuter/reports/3","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-189 | commuter | Layout smoke: /notifications at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-190 | driver | Layout smoke: /driver/dashboard at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Good day, Audit!","url":"/driver/dashboard","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-191 | driver | Layout smoke: /driver/vehicles at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"My vehicles","url":"/driver/vehicles","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-192 | driver | Layout smoke: /driver/assignments at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Assignments","url":"/driver/assignments","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-193 | driver | Layout smoke: /driver/update-requests at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Information update requests","url":"/driver/update-requests","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-194 | driver | Layout smoke: /driver/profile at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Profile & security","url":"/driver/profile","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-195 | driver | Layout smoke: /notifications at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-196 | driver | Layout smoke: /driver/dashboard at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Good day, Audit!","url":"/driver/dashboard","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-197 | driver | Layout smoke: /driver/vehicles at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"My vehicles","url":"/driver/vehicles","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-198 | driver | Layout smoke: /driver/assignments at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Assignments","url":"/driver/assignments","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-199 | driver | Layout smoke: /driver/update-requests at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Information update requests","url":"/driver/update-requests","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-200 | driver | Layout smoke: /driver/profile at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Profile & security","url":"/driver/profile","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-201 | driver | Layout smoke: /notifications at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-202 | driver | Layout smoke: /driver/dashboard at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Good day, Audit!","url":"/driver/dashboard","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-203 | driver | Layout smoke: /driver/vehicles at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"My vehicles","url":"/driver/vehicles","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-204 | driver | Layout smoke: /driver/assignments at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Assignments","url":"/driver/assignments","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-205 | driver | Layout smoke: /driver/update-requests at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Information update requests","url":"/driver/update-requests","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-206 | driver | Layout smoke: /driver/profile at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Profile & security","url":"/driver/profile","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-207 | driver | Layout smoke: /notifications at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-208 | driver | Layout smoke: /driver/dashboard at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Good day, Audit!","url":"/driver/dashboard","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-209 | driver | Layout smoke: /driver/vehicles at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"My vehicles","url":"/driver/vehicles","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-210 | driver | Layout smoke: /driver/assignments at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Assignments","url":"/driver/assignments","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-211 | driver | Layout smoke: /driver/update-requests at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Information update requests","url":"/driver/update-requests","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-212 | driver | Layout smoke: /driver/profile at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Profile & security","url":"/driver/profile","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-213 | driver | Layout smoke: /notifications at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-214 | driver | Layout smoke: /driver/dashboard at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Good day, Audit!","url":"/driver/dashboard","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-215 | driver | Layout smoke: /driver/vehicles at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"My vehicles","url":"/driver/vehicles","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-216 | driver | Layout smoke: /driver/assignments at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Assignments","url":"/driver/assignments","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-217 | driver | Layout smoke: /driver/update-requests at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Information update requests","url":"/driver/update-requests","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-218 | driver | Layout smoke: /driver/profile at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Profile & security","url":"/driver/profile","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-219 | driver | Layout smoke: /notifications at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-220 | driver | Layout smoke: /driver/dashboard at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Good day, Audit!","url":"/driver/dashboard","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-221 | driver | Layout smoke: /driver/vehicles at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"My vehicles","url":"/driver/vehicles","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-222 | driver | Layout smoke: /driver/assignments at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Assignments","url":"/driver/assignments","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-223 | driver | Layout smoke: /driver/update-requests at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Information update requests","url":"/driver/update-requests","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-224 | driver | Layout smoke: /driver/profile at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Profile & security","url":"/driver/profile","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-225 | driver | Layout smoke: /notifications at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-226 | driver | Layout smoke: /driver/dashboard at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Good day, Audit!","url":"/driver/dashboard","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-227 | driver | Layout smoke: /driver/vehicles at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"My vehicles","url":"/driver/vehicles","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-228 | driver | Layout smoke: /driver/assignments at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Assignments","url":"/driver/assignments","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-229 | driver | Layout smoke: /driver/update-requests at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Information update requests","url":"/driver/update-requests","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-230 | driver | Layout smoke: /driver/profile at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Profile & security","url":"/driver/profile","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-231 | driver | Layout smoke: /notifications at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-232 | admin | Layout smoke: /admin/dashboard at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Transportation overview","url":"/admin/dashboard","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-233 | admin | Layout smoke: /admin/terminals at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Terminals","url":"/admin/terminals","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-234 | admin | Layout smoke: /admin/routes at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Routes","url":"/admin/routes","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-235 | admin | Layout smoke: /admin/fares at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Fares","url":"/admin/fares","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-236 | admin | Layout smoke: /admin/transportation-types at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Transportation types","url":"/admin/transportation-types","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-237 | admin | Layout smoke: /admin/availability at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Vehicle availability","url":"/admin/availability","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-238 | admin | Layout smoke: /admin/research at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Transportation Data Review","url":"/admin/research","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-239 | admin | Layout smoke: /admin/vehicles at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Vehicles","url":"/admin/vehicles","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-240 | admin | Layout smoke: /admin/assignments at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Assignments","url":"/admin/assignments","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-241 | admin | Layout smoke: /admin/drivers at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Drivers","url":"/admin/drivers","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-242 | admin | Layout smoke: /admin/users at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"User accounts","url":"/admin/users","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-243 | admin | Layout smoke: /admin/update-requests at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Information update requests","url":"/admin/update-requests","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-244 | admin | Layout smoke: /admin/reports at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Passenger reports","url":"/admin/reports","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-245 | admin | Layout smoke: /admin/reports/3 at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/admin/reports/3","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-246 | admin | Layout smoke: /admin/obstructions at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Road advisories","url":"/admin/obstructions","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-247 | admin | Layout smoke: /admin/analytics at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Reports & analytics","url":"/admin/analytics","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-248 | admin | Layout smoke: /admin/audit-logs at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Audit logs","url":"/admin/audit-logs","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-249 | admin | Layout smoke: /admin/profile at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Account security","url":"/admin/profile","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-250 | admin | Layout smoke: /notifications at 360px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":360,"scroll":360,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":360} | PASSED | — |
| UI-251 | admin | Layout smoke: /admin/dashboard at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Transportation overview","url":"/admin/dashboard","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-252 | admin | Layout smoke: /admin/terminals at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Terminals","url":"/admin/terminals","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-253 | admin | Layout smoke: /admin/routes at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Routes","url":"/admin/routes","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-254 | admin | Layout smoke: /admin/fares at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Fares","url":"/admin/fares","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-255 | admin | Layout smoke: /admin/transportation-types at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Transportation types","url":"/admin/transportation-types","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-256 | admin | Layout smoke: /admin/availability at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Vehicle availability","url":"/admin/availability","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-257 | admin | Layout smoke: /admin/research at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Transportation Data Review","url":"/admin/research","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-258 | admin | Layout smoke: /admin/vehicles at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Vehicles","url":"/admin/vehicles","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-259 | admin | Layout smoke: /admin/assignments at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Assignments","url":"/admin/assignments","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-260 | admin | Layout smoke: /admin/drivers at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Drivers","url":"/admin/drivers","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-261 | admin | Layout smoke: /admin/users at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"User accounts","url":"/admin/users","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-262 | admin | Layout smoke: /admin/update-requests at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Information update requests","url":"/admin/update-requests","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-263 | admin | Layout smoke: /admin/reports at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Passenger reports","url":"/admin/reports","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-264 | admin | Layout smoke: /admin/reports/3 at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/admin/reports/3","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-265 | admin | Layout smoke: /admin/obstructions at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Road advisories","url":"/admin/obstructions","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-266 | admin | Layout smoke: /admin/analytics at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Reports & analytics","url":"/admin/analytics","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-267 | admin | Layout smoke: /admin/audit-logs at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Audit logs","url":"/admin/audit-logs","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-268 | admin | Layout smoke: /admin/profile at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Account security","url":"/admin/profile","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-269 | admin | Layout smoke: /notifications at 390px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":390,"scroll":390,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":390} | PASSED | — |
| UI-270 | admin | Layout smoke: /admin/dashboard at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Transportation overview","url":"/admin/dashboard","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-271 | admin | Layout smoke: /admin/terminals at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Terminals","url":"/admin/terminals","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-272 | admin | Layout smoke: /admin/routes at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Routes","url":"/admin/routes","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-273 | admin | Layout smoke: /admin/fares at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Fares","url":"/admin/fares","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-274 | admin | Layout smoke: /admin/transportation-types at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Transportation types","url":"/admin/transportation-types","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-275 | admin | Layout smoke: /admin/availability at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Vehicle availability","url":"/admin/availability","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-276 | admin | Layout smoke: /admin/research at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Transportation Data Review","url":"/admin/research","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-277 | admin | Layout smoke: /admin/vehicles at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Vehicles","url":"/admin/vehicles","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-278 | admin | Layout smoke: /admin/assignments at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Assignments","url":"/admin/assignments","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-279 | admin | Layout smoke: /admin/drivers at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Drivers","url":"/admin/drivers","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-280 | admin | Layout smoke: /admin/users at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"User accounts","url":"/admin/users","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-281 | admin | Layout smoke: /admin/update-requests at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Information update requests","url":"/admin/update-requests","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-282 | admin | Layout smoke: /admin/reports at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Passenger reports","url":"/admin/reports","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-283 | admin | Layout smoke: /admin/reports/3 at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/admin/reports/3","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-284 | admin | Layout smoke: /admin/obstructions at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Road advisories","url":"/admin/obstructions","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-285 | admin | Layout smoke: /admin/analytics at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Reports & analytics","url":"/admin/analytics","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-286 | admin | Layout smoke: /admin/audit-logs at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Audit logs","url":"/admin/audit-logs","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-287 | admin | Layout smoke: /admin/profile at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Account security","url":"/admin/profile","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-288 | admin | Layout smoke: /notifications at 768px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":768,"scroll":768,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":768} | PASSED | — |
| UI-289 | admin | Layout smoke: /admin/dashboard at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Transportation overview","url":"/admin/dashboard","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-290 | admin | Layout smoke: /admin/terminals at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Terminals","url":"/admin/terminals","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-291 | admin | Layout smoke: /admin/routes at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Routes","url":"/admin/routes","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-292 | admin | Layout smoke: /admin/fares at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Fares","url":"/admin/fares","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-293 | admin | Layout smoke: /admin/transportation-types at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Transportation types","url":"/admin/transportation-types","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-294 | admin | Layout smoke: /admin/availability at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Vehicle availability","url":"/admin/availability","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-295 | admin | Layout smoke: /admin/research at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Transportation Data Review","url":"/admin/research","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-296 | admin | Layout smoke: /admin/vehicles at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Vehicles","url":"/admin/vehicles","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-297 | admin | Layout smoke: /admin/assignments at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Assignments","url":"/admin/assignments","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-298 | admin | Layout smoke: /admin/drivers at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Drivers","url":"/admin/drivers","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-299 | admin | Layout smoke: /admin/users at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"User accounts","url":"/admin/users","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-300 | admin | Layout smoke: /admin/update-requests at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Information update requests","url":"/admin/update-requests","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-301 | admin | Layout smoke: /admin/reports at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Passenger reports","url":"/admin/reports","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-302 | admin | Layout smoke: /admin/reports/3 at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/admin/reports/3","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-303 | admin | Layout smoke: /admin/obstructions at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Road advisories","url":"/admin/obstructions","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-304 | admin | Layout smoke: /admin/analytics at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Reports & analytics","url":"/admin/analytics","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-305 | admin | Layout smoke: /admin/audit-logs at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Audit logs","url":"/admin/audit-logs","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-306 | admin | Layout smoke: /admin/profile at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Account security","url":"/admin/profile","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-307 | admin | Layout smoke: /notifications at 1024px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1024,"scroll":1024,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1024} | PASSED | — |
| UI-308 | admin | Layout smoke: /admin/dashboard at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Transportation overview","url":"/admin/dashboard","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-309 | admin | Layout smoke: /admin/terminals at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Terminals","url":"/admin/terminals","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-310 | admin | Layout smoke: /admin/routes at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Routes","url":"/admin/routes","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-311 | admin | Layout smoke: /admin/fares at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Fares","url":"/admin/fares","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-312 | admin | Layout smoke: /admin/transportation-types at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Transportation types","url":"/admin/transportation-types","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-313 | admin | Layout smoke: /admin/availability at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Vehicle availability","url":"/admin/availability","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-314 | admin | Layout smoke: /admin/research at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Transportation Data Review","url":"/admin/research","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-315 | admin | Layout smoke: /admin/vehicles at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Vehicles","url":"/admin/vehicles","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-316 | admin | Layout smoke: /admin/assignments at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Assignments","url":"/admin/assignments","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-317 | admin | Layout smoke: /admin/drivers at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Drivers","url":"/admin/drivers","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-318 | admin | Layout smoke: /admin/users at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"User accounts","url":"/admin/users","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-319 | admin | Layout smoke: /admin/update-requests at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Information update requests","url":"/admin/update-requests","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-320 | admin | Layout smoke: /admin/reports at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Passenger reports","url":"/admin/reports","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-321 | admin | Layout smoke: /admin/reports/3 at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/admin/reports/3","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-322 | admin | Layout smoke: /admin/obstructions at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Road advisories","url":"/admin/obstructions","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-323 | admin | Layout smoke: /admin/analytics at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Reports & analytics","url":"/admin/analytics","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-324 | admin | Layout smoke: /admin/audit-logs at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Audit logs","url":"/admin/audit-logs","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-325 | admin | Layout smoke: /admin/profile at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Account security","url":"/admin/profile","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-326 | admin | Layout smoke: /notifications at 1280px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1280,"scroll":1280,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1280} | PASSED | — |
| UI-327 | admin | Layout smoke: /admin/dashboard at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Transportation overview","url":"/admin/dashboard","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-328 | admin | Layout smoke: /admin/terminals at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Terminals","url":"/admin/terminals","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-329 | admin | Layout smoke: /admin/routes at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Routes","url":"/admin/routes","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-330 | admin | Layout smoke: /admin/fares at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Fares","url":"/admin/fares","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-331 | admin | Layout smoke: /admin/transportation-types at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Transportation types","url":"/admin/transportation-types","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-332 | admin | Layout smoke: /admin/availability at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Vehicle availability","url":"/admin/availability","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-333 | admin | Layout smoke: /admin/research at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Transportation Data Review","url":"/admin/research","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-334 | admin | Layout smoke: /admin/vehicles at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Vehicles","url":"/admin/vehicles","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-335 | admin | Layout smoke: /admin/assignments at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Assignments","url":"/admin/assignments","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-336 | admin | Layout smoke: /admin/drivers at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Drivers","url":"/admin/drivers","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-337 | admin | Layout smoke: /admin/users at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"User accounts","url":"/admin/users","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-338 | admin | Layout smoke: /admin/update-requests at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Information update requests","url":"/admin/update-requests","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-339 | admin | Layout smoke: /admin/reports at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Passenger reports","url":"/admin/reports","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-340 | admin | Layout smoke: /admin/reports/3 at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/admin/reports/3","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-341 | admin | Layout smoke: /admin/obstructions at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Road advisories","url":"/admin/obstructions","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-342 | admin | Layout smoke: /admin/analytics at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Reports & analytics","url":"/admin/analytics","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-343 | admin | Layout smoke: /admin/audit-logs at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Audit logs","url":"/admin/audit-logs","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-344 | admin | Layout smoke: /admin/profile at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Account security","url":"/admin/profile","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-345 | admin | Layout smoke: /notifications at 1440px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1440,"scroll":1440,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1440} | PASSED | — |
| UI-346 | admin | Layout smoke: /admin/dashboard at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Transportation overview","url":"/admin/dashboard","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-347 | admin | Layout smoke: /admin/terminals at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Terminals","url":"/admin/terminals","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-348 | admin | Layout smoke: /admin/routes at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Routes","url":"/admin/routes","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-349 | admin | Layout smoke: /admin/fares at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Fares","url":"/admin/fares","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-350 | admin | Layout smoke: /admin/transportation-types at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Transportation types","url":"/admin/transportation-types","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-351 | admin | Layout smoke: /admin/availability at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Vehicle availability","url":"/admin/availability","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-352 | admin | Layout smoke: /admin/research at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Transportation Data Review","url":"/admin/research","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-353 | admin | Layout smoke: /admin/vehicles at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Vehicles","url":"/admin/vehicles","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-354 | admin | Layout smoke: /admin/assignments at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Assignments","url":"/admin/assignments","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-355 | admin | Layout smoke: /admin/drivers at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Drivers","url":"/admin/drivers","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-356 | admin | Layout smoke: /admin/users at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"User accounts","url":"/admin/users","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-357 | admin | Layout smoke: /admin/update-requests at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Information update requests","url":"/admin/update-requests","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-358 | admin | Layout smoke: /admin/reports at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Passenger reports","url":"/admin/reports","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-359 | admin | Layout smoke: /admin/reports/3 at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Report AUDIT-SYNTHETIC-REPORT","url":"/admin/reports/3","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-360 | admin | Layout smoke: /admin/obstructions at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Road advisories","url":"/admin/obstructions","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-361 | admin | Layout smoke: /admin/analytics at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Reports & analytics","url":"/admin/analytics","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-362 | admin | Layout smoke: /admin/audit-logs at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Audit logs","url":"/admin/audit-logs","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-363 | admin | Layout smoke: /admin/profile at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Account security","url":"/admin/profile","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| UI-364 | admin | Layout smoke: /notifications at 1920px | Expected navigation/layout or named interaction assertion succeeds | {"viewport":1920,"scroll":1920,"title":"Notifications","url":"/notifications","cropped":[],"alerts":[],"width":1920} | PASSED | — |
| MODAL-terminals | admin | Open and fit terminals dialog at 360px | Expected navigation/layout or named interaction assertion succeeds | {"width":360,"scroll":360,"fields":[{"label":":r17:","required":true,"visible":true},{"label":":r19:","required":false,"visible":true},{"label":"","required":false,"visible":true},{"label":"","required":false,"visible":true},{"label":"","required":false,"visible":true},{"label":":r1b:","required":false,"visible":true},{"label":":r1d:","required":false,"visible":true},{"label":":r1f:","required":false,"visible":tru… | PASSED | — |
| MODAL-routes | admin | Open and fit routes dialog at 360px | Expected navigation/layout or named interaction assertion succeeds | {"width":360,"scroll":360,"fields":[{"label":":rl:","required":true,"visible":true},{"label":":rn:","required":true,"visible":true},{"label":":rr:","required":true,"visible":true},{"label":":rt:","required":true,"visible":true},{"label":":rv:","required":false,"visible":true},{"label":":r11:","required":false,"visible":true},{"label":"","required":false,"visible":true},{"label":":r15:","required":false,"visible":t… | PASSED | — |
| MODAL-fares | admin | Open and fit fares dialog at 360px | Expected navigation/layout or named interaction assertion succeeds | {"width":360,"scroll":360,"fields":[{"label":":r3:","required":true,"visible":true},{"label":":r7:","required":true,"visible":true},{"label":":r9:","required":true,"visible":true},{"label":":rb:","required":false,"visible":true},{"label":":rd:","required":true,"visible":true},{"label":":rf:","required":false,"visible":true},{"label":":rh:","required":false,"visible":true},{"label":":rj:","required":false,"visible"… | PASSED | — |
| MODAL-vehicles | admin | Open and fit vehicles dialog at 360px | Expected navigation/layout or named interaction assertion succeeds | {"width":360,"scroll":360,"fields":[{"label":":r5:","required":true,"visible":true},{"label":":r7:","required":true,"visible":true},{"label":":r9:","required":false,"visible":true},{"label":":rb:","required":false,"visible":true},{"label":":rd:","required":false,"visible":true},{"label":":rf:","required":false,"visible":true}],"text":"Add vehicleBasic InformationPlate / body number *Vehicle type *Select…TricycleJe… | PASSED | — |
| MODAL-assignments | admin | Open and fit assignments dialog at 360px | Expected navigation/layout or named interaction assertion succeeds | {"width":360,"scroll":360,"fields":[{"label":":r7:","required":true,"visible":true},{"label":":rb:","required":true,"visible":true},{"label":":rf:","required":false,"visible":true},{"label":":rj:","required":false,"visible":true},{"label":":rl:","required":true,"visible":true},{"label":":rn:","required":false,"visible":true},{"label":":rp:","required":false,"visible":true}],"text":"New assignmentBasic InformationA… | PASSED | — |
| MODAL-drivers | admin | Open and fit drivers dialog at 360px | Expected navigation/layout or named interaction assertion succeeds | {"width":360,"scroll":360,"fields":[{"label":":r5:","required":true,"visible":true},{"label":":r7:","required":true,"visible":true},{"label":":r9:","required":true,"visible":true},{"label":":rb:","required":true,"visible":true},{"label":":rf:","required":false,"visible":true},{"label":":rh:","required":false,"visible":true},{"label":":rj:","required":false,"visible":true}],"text":"Add driverBasic InformationDriver… | PASSED | — |
| FLOW-REVERSE | routing | Reverse journey shows return direction and opens its map | Named browser interaction succeeds | {"text":"Naic to Maragondon\n0 transfers\nTricycle\nNaic to Maragondon\n\nMaragondon, Cavite, Calabarzon, 4112, Philippines  NC TODA — BDO Naic\n\nConfirm the fare for these stops with the operator.\n\nBoard at Maragondon, Cavite, Calabarzon, 4112, Philippines · 7.0 km · 18 min driving estimate · Return direction\n\nNo driver availability reports yet (unreported).\n\nView Route\nView journey map\nGet Directions","… | PASSED | — |
| FLOW-REGISTER | authentication | Commuter registration, refresh persistence and logout work in the browser | Named browser interaction succeeds | Registration redirected correctly; refresh retained session; logout returned home. | PASSED | — |
| FLOW-DRIVER-REGISTER | authentication | Driver registration reaches pending screen and blocks dashboard | Named browser interaction succeeds | Registered pending driver redirected away from operational dashboard. | PASSED | — |
| FLOW-MAP-EDIT | admin | Route editor restores saved endpoint pins and road geometry | Named browser interaction succeeds | {"text":"Edit route\nBasic Information\nTransportation type *\nSelect…\nTricycle\nJeepney\nBus\nRoute name *\nOrigin terminal *\n\nSelect an active terminal in Naic.\n\nDestination terminal or location *\nSearch destination\nFare (optional, ₱)\nOperational status\nActive\nInactive\nSuggested road route\n\nSelect an origin and destination. NaicGo will automatically generate the suggested route along existing roads.… | PASSED | — |
| AXE-001 | guest | WCAG A/AA scan / at 390px | No violations in selected axe WCAG tags | color-contrast (4 nodes) | FAILED | MEDIUM |
| AXE-002 | guest | WCAG A/AA scan /routes at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-003 | guest | WCAG A/AA scan /terminals at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-004 | guest | WCAG A/AA scan /transport/bus at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-005 | guest | WCAG A/AA scan /transport/jeepney at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-006 | guest | WCAG A/AA scan /transport/tricycle at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-007 | guest | WCAG A/AA scan /fares at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-008 | guest | WCAG A/AA scan /advisories at 390px | No violations in selected axe WCAG tags | color-contrast (4 nodes) | FAILED | MEDIUM |
| AXE-009 | guest | WCAG A/AA scan /about at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-010 | guest | WCAG A/AA scan /contact at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-011 | guest | WCAG A/AA scan /privacy at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-012 | guest | WCAG A/AA scan /terms at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-013 | guest | WCAG A/AA scan /login at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-014 | guest | WCAG A/AA scan /register at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-015 | guest | WCAG A/AA scan /register/driver at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-016 | guest | WCAG A/AA scan /forgot-password at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-017 | guest | WCAG A/AA scan /reset-password at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-018 | guest | WCAG A/AA scan /verify-email at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-019 | guest | WCAG A/AA scan /missing-page at 390px | No violations in selected axe WCAG tags | color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-020 | guest | WCAG A/AA scan /terminals/19 at 390px | No violations in selected axe WCAG tags | aria-command-name (1 nodes); color-contrast (3 nodes) | FAILED | MEDIUM |
| AXE-021 | guest | WCAG A/AA scan /routes/11 at 390px | No violations in selected axe WCAG tags | No automated violations; 27 rules passed | PASSED | — |
| AXE-022 | commuter | WCAG A/AA scan /commuter/dashboard at 390px | No violations in selected axe WCAG tags | No automated violations; 26 rules passed | PASSED | — |
| AXE-023 | commuter | WCAG A/AA scan /commuter/profile at 390px | No violations in selected axe WCAG tags | No automated violations; 24 rules passed | PASSED | — |
| AXE-024 | commuter | WCAG A/AA scan /commuter/reports at 390px | No violations in selected axe WCAG tags | No automated violations; 22 rules passed | PASSED | — |
| AXE-025 | commuter | WCAG A/AA scan /commuter/reports/new at 390px | No violations in selected axe WCAG tags | No automated violations; 23 rules passed | PASSED | — |
| AXE-026 | commuter | WCAG A/AA scan /commuter/reports/3 at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-027 | commuter | WCAG A/AA scan /notifications at 390px | No violations in selected axe WCAG tags | No automated violations; 21 rules passed | PASSED | — |
| AXE-028 | driver | WCAG A/AA scan /driver/dashboard at 390px | No violations in selected axe WCAG tags | No automated violations; 21 rules passed | PASSED | — |
| AXE-029 | driver | WCAG A/AA scan /driver/vehicles at 390px | No violations in selected axe WCAG tags | No automated violations; 19 rules passed | PASSED | — |
| AXE-030 | driver | WCAG A/AA scan /driver/assignments at 390px | No violations in selected axe WCAG tags | No automated violations; 22 rules passed | PASSED | — |
| AXE-031 | driver | WCAG A/AA scan /driver/update-requests at 390px | No violations in selected axe WCAG tags | No automated violations; 19 rules passed | PASSED | — |
| AXE-032 | driver | WCAG A/AA scan /driver/profile at 390px | No violations in selected axe WCAG tags | No automated violations; 23 rules passed | PASSED | — |
| AXE-033 | driver | WCAG A/AA scan /notifications at 390px | No violations in selected axe WCAG tags | No automated violations; 21 rules passed | PASSED | — |
| AXE-034 | admin | WCAG A/AA scan /admin/dashboard at 390px | No violations in selected axe WCAG tags | No automated violations; 21 rules passed | PASSED | — |
| AXE-035 | admin | WCAG A/AA scan /admin/terminals at 390px | No violations in selected axe WCAG tags | No automated violations; 27 rules passed | PASSED | — |
| AXE-036 | admin | WCAG A/AA scan /admin/routes at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-037 | admin | WCAG A/AA scan /admin/fares at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-038 | admin | WCAG A/AA scan /admin/transportation-types at 390px | No violations in selected axe WCAG tags | No automated violations; 24 rules passed | PASSED | — |
| AXE-039 | admin | WCAG A/AA scan /admin/availability at 390px | No violations in selected axe WCAG tags | No automated violations; 19 rules passed | PASSED | — |
| AXE-040 | admin | WCAG A/AA scan /admin/research at 390px | No violations in selected axe WCAG tags | No automated violations; 24 rules passed | PASSED | — |
| AXE-041 | admin | WCAG A/AA scan /admin/vehicles at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-042 | admin | WCAG A/AA scan /admin/assignments at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-043 | admin | WCAG A/AA scan /admin/drivers at 390px | No violations in selected axe WCAG tags | No automated violations; 24 rules passed | PASSED | — |
| AXE-044 | admin | WCAG A/AA scan /admin/users at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-045 | admin | WCAG A/AA scan /admin/update-requests at 390px | No violations in selected axe WCAG tags | No automated violations; 19 rules passed | PASSED | — |
| AXE-046 | admin | WCAG A/AA scan /admin/reports at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-047 | admin | WCAG A/AA scan /admin/reports/3 at 390px | No violations in selected axe WCAG tags | No automated violations; 26 rules passed | PASSED | — |
| AXE-048 | admin | WCAG A/AA scan /admin/obstructions at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-049 | admin | WCAG A/AA scan /admin/analytics at 390px | No violations in selected axe WCAG tags | No automated violations; 26 rules passed | PASSED | — |
| AXE-050 | admin | WCAG A/AA scan /admin/audit-logs at 390px | No violations in selected axe WCAG tags | No automated violations; 25 rules passed | PASSED | — |
| AXE-051 | admin | WCAG A/AA scan /admin/profile at 390px | No violations in selected axe WCAG tags | No automated violations; 23 rules passed | PASSED | — |
| AXE-052 | admin | WCAG A/AA scan /notifications at 390px | No violations in selected axe WCAG tags | No automated violations; 21 rules passed | PASSED | — |
| SYNTAX-001 | Backend syntax | server/src/app.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-002 | Backend syntax | server/src/config/db.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-003 | Backend syntax | server/src/config/env.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-004 | Backend syntax | server/src/controllers/adminPeople.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-005 | Backend syntax | server/src/controllers/adminReports.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-006 | Backend syntax | server/src/controllers/adminTransport.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-007 | Backend syntax | server/src/controllers/auth.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-008 | Backend syntax | server/src/controllers/commuter.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-009 | Backend syntax | server/src/controllers/driver.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-010 | Backend syntax | server/src/controllers/notification.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-011 | Backend syntax | server/src/controllers/public.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-012 | Backend syntax | server/src/middleware/auth.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-013 | Backend syntax | server/src/middleware/common.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-014 | Backend syntax | server/src/modules/account/commuter-profile.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-015 | Backend syntax | server/src/modules/account/driver-profile.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-016 | Backend syntax | server/src/modules/account/profile.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-017 | Backend syntax | server/src/modules/admin/admin-options.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-018 | Backend syntax | server/src/modules/advisories/admin-advisories.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-019 | Backend syntax | server/src/modules/advisories/obstruction.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-020 | Backend syntax | server/src/modules/advisories/public-advisories.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-021 | Backend syntax | server/src/modules/analytics/analytics.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-022 | Backend syntax | server/src/modules/assignments/admin-assignments.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-023 | Backend syntax | server/src/modules/assignments/assignment-access.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-024 | Backend syntax | server/src/modules/assignments/assignment.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-025 | Backend syntax | server/src/modules/assignments/assignment.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-026 | Backend syntax | server/src/modules/assignments/driver-assignments.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-027 | Backend syntax | server/src/modules/audit/audit.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-028 | Backend syntax | server/src/modules/auth/auth.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-029 | Backend syntax | server/src/modules/auth/auth.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-030 | Backend syntax | server/src/modules/complaints/admin-complaints.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-031 | Backend syntax | server/src/modules/complaints/commuter-complaints.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-032 | Backend syntax | server/src/modules/complaints/complaint.constants.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-033 | Backend syntax | server/src/modules/complaints/complaint.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-034 | Backend syntax | server/src/modules/dashboard/admin-dashboard.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-035 | Backend syntax | server/src/modules/dashboard/driver-dashboard.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-036 | Backend syntax | server/src/modules/dashboard/public-overview.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-037 | Backend syntax | server/src/modules/drivers/admin-drivers.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-038 | Backend syntax | server/src/modules/drivers/driver-account.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-039 | Backend syntax | server/src/modules/drivers/driver-decision.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-040 | Backend syntax | server/src/modules/fares/admin-fares.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-041 | Backend syntax | server/src/modules/fares/fare-engine.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-042 | Backend syntax | server/src/modules/fares/fare-publication.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-043 | Backend syntax | server/src/modules/fares/fare.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-044 | Backend syntax | server/src/modules/fares/pdf-extractor.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-045 | Backend syntax | server/src/modules/fares/public-fares.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-046 | Backend syntax | server/src/modules/notifications/notification.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-047 | Backend syntax | server/src/modules/routes/admin-routes.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-048 | Backend syntax | server/src/modules/routes/journey.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-049 | Backend syntax | server/src/modules/routes/osrm.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-050 | Backend syntax | server/src/modules/routes/public-routes.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-051 | Backend syntax | server/src/modules/routes/road-request.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-052 | Backend syntax | server/src/modules/routes/route-boarding.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-053 | Backend syntax | server/src/modules/routes/route-path.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-054 | Backend syntax | server/src/modules/routes/route-path.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-055 | Backend syntax | server/src/modules/routes/route.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-056 | Backend syntax | server/src/modules/routes/route.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-057 | Backend syntax | server/src/modules/routes/tricycle-routing.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-058 | Backend syntax | server/src/modules/terminals/admin-terminals.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-059 | Backend syntax | server/src/modules/terminals/coordinate-import.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-060 | Backend syntax | server/src/modules/terminals/coordinate-import.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-061 | Backend syntax | server/src/modules/terminals/directions.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-062 | Backend syntax | server/src/modules/terminals/directions.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-063 | Backend syntax | server/src/modules/terminals/directions.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-064 | Backend syntax | server/src/modules/terminals/duplicate.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-065 | Backend syntax | server/src/modules/terminals/geocoding.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-066 | Backend syntax | server/src/modules/terminals/geocoding.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-067 | Backend syntax | server/src/modules/terminals/naic-boundary.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-068 | Backend syntax | server/src/modules/terminals/operators.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-069 | Backend syntax | server/src/modules/terminals/public-terminals.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-070 | Backend syntax | server/src/modules/terminals/research-import.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-071 | Backend syntax | server/src/modules/terminals/research-pipeline.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-072 | Backend syntax | server/src/modules/terminals/research-pipeline.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-073 | Backend syntax | server/src/modules/terminals/research-suggestions.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-074 | Backend syntax | server/src/modules/terminals/terminal-connections.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-075 | Backend syntax | server/src/modules/terminals/terminal-events.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-076 | Backend syntax | server/src/modules/terminals/terminal-policy.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-077 | Backend syntax | server/src/modules/terminals/terminal-research.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-078 | Backend syntax | server/src/modules/terminals/terminal.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-079 | Backend syntax | server/src/modules/terminals/terminal.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-080 | Backend syntax | server/src/modules/transport/admin-types.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-081 | Backend syntax | server/src/modules/transport/cleanup.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-082 | Backend syntax | server/src/modules/transport/completion-dataset.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-083 | Backend syntax | server/src/modules/transport/completion-import.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-084 | Backend syntax | server/src/modules/transport/completion-model.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-085 | Backend syntax | server/src/modules/transport/completion-refresh.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-086 | Backend syntax | server/src/modules/transport/completion-review.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-087 | Backend syntax | server/src/modules/transport/completion-runner.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-088 | Backend syntax | server/src/modules/transport/completion.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-089 | Backend syntax | server/src/modules/transport/public-transport.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-090 | Backend syntax | server/src/modules/update-requests/admin-update-requests.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-091 | Backend syntax | server/src/modules/update-requests/create-update.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-092 | Backend syntax | server/src/modules/update-requests/driver-update-requests.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-093 | Backend syntax | server/src/modules/update-requests/review-update.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-094 | Backend syntax | server/src/modules/users/admin-users.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-095 | Backend syntax | server/src/modules/users/user-status.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-096 | Backend syntax | server/src/modules/vehicles/admin-vehicles.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-097 | Backend syntax | server/src/modules/vehicles/availability.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-098 | Backend syntax | server/src/modules/vehicles/availability.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-099 | Backend syntax | server/src/modules/vehicles/driver-vehicle.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-100 | Backend syntax | server/src/modules/vehicles/driver-vehicles.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-101 | Backend syntax | server/src/modules/vehicles/public-availability.controller.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-102 | Backend syntax | server/src/modules/vehicles/vehicle.validators.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-103 | Backend syntax | server/src/routes/admin.routes.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-104 | Backend syntax | server/src/routes/auth.routes.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-105 | Backend syntax | server/src/routes/commuter.routes.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-106 | Backend syntax | server/src/routes/driver.routes.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-107 | Backend syntax | server/src/routes/index.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-108 | Backend syntax | server/src/routes/notifications.routes.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-109 | Backend syntax | server/src/routes/public.routes.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-110 | Backend syntax | server/src/scripts/cleanupTransportation.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-111 | Backend syntax | server/src/scripts/completeTransportData.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-112 | Backend syntax | server/src/scripts/correctTerminalImportAudit.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-113 | Backend syntax | server/src/scripts/createAdmin.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-114 | Backend syntax | server/src/scripts/importRouteCandidates.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-115 | Backend syntax | server/src/scripts/importTerminalCoordinates.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-116 | Backend syntax | server/src/scripts/importTerminalResearch.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-117 | Backend syntax | server/src/scripts/importTransportEvidence.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-118 | Backend syntax | server/src/scripts/inspectTerminals.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-119 | Backend syntax | server/src/scripts/migratePracticalTransport.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-120 | Backend syntax | server/src/scripts/migrateRouteFinder.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-121 | Backend syntax | server/src/scripts/migrateSimplification.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-122 | Backend syntax | server/src/scripts/migrateTerminalPublication.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-123 | Backend syntax | server/src/scripts/migrateTerminals.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-124 | Backend syntax | server/src/scripts/runResearchPipeline.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-125 | Backend syntax | server/src/scripts/seedDemoUsers.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-126 | Backend syntax | server/src/scripts/seedOperationalAndDemoData.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-127 | Backend syntax | server/src/scripts/testBackupRestore.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-128 | Backend syntax | server/src/scripts/verifyTerminalPublication.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-129 | Backend syntax | server/src/scripts/verifyTransportCleanup.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-130 | Backend syntax | server/src/scripts/verifyTransportCompletion.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-131 | Backend syntax | server/src/server.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-132 | Backend syntax | server/src/services/availability.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-133 | Backend syntax | server/src/services/route.service.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-134 | Backend syntax | server/src/shared/middleware/auth.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-135 | Backend syntax | server/src/shared/middleware/common.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-136 | Backend syntax | server/src/shared/utils/audit.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-137 | Backend syntax | server/src/shared/utils/backup.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-138 | Backend syntax | server/src/shared/utils/evidence.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-139 | Backend syntax | server/src/shared/utils/http.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-140 | Backend syntax | server/src/shared/utils/mailer.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-141 | Backend syntax | server/src/shared/utils/notify.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-142 | Backend syntax | server/src/shared/utils/publication.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-143 | Backend syntax | server/src/shared/utils/records.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-144 | Backend syntax | server/src/shared/utils/tokens.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-145 | Backend syntax | server/src/shared/validation/admin.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-146 | Backend syntax | server/src/shared/validation/driver.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-147 | Backend syntax | server/src/shared/validation/index.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-148 | Backend syntax | server/src/shared/validation/rules.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-149 | Backend syntax | server/src/utils/audit.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-150 | Backend syntax | server/src/utils/evidence.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-151 | Backend syntax | server/src/utils/http.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-152 | Backend syntax | server/src/utils/mailer.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-153 | Backend syntax | server/src/utils/notify.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-154 | Backend syntax | server/src/utils/tokens.js | node --check succeeds | Compiled cleanly | PASSED | — |
| SYNTAX-155 | Backend syntax | server/src/validators/index.js | node --check succeeds | Compiled cleanly | PASSED | — |
| LINT-CLIENT | Static analysis | Frontend custom lint | Syntax/import checks succeed | 187 modules compiled; 919 local imports verified | PASSED | — |
| BUILD-CLIENT | Build | Production Vite build | Production assets compile | 1773 modules transformed; build succeeded; output isolated in audit-artifacts/client-dist | PASSED | — |
| DEPS-SERVER | Dependency security | server dependency vulnerability scan | No unresolved high/moderate advisories | {"info":0,"low":0,"moderate":0,"high":1,"critical":0,"total":1} | FAILED | HIGH |
| DEPS-CLIENT | Dependency security | client dependency vulnerability scan | No unresolved high/moderate advisories | {"info":0,"low":0,"moderate":3,"high":1,"critical":0,"total":4} | FAILED | HIGH |
| DB-FK | Database | Installed foreign-key reference integrity | Named data-integrity condition holds | 85 FK reference scans; 0 orphan sets | PASSED | — |
| DB-STOPS | Database | Installed stop coordinates | Named data-integrity condition holds | 0 invalid/missing coordinate pairs | PASSED | — |
| DB-TERMINAL-DUP | Database | Duplicate normalized terminal names | Named data-integrity condition holds | 0 duplicate groups | PASSED | — |
| DB-FARE-DUP | Database | Duplicate current fare scopes | Named data-integrity condition holds | 0 duplicate groups | PASSED | — |
| DB-FARE-STOPS | Database | Fare-stop route consistency | Named data-integrity condition holds | 0 cross-route stop references | PASSED | — |
| DB-ASSIGN-TYPE | Database | Assignment transportation-type consistency | Named data-integrity condition holds | 0 mismatches | PASSED | — |
| DB-DEMO | Database | Demo flags absent from installed transport records | Named data-integrity condition holds | {"terminals":0,"routes":0,"vehicles":0,"road_obstruction_reports":0} | PASSED | — |
| DB-HASH | Database | Password storage uses bcrypt | Named data-integrity condition holds | 8 accounts; 0 non-bcrypt hashes | PASSED | — |
| LIMIT-SMTP | Authentication | Real email verification/reset delivery | Mailbox receives messages | No SMTP configured; synthetic fallback only | BLOCKED | HIGH |
| LIMIT-SURVEY | Maps | Field accuracy of all terminal coordinates | Pins independently match a municipal/on-site survey | No field survey or municipal coordinate sign-off available | BLOCKED | MEDIUM |
| LIMIT-SERVICE | Maps/routes | Actual authorized service alignment and reverse operation | Operators/municipality confirm permitted roads and direction | Road geometry succeeded; operator authorization not independently established | BLOCKED | MEDIUM |
| LIMIT-TARIFF | Fares | Real official distance tariff applicability | Authoritative matrices and route-specific applicability produce verified quotes | Installed route_fare_rules has zero links; no independent tariff approval in this audit | BLOCKED | MEDIUM |
| LIMIT-PROD | Deployment | Production TLS/proxy/cookie/header configuration | Deployed environment meets security requirements | No production hosting environment tested | BLOCKED | HIGH |
| LIMIT-PROD-E2E | Frontend | Production-bundle end-to-end behavior | Built artifact works through the actual deployment stack | Build passed; browser tests used Vite development serving | NOT TESTED | MEDIUM |
| LIMIT-CROSSBROWSER | UI | Firefox/Safari/WebKit compatibility | All workflows operate across engines | Only installed Edge/Chromium was exercised | NOT TESTED | MEDIUM |
| LIMIT-DEVICES | Mobile | Physical Android/iOS interaction | Touch keyboard, rotation and geolocation work on devices | Requested viewport sizes exercised; no physical devices available | NOT TESTED | MEDIUM |
| LIMIT-SCREENREADER | Accessibility | Full assistive-technology operation | Screen reader and keyboard user can complete every workflow | axe and selected keyboard controls tested; no full screen-reader session | NOT TESTED | MEDIUM |
| LIMIT-LOAD | Performance | Representative concurrent production load | Latency/error rates meet agreed SLOs | Only small local serial timing samples; no agreed production SLO/load profile | NOT TESTED | MEDIUM |
| LIMIT-SOAK | Performance | Long-duration heap/resource stability | No leaks under sustained use | Cleanup code inspected; no long-running heap/soak profile | NOT TESTED | MEDIUM |
| LIMIT-DB-RESTART | Database | Persistence across a real MySQL service restart | Installed data survives restart | Refresh/API persistence and isolated restore tested; real shared MySQL was not stopped | NOT TESTED | MEDIUM |
| LIMIT-MIGRATION-HISTORY | Database | Every historical migration from every prior schema | All supported upgrade paths succeed | Fresh schema and installed semantic column parity passed; full historical upgrade matrix not executed | NOT TESTED | MEDIUM |
| LIMIT-UI-CRUD | Admin | Every CRUD save/edit/delete path through browser forms | Each UI action commits, refreshes and validates correctly | API CRUD suites passed and six create dialogs opened; every browser form commit was not exercised | NOT TESTED | MEDIUM |
| LIMIT-LIVE-IMPORT | Research | Full online research/import/review through browser | All source refreshes and review workflows work against live services | Isolated import/review regression tests passed; full live source campaign not repeated | NOT TESTED | MEDIUM |
| LIMIT-MULTINODE | Synchronization | Cross-device/multi-process transport synchronization | Updates propagate across deployment nodes/devices | Local event unit tests and local browser updates exercised; distributed deployment not tested | NOT TESTED | MEDIUM |
| LIMIT-EXPLOITS | Dependency security | End-to-end exploitation of all registry advisories | Reachability established safely per advisory | Version exposure confirmed; destructive/external exploit campaigns not performed | NOT TESTED | HIGH |
| SCOPE-GPS | Driver/maps | Real-time GPS tracking and guaranteed arrival time | Outside the documented product scope | Not implemented by design; not a discovered defect | NOT IMPLEMENTED | — |

## Appendix B — Evidence index

| Artifact | Purpose |
|---|---|
| [audit-summary.json](audit-artifacts/audit-summary.json) | Machine-readable final counts |
| [findings.json](audit-artifacts/findings.json) | Structured finding details and exact source line references |
| [test-results.json](audit-artifacts/test-results.json) | Complete unique final assertion ledger |
| [environment.json](audit-artifacts/environment.json) | 568-file initial inventory/hash and sanitized environment metadata |
| [database-before.json](audit-artifacts/database-before.json) | Installed data, indexes, integrity scans and query plans |
| [database-after.json](audit-artifacts/database-after.json) | Final read-only installed-data snapshot |
| [integrity-results.json](audit-artifacts/integrity-results.json) | 37 table hashes and 568-file preservation result |
| [server-tests.log](audit-artifacts/server-tests.log) | 177 original server test passes |
| [client-tests.log](audit-artifacts/client-tests.log) | 16 original frontend test passes |
| [api-security-results.json](audit-artifacts/api-security-results.json) | 254 targeted API/access/security assertions |
| [api-extra-results.json](audit-artifacts/api-extra-results.json) | Additional boundary/date/eligibility/verification checks |
| [browser-results.json](audit-artifacts/browser-results.json) | 364 page-width cases, six dialogs, interactions and 52 axe scans |
| [browser-followup-results.json](audit-artifacts/browser-followup-results.json) | Corrected popup target, registration/refresh/logout, pending driver, reverse journey and editor checks |
| [browser-state-results.json](audit-artifacts/browser-state-results.json) | Fare failure, React escaping and driver-status persistence |
| [transport-data-results.json](audit-artifacts/transport-data-results.json) | Nine saved paths/search/direction tests, service coverage and timing |
| [live-routing-results.json](audit-artifacts/live-routing-results.json) | Live OSRM/Valhalla/walking/tile evidence |
| [geocoder-live-results.json](audit-artifacts/geocoder-live-results.json) | Live configured submitted-address lookup |
| [backup-schema-results.json](audit-artifacts/backup-schema-results.json) | 37-table isolated restore and semantic column parity |
| [database-failure-results.json](audit-artifacts/database-failure-results.json) | Unavailable database, JSON parsing and missing endpoint responses |
| [server-npm-audit.json](audit-artifacts/server-npm-audit.json) | Saved npm backend advisory response |
| [client-npm-audit.json](audit-artifacts/client-npm-audit.json) | Saved npm frontend advisory response |
| [structure-results.json](audit-artifacts/structure-results.json) | Backend syntax checks and conservative import reachability |
| [screenshots](audit-artifacts/screenshots/) | Responsive page/dialog and selected state evidence |
| [cleanup-results.json](audit-artifacts/cleanup-results.json) | Temporary schema and fixture-credential cleanup |
| [COMMAND_LOG.md](audit-artifacts/COMMAND_LOG.md) | Execution notes, corrected attempts and reproduction commands |
