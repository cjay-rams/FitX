# FitX simple website + Node.js API

No React, Vite, Java backend or Railway. The public folder contains HTML, CSS and browser JavaScript. Vercel hosts it and api/health.js. The API uses mysql2 and verifies the Aiven TLS CA and hostname. The preview uses sample data; there are no login, CRUD, fitness tracking, Android or fingerprint hardware modules yet.

## Replace the old starter (Windows PowerShell)

1. Back up your existing FitX project. Keep its hidden .git directory.
2. In the FitX root, remove ONLY the old Vite-generated starter folders/files: src, public, node_modules, dist, vite.config.js, root index.html, package.json, package-lock.json and vercel.json (if present). Save any changes first. Never remove .git.
3. Extract this archive's contents directly into FitX (not a nested folder).
4. Fill .env using the Aiven Console values. For local development, put ca.pem beside package.json and leave DB_CA_CERT blank. Otherwise put the full PEM into DB_CA_CERT as a quoted multiline value. Quote values that contain spaces or #. Never put .env or ca.pem in public/ or GitHub.
5. Run:

```powershell
npm.cmd install
npm.cmd run dev
```

Open http://localhost:3000. To test the connection, open http://localhost:3000/api/health or click Test connection at the bottom of the landing page. Expected HTTP 200 JSON: {"ok":true,"message":"Database connection successful."} A failure gives HTTP 503 with no credentials or host information. The check executes SELECT 1 and never alters the database.

## GitHub update

From the SAME FitX root, with the existing .git directory intact:

```powershell
git status
git remote -v
git check-ignore .env ca.pem
git add -A
git status
git commit -m "Replace Vite with plain HTML and Node.js API"
git push origin main
```

Check git status before committing: .env and ca.pem must not be staged. If either was already tracked in Git, do not push; untrack it and rotate any exposed password.

## Vercel

Import the existing GitHub repository (or redeploy after the push).
- Application Preset: Other
- Root Directory: ./
- Build Command: empty (no build step; set by vercel.json)
- Output Directory: public (set by vercel.json)
- Install Command: npm install
- Add all six DB_* variables listed in .env.example. Paste the full Aiven certificate into DB_CA_CERT, no quotation marks in the Vercel value field. Prefer Production only for real data and credentials.
- Do not put the database credentials or CA file in public/.
- Deploy, then visit your Vercel URL followed by /api/health.

The server.js file is only for local development. Vercel invokes api/health.js independently. The API uses an encrypted verified MySQL connection, and a small connection pool. Aiven must be reachable from the deployment; connection availability depends on Aiven network settings and service status. Use a least-privilege database user before adding real data. Remove or restrict the public diagnostic endpoint before production use; implement authentication, authorization, input validation and device enrollment before adding real member and fingerprint attendance records.

Android Java/XML and IoT will later call authenticated HTTPS REST endpoints, not connect directly to MySQL.
