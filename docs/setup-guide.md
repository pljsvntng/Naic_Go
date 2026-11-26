# NaicGo — Windows Setup Guide

Tested target: Windows 10/11, Node.js 20 or 22 LTS, XAMPP 8.x (MariaDB 10.4+), Visual Studio Code.

---

## 1. Install the prerequisites

| Software | Where | Notes |
|---|---|---|
| Node.js LTS (20 or 22) | https://nodejs.org | Includes `npm`. Verify: `node -v` and `npm -v` |
| XAMPP | https://www.apachefriends.org | Only **MySQL** is required. Apache is only needed for phpMyAdmin |
| Visual Studio Code | https://code.visualstudio.com | Optional but recommended |

> `bcrypt` ships prebuilt Windows binaries for current Node LTS versions, so no C++ build tools are normally needed. If `npm install` reports a `node-gyp` error, install the **"Desktop development with C++"** workload from Visual Studio Build Tools and run `npm install` again.

## 2. Start MySQL

1. Open **XAMPP Control Panel** (run as administrator the first time).
2. Click **Start** beside **MySQL** (and **Apache** if you want phpMyAdmin).
3. The MySQL port should show **3306**.

## 3. Create the database

Open **Command Prompt** in the project folder (e.g. `C:\Projects\naicgo`).

```bat
C:\xampp\mysql\bin\mysql.exe -u root < database\naicgo_db.sql
```

> If your MySQL root user has a password, add `-p` and type it when asked:
> `C:\xampp\mysql\bin\mysql.exe -u root -p < database\naicgo_db.sql`

`naicgo_db.sql` creates `naicgo_db`, its 37 tables, and the supported vehicle categories. Use it for a fresh installation. It does not drop an existing database; it is not an upgrade script or a live-data backup.

### Transportation records

Demo transportation seeds are disabled. Fresh installations contain vehicle-type reference data only. Import sourced candidates as private drafts and review their evidence before publication.

### Alternative: phpMyAdmin

1. Browse to http://localhost/phpmyadmin
2. **Import** tab → choose `database/naicgo_db.sql` → **Import** (no database needs to be selected first).
3. Create an administrator and review sourced transportation candidates. Do not import testing fixtures.

## 4. Configure and start the backend

### Existing database: terminal form upgrade

If `naicgo_db` was created before the enhanced terminal form, back it up, select it in phpMyAdmin, and import [database/migrations/001_terminal_details.sql](../database/migrations/001_terminal_details.sql) **once**. This adds the operating schedule, verification source, and reviewer columns while preserving existing terminal records. Do not reimport the full database file for an upgrade. Fresh installations using the current `database/naicgo_db.sql` already include these columns and must skip this migration.

Alternatively, from `server/`, run `npm.cmd run migrate:terminals` for a read-only schema check. Run `npm.cmd run migrate:terminals -- --apply` to create and validate a full SQL backup first, add only missing terminal fields/constraints, and compare existing terminal records afterward. This command uses `server/.env` and only accepts local `naicgo_db`; XAMPP's `mysqldump.exe` is the default backup tool (`MYSQLDUMP_PATH` can override its path). Backups and checksum reports are saved in `database/backups/`, which is excluded from Git. Re-running the command recognizes an already-applied migration. A backup is validated as a completed dump containing every table; this does not constitute a tested restore.

The administrator terminal form now supports clicking/dragging a Leaflet map pin, entering coordinates manually, and requesting device location through the browser. Device location requires permission and localhost or HTTPS. The pin does not mark a record verified.

Barangay suggestions come from non-demo records already in the database; administrators can enter another barangay. Operating hours can be left undocumented, entered as a custom description, or selected by day and opening/closing times. Closing before opening is displayed as the next day. Existing custom hours are preserved when editing.

Similar names and pins within 100 metres produce review warnings. Exact normalized-name duplicates are rejected. Nearby terminals can be separate legitimate locations; the administrator can acknowledge the warning and save. Verified terminals require paired coordinates, a source/evidence reference, and a non-future verification date. The server records the signed-in administrator as reviewer. Changing location details in the form returns a verified record to unverified for review. Historical verified records without a source need one when next saved as verified.

Run `npm.cmd run test:terminals` from `server/` for the terminal business-rule/API regressions using in-memory data. These tests do not apply the migration to MySQL.

```bat
cd server
copy .env.example .env
```

Open `server\.env` and set at least:

| Variable | Value |
|---|---|
| `DB_USER` / `DB_PASSWORD` | XAMPP default: `root` / *(empty)* |
| `JWT_SECRET` | A long random string. Generate one with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CLIENT_ORIGIN` | `http://localhost:5173` (default) |

