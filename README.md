# Dungeons & Treadmills specification starter
Extract into a new repository. Start with MASTER_SPEC.md, then AGENTS.md and docs/DECISIONS.md. Open design/gallery.html locally for visual concepts. This is a specification package, not runnable application code. No secrets or external accounts required to read it. All numeric tuning is provisional.

Version 0.2: official name Dungeons & Treadmills; complete Sunday battles on both website and native Apple TV are mandatory MVP scope.

## Run the web prototype

Use Node.js 24 and a PostgreSQL database. Apply the SQL in
[supabase/migrations](supabase/migrations) using a database administrator, then
set the server-only `DATABASE_URL` in `.env.local`. Install dependencies with
`npm ci`, run `npm run dev`, and open the URL printed by Next.js.

For Vercel, use separate connection strings for Preview and Production.
Supabase's transaction pooler works with prepared statements disabled in the
For Supabase deployments, set `DATABASE_CA_CERT` to the database CA PEM
from Supabase Database Settings so the app verifies the pooler's certificate.
app. Grant the app's database login the `guild_runtime` role. Use synthetic
family data on staging.

A parent can choose a party size from 1 to 16, create member profiles, set up their heroes on a shared device, or
generate a one-time link for each member. Redeeming a link grants access to
that profile in the current browser. Open the invite in a separate browser
profile when testing the parent and member experiences side by side.

The earlier SQLite demo data stays in its local file. This release starts with
a fresh PostgreSQL database.

Run `npm run check` for type checking and `npm run build` for a production build.

## First prototype screenshot

![Dungeons & Treadmills family setup page](design/web-prototype.jpg)
