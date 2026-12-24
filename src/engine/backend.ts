import appJs from './server-template/app.js?raw'
import dbJs from './server-template/db.js?raw'
import indexJs from './server-template/index.js?raw'
import dataJs from './server-template/data.js?raw'
import extrasJs from './server-template/extras.js?raw'
import manageHtml from './server-template/manage.html?raw'
import kitchenHtml from './server-template/kitchen.html?raw'
import widgetsJs from './server-template/widgets.js?raw'
import authJs from './server-template/auth.js?raw'
import accountHtml from './server-template/account.html?raw'
import adminHtml from './server-template/admin.html?raw'
import testJs from './server-template/app.test.js?raw'
import type { Project } from './config'

export const BACKEND_ENV = `# Copy this file to .env (it is loaded by "npm start" and "npm run server")
PORT=3000

# The admin panel at /admin stays disabled until you set a password
ADMIN_PASSWORD=
# Telegram: token from @BotFather and your chat id
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
# 1 = show the "coming soon" page
COMING_SOON=
# Accounts (/account): long random string, public address of the site, sender of emails
AUTH_SECRET=
SITE_URL=
MAIL_FROM=
# Google Login: OAuth client id
GOOGLE_CLIENT_ID=

# Random text that signs admin sessions (keep it secret)
SESSION_SECRET=

# Public address of the site, used for payment redirects
# PUBLIC_URL=https://example.com

# Get every new message and order in Slack, Discord, Zapier, Make...
# NOTIFY_WEBHOOK_URL=
# ...or by email through Resend (https://resend.com)
# RESEND_API_KEY=
# NOTIFY_EMAIL=you@example.com
# FROM_EMAIL=

# Shop: Stripe Checkout
# STRIPE_SECRET_KEY=
# STRIPE_WEBHOOK_SECRET=

# Behind a reverse proxy (Render, Fly, nginx) so rate limits see the real visitor address
# TRUST_PROXY=1

# Database: data/site.db (SQLite). DB_DRIVER=json uses a plain JSON file instead
# DB_FILE=data/site.db
# DB_DRIVER=sqlite
`

export const BACKEND_README = `## Backend

The project ships with its own Node.js server (Express) in server/. One process serves the built site and the API:

- Forms (contact, newsletter, booking, anything from the Form builder) are stored in a database and can be read at /admin
- Newsletter sign-ups become a subscriber list with a CSV export
- Shop: orders are created on the server with prices from the catalog (never from the browser); with Stripe the server creates the Checkout session and /api/stripe/webhook marks the order paid
- /admin: messages, subscribers, orders (change status), CSV downloads. Set ADMIN_PASSWORD to enable it
- Notifications for new messages and orders: webhook (Slack, Discord, Zapier, Make) or email through Resend
- Honeypot and rate limits against spam, security headers, signed admin sessions

Run it:

    cp .env.example .env     # set ADMIN_PASSWORD and SESSION_SECRET
    npm run build
    npm start                # http://localhost:3000, admin at /admin

During development: npm run dev:full (server on :3000 and Vite with live reload on :5173).
Storage is SQLite in data/site.db (falls back to data/site.json if SQLite cannot be installed). server/db.js is the only file you need to replace to use Postgres or MongoDB.
Tests: npm test also runs server/app.test.js against both storage drivers.

`

export const BACKEND_DEPLOY = `Backend mode needs a host that runs Node.js, not only static files.

- Docker (Fly.io, Railway, any VPS): a Dockerfile and docker-compose.yml are included. \`docker compose up --build\` serves the site on port 3000. Keep the data/ folder on a volume so the database survives restarts.
- Render: render.yaml is included. Add a persistent disk mounted at /opt/render/project/src/data (paid plan) or the database is lost on every deploy.
- Set ADMIN_PASSWORD (and STRIPE_* for a paid shop) in the host's environment settings.
- Only want static hosting? Switch Site settings > Backend to "None" in the builder and export again.`

export function backendFiles(p: Project, o: { catalog: { id: string; title: string; price: number }[]; shopMode: string; routing: string; slug: string }): Record<string, string> {
  return {
    'server/index.js': indexJs,
    'server/app.js': appJs,
    'server/db.js': dbJs,
    'server/admin.html': adminHtml,
    'server/auth.js': authJs,
    'server/widgets.js': widgetsJs,
    'server/kitchen.html': kitchenHtml,
    'server/extras.js': extrasJs,
    'server/manage.html': manageHtml,
    'server/data.js': dataJs,
    'server/account.html': accountHtml,
    'server/schema.json': JSON.stringify(p.schema, null, 2),
    'server/app.test.js': testJs,
    'server/config.js': `// Generated from the builder: the shop catalog lives here so prices are checked on the server\nexport const config = ${JSON.stringify({ siteName: p.name, routing: o.routing, shopMode: o.shopMode, currency: p.site.shop.currency.toLowerCase(), catalog: o.catalog }, null, 2)}\n`,
    Dockerfile: 'FROM node:20-slim\nWORKDIR /app\nCOPY package*.json ./\nRUN npm install\nCOPY . .\nRUN npm run build && npm prune --omit=dev\nENV NODE_ENV=production\nEXPOSE 3000\nCMD ["node", "server/index.js"]\n',
    '.dockerignore': 'node_modules\ndist\ndist-server\ndata\n.env\n.git\n',
    'docker-compose.yml': 'services:\n  site:\n    build: .\n    ports:\n      - "3000:3000"\n    env_file: .env\n    volumes:\n      - site-data:/app/data\nvolumes:\n  site-data:\n',
    'render.yaml': `services:\n  - type: web\n    name: ${o.slug}\n    runtime: node\n    buildCommand: npm install && npm run build\n    startCommand: node server/index.js\n    envVars:\n      - key: ADMIN_PASSWORD\n        sync: false\n      - key: SESSION_SECRET\n        generateValue: true\n      - key: TRUST_PROXY\n        value: "1"\n`,
  }
}
