# FitX authentication update

This update adds login, registration, log out and a session-checked account page without changing the existing Aiven config or adding npm dependencies.
Extract into the existing FitX folder; merge folders and overwrite only the included files. Keep the existing .env, ca.pem, config/database.js, package.json, package-lock.json, vercel.json, public/styles.css, public/main.js, public/fitx.svg and .git.

1. In Workbench, connect to Aiven and select the same database as DB_NAME (usually defaultdb). Open sql/01-auth.sql and execute all statements. Never drop existing data. If tables already exist, verify their columns before continuing.
2. Use npm.cmd run dev. Visit http://localhost:3000/register.html, create a test account (password at least 15 characters), log in, check the account page, log out. Inspect fitx_users in Workbench without displaying password_hash.
3. Use git status, then stage precisely the update paths and push. Vercel deploys the update using existing DB_* variables; no new secret is required. Check the live URL after deployment.

Registration always creates a member; admin assignment is a separate authorized operation. Never let a client choose its role. Passwords are salted and scrypt-hashed. Sessions use random opaque tokens stored as hashes on the database, with a 24-hour expiry and HttpOnly/SameSite Strict cookies (Secure on Vercel). Requests use parameterized SQL and basic DB-backed attempt limits (per IP and email per 15 minutes). The dashboard is only a static shell; all private account details are returned by the authenticated me endpoint. Add server-side authorization on all future data endpoints.
For real gym use, add verified email, password reset, registration approval/invitations, admin role management, audit logs, privacy/consent controls, regular expired-session and rate-limit cleanup, and deployment load/security testing. Do not collect real biometric records in this starter. The existing health endpoint is a diagnostic only and should be restricted or removed before production. No attendance or gym CRUD is implemented by this update.
