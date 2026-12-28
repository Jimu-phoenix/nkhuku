# Nkhuku Books

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in (data goes to `local.db`).
3. `npm run dev`

## Google sign-in
1. console.cloud.google.com -> new project -> set up the OAuth consent screen (External) and publish it.
2. Credentials -> Create OAuth client ID -> Web application.
3. Authorised redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR-APP.vercel.app/api/auth/callback/google`
4. Copy the client ID and secret into the env file.
5. List the four of you in `ALLOWED_USERS` as `Name:email,Name:email`.

## Deploy on Vercel
1. Push to GitHub and import the repo in Vercel.
2. Add Turso from the Vercel Marketplace (free plan) and connect it to the project.
   The app reads `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. If the integration
   names them differently, add variables with these two names.
3. Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_SECRET`,
   `NEXTAUTH_URL` (your https URL) and `ALLOWED_USERS`, then redeploy.

Tables are created automatically on first run.

## Notes
- Times are shown in Africa/Blantyre.
- The batch start date is `BATCH_START` in `lib/time.ts` (23 Dec 2026 = day 1).
- Removing an entry hides it; the row and who removed it stay in the database.
