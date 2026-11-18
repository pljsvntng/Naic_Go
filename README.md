# NaicGo

**New to this project? Open [START_HERE.md](START_HERE.md).** It explains first-time setup and how to open the live preview.

Looking for a file to edit? Use the [file and folder guide](docs/file-guide.md).

For the researched Naic main-road terminal dataset, operator registry, safe import command and verification results, see [terminal research integration](docs/terminal-research-import.md). New candidates remain unpublished until scope and terminal evidence are reviewed.

For the executed source-research workflow, completeness dashboard, official tariff approval and exact-decimal fare engine, see the [Phase 13 implementation and research report](docs/phase13-research-report.md). Run `rtk proxy npm run research:transport --prefix server -- --apply` to back up the local database and repeat the workflow. Current research candidates do not establish publishable route fares.

**Development of a Web-Based Public Transportation Terminal Route Guide for Commuters in Naic, Cavite**

NaicGo centralizes information about public transportation terminals, documented routes, destinations, fares, driver-reported vehicle availability and registered drivers in Naic, Cavite. It supports four user experiences:

| Experience | What they can do |
|---|---|
| **Guest commuter** | Search routes, browse terminals, fares, transport categories, road advisories and maps — no account needed |
| **Registered commuter** | Everything a guest can do, plus submit private driver complaints with evidence, receive reference numbers, track status and get notifications |
| **Registered driver** | After administrator approval: view assignments and vehicles, report availability (Available / Unavailable / Temporarily Suspended), edit permitted vehicle details, submit information update requests |
| **Administrator** | Manage terminals, routes (ordered stops, terminals, alternatives), fares (with history), vehicles, assignments, obstruction notices; approve drivers; review update requests and passenger reports; analytics with CSV export; audit logs |

## Technology

- **Frontend:** React 18 + Vite, Tailwind CSS, React Router, Axios, Lucide icons, Google Maps JavaScript API (Leaflet/OpenStreetMap fallback)
- **Backend:** Node.js + Express REST API, bcrypt, JWT in HTTP-only cookies, express-validator, Helmet, express-rate-limit, CORS, Multer
- **Database:** MySQL/MariaDB via XAMPP (`naicgo_db`), mysql2 with parameterized queries

## Project structure

```text
Naic_Go/
  START_HERE.md             Setup and daily preview
  client/
    src/
      app/                  Website URLs and route guards
      features/             Screens and components grouped by feature
      shared/               Reusable UI, hooks, layouts, and utilities
      main.jsx              React entry point
  server/
    src/
      modules/              Controllers, validators, and services by feature
      routes/               API URLs grouped by access role
      shared/               Middleware, validation helpers, and utilities
      config/               Environment and database configuration
      scripts/              Administrator and demo-account setup
      app.js                Express configuration
      server.js             API entry point
    storage/evidence/       Private complaint attachments
    tests/                  Integration and refactor regression tests
  database/                 Initial schema and optional demo records
  docs/                     File guide, setup, API, and testing reference
  scripts/                  Source import and syntax verification
  agent/                    Engineering reference document
```

Frontend features and backend modules use matching names such as `routes`, `terminals`, `fares`, and `complaints`. See [the file guide](docs/file-guide.md) for exact file locations.

## Quick start (Windows)

See **[docs/setup-guide.md](docs/setup-guide.md)** for the full guide. Summary:

```bat
REM 1. Start MySQL in the XAMPP Control Panel, then import the schema (and optional demo data)
cd C:\path\to\naicgo
C:\xampp\mysql\bin\mysql.exe -u root < database\naicgo_db.sql
C:\xampp\mysql\bin\mysql.exe -u root naicgo_db < database\seed.sql

REM 2. Backend (edit JWT_SECRET in .env after copying)
cd server
copy .env.example .env
npm install
npm run create-admin
npm run seed:demo-users
npm run dev

REM 3. Frontend (in a new terminal)
cd client
copy .env.example .env
npm install
npm run dev
```

Open http://localhost:5173 (API runs on http://localhost:5000).

## Data integrity

- All seed records are **fictional demonstration data**, flagged `is_demo = 1` / `verification_status = 'demo'` and shown with a **DEMO** badge. Replace them with researcher-verified data before evaluation.
- Vehicle availability is **driver-reported**, timestamped and marked *outdated* after `AVAILABILITY_FRESH_MINUTES`. It is not GPS tracking.
- Google road directions are labelled as distinct from researcher-documented public transport stop sequences.
- Failed API calls show error states — the UI never substitutes placeholder data.

## Scope and limitations

Limited to documented terminals and routes within Naic, Cavite for tricycles, jeepneys and buses. NaicGo does **not** provide real-time GPS tracking, live traffic monitoring, guaranteed arrival times, automatic road-closure detection, guaranteed vehicle counts, or unverified routes outside the municipality.