Install dependencies:

```bat
npm install
```

### Create the administrator account (required)

Administrators can **never** be created through public registration. Run:

```bat
npm run create-admin
```

You will be asked for a username, email, full name and a password (hidden while typing; minimum 10 characters with upper, lower case and a number). Non-interactive form:

```bat
npm run create-admin -- --username admin --email admin@naicgo.local --name "NaicGo Administrator"
```

### Accounts

Create the administrator with `npm run create-admin`. Drivers and commuters use registration. Demo-account, assignment and availability generation commands have been retired. Existing accounts are preserved by transportation cleanup.

### Start the API

```bat
npm run dev
```

You should see:

```
NaicGo API listening on http://localhost:5000 (development)
Connected to MySQL database "naicgo_db" at 127.0.0.1:3306
```

Check http://localhost:5000/api/health → `{"success":true,"data":{"api":"ok","database":"ok",...}}`

## 5. Configure and start the frontend

Open a **second** Command Prompt:

```bat
cd client
copy .env.example .env
npm install
npm run dev
```

Open **http://localhost:5173**.

The Vite dev server proxies `/api` to `http://localhost:5000`, so the session cookie stays same-origin. Keep `VITE_API_BASE_URL=/api`.

## 6. Google Maps (optional but recommended)

Without a key, NaicGo shows an **OpenStreetMap fallback map** (Leaflet) with terminal markers and documented stop sequences, plus "Open in Google Maps" links. Road directions require Google.

1. Go to https://console.cloud.google.com → create/select a project.
2. **Billing** must be enabled on the project (Google requires a billing account for Maps Platform; monthly free usage credit applies).
3. **APIs & Services → Library** → enable:
   - **Maps JavaScript API** (required for the map)
   - **Directions API** (required for road directions drawn on route maps). NaicGo calls it through the JavaScript `DirectionsService`. If your project cannot enable the legacy Directions API, the map still works and the page shows a "Road directions unavailable" note.
   - Places API is **not** used.
4. **APIs & Services → Credentials → Create credentials → API key**.
5. Restrict the key:
   - *Application restrictions* → **Websites** → add `http://localhost:5173/*` (and your production domain later).
   - *API restrictions* → restrict to **Maps JavaScript API** and **Directions API**.
6. Put it in `client\.env`:
   ```
   VITE_GOOGLE_MAPS_API_KEY=your-restricted-browser-key
   ```
7. Restart `npm run dev` in the client folder.

> Only a **browser-restricted** key goes in the client `.env` — everything prefixed `VITE_` is visible in the browser bundle. Never put server secrets there.

## Walking directions (optional)

The terminal detail page includes a Leaflet/OpenStreetMap directions panel. Commuters can use their device location (with browser permission), click a starting point on the map, or enter coordinates. Route distance, estimated walking time, and text instructions come from openrouteservice; this is not live driver tracking or a public transport itinerary.

To enable in-app walking routes:

