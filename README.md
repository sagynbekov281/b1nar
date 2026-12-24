# Visual Website Builder

    npm install
    npm run dev        # API (:3001) + app (:5173) together
    npm start          # same as npm run dev

Open http://localhost:5173 to start as a guest. Create an account or sign in from Profile; guest projects move to that account when you do.

Storage: MongoDB if reachable (`docker compose up -d mongo`, or set MONGO_URL), otherwise a local
file `server/data/db.json`. The server prints which one it uses.
Env: MONGO_URL, JWT_SECRET, STORAGE=file, PORT, TRANSLATE_URL, TRANSLATE_KEY (see .env.example).

## Platform
- Editor: 32 components dragged anywhere on the canvas, free canvas section, photo drop and
  double-click replace, per-section styles, shared sections (navbar and footer edited once),
  Content / Style tabs, pages with SEO, cards that open their own page, link pickers everywhere
- Teamwork: share a project by email, teammates' saves arrive in seconds, presence avatars,
  and a stale save is never silently overwritten (you choose: load theirs, or keep yours)
- Publish: a live copy of the site at /s/<address>, Tailwind compiled on the server (no CDN),
  working forms and cart
- Form inbox, version history (automatic snapshots, named versions, restore)
- Languages: copy all pages into /ru, /de ... with a language switcher; optional automatic
  translation through LibreTranslate (`docker compose --profile translate up -d`,
  then TRANSLATE_URL=http://localhost:5000/translate)
- Shop: Products section and Add to cart on detail pages; checkout by form or Stripe

## Exported project (what you download)
By default every project comes with its own **Node.js backend** (Site settings > Backend): an Express server in
`server/` that serves the site and an API, with a database (SQLite, or a JSON file as a fallback), forms and
newsletter storage, an admin panel at /admin, shop orders checked on the server, Stripe Checkout with a signed
webhook, notifications (webhook or email), spam protection, Dockerfile, render.yaml and tests.
Switch the backend to "None" to export a static site for Netlify, Vercel or GitHub Pages instead.


React + TypeScript + Tailwind + Vite with working forms, clean URLs (or hash) with every page
prerendered to static HTML and hydrated by React (real SEO), sitemap.xml, Netlify / Vercel /
GitHub Pages configs, ESLint, Prettier, Vitest tests, GitHub Actions, cart with Stripe Checkout
serverless functions, 404 page, skip link, reduced-motion support, optional dark/light toggle,
cookie notice and back-to-top button.

Engine: src/engine (registry, config, generator, preview). API: server/index.js.
