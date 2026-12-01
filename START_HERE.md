# Start here: NaicGo

NaicGo has three parts. All three are needed for a working preview:

| Part | Folder or application | Purpose |
|---|---|---|
| Website | `client/` | The pages you see in the browser |
| Backend | `server/` | Login, permissions, searches, and saving records |
| Database | MySQL in XAMPP | Stores accounts, terminals, routes, fares, and reports |

Existing installation: run `npm.cmd run migrate:practical-transport --prefix server -- --apply` from the project folder. This backs up the database and applies only missing additive changes. Do not reimport the initial schema over an existing installation. See [the updated development report](docs/practical-transport-report.md).

## 1. First-time setup

Skip this section after you have successfully set up the project.

1. Install Node.js and XAMPP. Start **MySQL** in the XAMPP Control Panel.
2. Import `database/naicgo_db.sql` using phpMyAdmin. **This creates `naicgo_db` and its tables; use it only for a fresh installation. It does not delete an existing database.** Start Apache as well if using phpMyAdmin.
3. Transportation demo generation is disabled. Use Add Terminal or Add Route in the administrator dashboard. Active saves appear immediately without a verification step.
4. Open PowerShell in the project folder and run:

   ```powershell
   cd server
   Copy-Item .env.example .env
   npm.cmd install
   ```

5. Edit `server/.env`: set your MySQL username/password and replace `JWT_SECRET` with a random value. Generate that value with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

6. In the same terminal, create your administrator account:

   ```powershell
   npm.cmd run create-admin
   ```

7. Open another PowerShell terminal in the project folder:

   ```powershell
   cd client
   Copy-Item .env.example .env
   npm.cmd install
   ```

Keep `VITE_API_BASE_URL=/api` in `client/.env`. All in-app maps use Leaflet with OpenStreetMap tiles. OSRM generates bus/jeepney road proposals and Valhalla supports tricycle restrictions and walking directions. No Google Maps API key or paid mapping subscription is required.

Only copy the `.env.example` files during initial setup. Repeating that step overwrites your saved settings.

For detailed installation steps, see [the setup guide](docs/setup-guide.md).

## 2. Open the live preview every day

1. Start **MySQL** in XAMPP.
2. Open PowerShell and start the backend:

   ```powershell
   cd "C:\Users\ading\Desktop\School_Files\Naic_Go\server"
   npm.cmd run dev
   ```

3. Open a second PowerShell window and start the website:

   ```powershell
   cd "C:\Users\ading\Desktop\School_Files\Naic_Go\client"
   npm.cmd run dev
   ```

4. Keep both terminals open. Visit [http://localhost:5173](http://localhost:5173).

Save a frontend file to see changes in the browser. The backend also restarts when its source files change. To stop a server, press **Ctrl+C** in its terminal.

If Vite reports a different port because 5173 is busy, stop the other preview and restart this one on 5173 so it matches the configured client origin.

VS Code's Live Server cannot run the full system. To see the running site inside VS Code, use **Ctrl+Shift+P → Simple Browser: Show** and enter `http://localhost:5173`.

## 3. Find the right file

| I want to… | Open |
|---|---|
| Find a feature screen or shared UI | [File guide: feature directory](docs/file-guide.md#feature-directory) |
| Find a feature controller or validator | [File guide: shared files and entry points](docs/file-guide.md#shared-files-and-entry-points) |
| Understand database setup | [Setup guide: create the database](docs/setup-guide.md#3-create-the-database) |
| Find a particular feature across folders | [docs/file-guide.md](docs/file-guide.md) |
| Check API endpoints | [docs/api-documentation.md](docs/api-documentation.md) |
| Follow the manual test checklist | [docs/testing-checklist.md](docs/testing-checklist.md) |

## 4. Common preview problems

| Problem | What to check |
|---|---|
| `vite` is not recognized | Run `npm.cmd install` inside `client/` |
| A backend dependency is missing | Run `npm.cmd install` inside `server/` |
| Database connection fails | Start XAMPP MySQL and check `server/.env` |
| Database or tables do not exist | Complete the fresh-database import in step 1 |
| Website loads but requests fail | Keep the backend running; open [API health](http://localhost:5000/api/health) |
| Login fails with an origin error | Use `http://localhost:5173` and keep `CLIENT_ORIGIN` consistent |
| `npm.ps1` is blocked by PowerShell | Use the `npm.cmd` commands shown above |
