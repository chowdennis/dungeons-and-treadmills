# Dungeons & Treadmills specification starter
Extract into a new repository. Start with MASTER_SPEC.md, then AGENTS.md and docs/DECISIONS.md. Open design/gallery.html locally for visual concepts. This is a specification package, not runnable application code. No secrets or external accounts required to read it. All numeric tuning is provisional.

Version 0.2: official name Dungeons & Treadmills; complete Sunday battles on both website and native Apple TV are mandatory MVP scope.

## Run the web prototype

Use Node.js 24. Install dependencies with `npm ci`, then run `npm run dev`
and open the local URL printed by Next.js. Use fictional family data for demos.

A parent can choose a party size from 1 to 16, create member profiles, set up their heroes on a shared device, or
generate a one-time link for each member. Redeeming a link grants access to
that profile in the current browser. Open the invite in a separate browser
profile when testing the parent and member experiences side by side.

The prototype stores data in `data/family.sqlite`. Set `DUNGEONS_DB_PATH`
to use a different database path. This store is for one running web instance.

Run `npm run check` for type checking and `npm run build` for a production build.

## First prototype screenshot

![Dungeons & Treadmills family setup page](design/web-prototype.jpg)