1. Open [the HeiGIT account portal](https://account.heigit.org/), create an account, and complete email verification.
2. In the dashboard, create/request a free **Standard openrouteservice API key**. The hosted service has usage limits; check [the current plans](https://openrouteservice.org/plans/).
3. In the `server/.env` used by your running Desktop project, set `OPENROUTESERVICE_API_KEY=your_key_here`. Keep this server key out of `client/.env`, screenshots, and source control.
4. Stop the backend with Ctrl+C and restart it with `npm.cmd run dev`. Refresh the terminal detail page.

The destination must have verified coordinates and must not be demo data. The commuter explicitly confirms sharing the chosen starting point with openrouteservice before calculating a route. NaicGo sends coordinates in a POST body and does not save them in the database, URLs, or audit logs. Directions requests are limited to 20 per hour per IP to protect the provider allowance. The API key stays on the server.

Without a key, the page explains that in-app walking routes are not enabled; **Open in Google Maps** still works without a Google API key. It opens Google Maps separately with walking mode and the chosen starting point (or lets Google Maps ask for a start). No straight-line path is presented as a calculated road/walking route.

Run `npm.cmd run test:directions` from `server/` for routing API and provider-response tests using fixture responses. See [the provider's directions format](https://giscience.github.io/openrouteservice/api-reference/endpoints/directions/requests-and-return-types).

## 7. Email (optional)

Password-reset and email-verification links are emailed when SMTP is configured in `server\.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`). In development **without SMTP**, the links are printed in the API terminal window — copy them into the browser.

Set `REQUIRE_EMAIL_VERIFICATION=true` to require commuters to verify their email before submitting complaints.

## 8. Run the automated API tests

With MySQL running and the schema installed (tests create their own disposable databases):

```bat
cd server
npm test
```

The tests create uniquely named accounts and remove them afterwards.

## 9. Verify persistence

1. Register a commuter and submit a report.
2. Stop both servers (`Ctrl + C`), stop and restart MySQL in XAMPP.
3. Start the API and client again, log in, and confirm the report is still listed.
4. In phpMyAdmin, open `naicgo_db` → `driver_reports` to see the stored row (and `users.password_hash` containing a `$2b$…` bcrypt hash, never the plain password).

## 10. Transportation data cleanup

Run `npm run cleanup:transport --prefix server` to inspect public and private records. Run `npm run cleanup:transport --prefix server -- --apply` to create a complete database backup and transactionally remove confirmed fictional transportation records. Accounts and historical administrative audit records remain intact. See [the cleanup report](../transportation-data-cleanup-report.md) for executed counts, source decisions and the backup path.

Publish only records supported by service, boarding-location and geometry evidence. A routing-engine road proposal does not establish a public transportation service. Missing fares display “Fare awaiting official confirmation.”

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Could not connect to MySQL (ECONNREFUSED)` | Start MySQL in XAMPP; check `DB_PORT` (3306) |
| `ER_ACCESS_DENIED_ERROR` | Wrong `DB_USER`/`DB_PASSWORD` in `server\.env` |
| `ER_BAD_DB_ERROR` | For a fresh installation, import `database\naicgo_db.sql` |
| MySQL won't start in XAMPP (port 3306 busy) | Another MySQL service is running — stop it in *Services* or change the port in XAMPP and `DB_PORT` |
| UI shows "Cannot reach the NaicGo server" | Start the API (`npm run dev` in `server`) |
| Logged out immediately after login / "Request origin not allowed" | Keep `VITE_API_BASE_URL=/api` so requests go through the Vite proxy, and make sure `CLIENT_ORIGIN` in `server\.env` matches the URL you open (e.g. `http://localhost:5173`) |
| Map shows fallback even with a key | Check the browser console; confirm billing, enabled APIs and the referrer restriction includes `http://localhost:5173/*` |
| `Too many login attempts` | Rate limit (20 per 15 min). Wait or restart the API in development |

## Production notes

- Set `NODE_ENV=production`, a strong `JWT_SECRET`, real `CLIENT_ORIGIN`, and serve over **HTTPS** (cookies become `Secure`).
- Build the client with `npm run build` and serve `client/dist` from a web server that proxies `/api` to the Node process; set `TRUST_PROXY=true` behind a reverse proxy.
- Create a dedicated MySQL user with only the privileges NaicGo needs instead of `root`.
- Back up `naicgo_db` and `server/storage/evidence` regularly.
# Research terminal dataset and operators

After the existing terminal-details migration has been applied, preview the import from the repository root:

```powershell
rtk proxy node server/src/scripts/importTerminalResearch.js
```

Apply with `--apply` to create a validated full database backup, apply additive migration `002_terminal_research.sql`, and import the research candidates/operators in a transaction. The command is restricted to the configured local `naicgo_db`; set `MYSQLDUMP_PATH` if the existing XAMPP mysqldump executable is elsewhere. Rerunning skips existing source identities and preserves staff edits.

New terminal candidates are inactive, unverified and pending scope/publication review. Administrators can inspect them in **Terminals → Terminal locations**, and organizations in **Transport operators**. Review Naic jurisdiction, main-road access, category, coordinate evidence and source references before explicitly approving directory publication. Full import counts, source limitations and LGU follow-up items are in [the integration report](terminal-research-import.md).

## Phase 13 source research and official tariffs

From the repository root, run:

```powershell
rtk proxy npm run research:transport --prefix server -- --apply
```

This uses the existing backed-up candidate importer, applies additive migration `004_research_pipeline.sql`, checks the configured public sources and saves `docs/phase13-execution.json`. It is restricted by the importer to local `naicgo_db`. No additional package or paid API is required. External source failures are retained in the report; a completed job means all configured checks ended, not that every document was accessible.

In **Data Review → Advanced sources and official fare matrices → Transportation data completeness**, use **Research & Fill Missing Data** for subsequent runs after migration. The panel shows live source progress, review proposals and tariff candidates. Only one worker runs at a time; a new worker identifies abandoned previous jobs as interrupted.

To enable a researched fare, obtain its full official matrix/ordinance, register the reviewed document, complete and verify the matching tariff, then approve its exact route/service classification and documented fare distance. No candidate is preapproved. Tariff edits require route reapproval. See [the Phase 13 report](phase13-research-report.md) for the actual execution counts and outstanding official documents.

`004_research_pipeline.down.sql` is an explicit rollback of Phase 13 tables only. It removes their research and fare-rule evidence: archive those tables first and roll back the application integration before executing it. Existing transport records are unaffected. A full SQL backup is the recovery option; no destructive rollback was run during implementation.

## Simplified municipal workflows

On an existing installation, run `npm run migrate:simplification --prefix server` to inspect the required additions, then `npm run migrate:simplification --prefix server -- --apply`. The command creates and validates a full backup before changing schema and preserves existing verification/publication decisions. Do not import an initial schema into an existing database.

The dashboard has Add Terminal, Add Route, Add Fare, Add Driver and Publish Advisory links. Daily forms support drafts and direct confirmed publication. Research, tariff evidence and advanced map controls remain separate. See [the simplification report](system-simplification-report.md).

Leaflet/OpenStreetMap is the default map; no Google key is needed. Automatic route suggestions use the server routing configuration below. `OPENROUTESERVICE_API_KEY` remains optional for walking directions and compatible fallback road suggestions. For external address lookup, configure a Nominatim-compatible `GEOCODING_BASE_URL` and an identifying `GEOCODING_USER_AGENT`. Without one, saved-address search and manual pin selection remain available. Read the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) before deliberately selecting its public endpoint; the service forbids autocomplete/bulk lookup and limits the entire application to one request per second.

## Researched transportation completion

`npm run research:complete --prefix server` previews the bundled researched snapshot. Add `-- --apply` to back up and import it. Add `--refresh` for an explicit bounded Overpass/OSM discovery refresh; failed retrieval leaves the last good snapshot intact. `--no-routing` disables road proposals. Existing installations use the existing research/municipal schema; this feature adds no tables. Do not reload an initial schema over an existing database.

The refresh filters boarding points against the Naic municipal polygon, retains source identity/version/date, removes mapper account metadata and archives previous snapshots under ignored `server/storage/research/completion`. It makes serialized requests with timeouts and size/count limits. It does not bulk query public Nominatim or infer service from geographic connectivity.

Development uses `OSRM_BASE_URL=https://router.project-osrm.org` for bus/jeepney and `VALHALLA_BASE_URL=https://valhalla1.openstreetmap.de` for tricycles. No API keys are needed. Production must explicitly configure dedicated endpoints; development defaults are not applied in production. Use `ROUTING_CLIENT_ID` to identify your deployment. Review the [OSRM demonstration service policy](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server) and [Valhalla demo guidance](https://valhalla.github.io/valhalla/start/introduction/). Before any public demo deployment follow the provider's notification guidance, or use your own service. The checked local development configuration was updated; restart the API if it does not watch configuration changes.

The editor debounces pin changes for 700 ms, cancels old requests and uses a shared server queue with at least 1.1 seconds between provider calls, 200 cached successful responses for 24 hours, at most eight pending jobs and a combined public-demo allowance of 60 external calls/hour/process. Use one worker or a shared gateway with equivalent global limits if deploying multiple workers. Completion jobs also retain their existing 24-hour disk proposal cache. Public routing is never called from commuter pages.

The public OSRM service rejected `exclude=motorway` during live validation. Tricycle routing therefore uses Valhalla's small-motor-vehicle costing with highway/toll/ferry exclusions and rejects responses reporting any such segment. This is a proposed alignment, not a vehicle-specific permit or assurance about local tricycle regulations. A compatible dedicated OSRM endpoint can still provide tricycle motorway avoidance when Valhalla is not configured. Routing failures retain pins and allow drafts; they do not draw straight-line substitutes.

Use **Admin → Data Review** for source inspection, correction links and explicit bulk publication. Official fares retain the existing complete PDF/matrix → reviewed tariff → route applicability → fare publication workflow under **Advanced sources and official fare matrices**. No exact fare was imported from an announcement, directory price or old OSM charge tag.

Verification: `node server/src/scripts/verifyTransportCompletion.js --reimport`, `npm test --prefix server`, `npm run verify:build --prefix client`, `node scripts/check-transport-completion-ui.cjs`, and `npm run test:backup-restore --prefix server`. Browser verification uses a disposable database and an ephemeral API port, leaving port 5000 untouched.
