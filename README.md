# TECHNOVA 2K26

Next.js 16 App Router application for the UKF × TCS Hackathon. It is self-hosted on AWS EC2 with local PostgreSQL 18, PM2 cluster mode, and Caddy as the HTTPS reverse proxy.

## Architecture

```text
Internet
  → Caddy (public HTTPS, compression, security headers)
  → 127.0.0.1:3000 (PM2-managed Next.js cluster)
  → 127.0.0.1:5432 (local PostgreSQL 18)
```

- **Caddy** is the only public listener. It terminates TLS automatically for the configured domain and proxies to the loopback Next.js server.
- **Next.js** binds to `127.0.0.1:3000` only. PM2 runs the production server in cluster mode; the current deployment uses 2 workers.
- **PostgreSQL 18** listens on loopback only. Drizzle ORM uses `postgres-js` (the `postgres` package) with `max: 20`, `prepare: false`, and local TLS disabled.
- **Shared state** lives in PostgreSQL: `post_rate_limits` coordinates POST throttling across PM2 workers. Public summary caching and homepage ISR remain process-local, with `/` revalidating every 15 seconds.

## Requirements

Local development:

- Node.js 22.13 or newer
- PostgreSQL 18 reachable through `DATABASE_URL`
- npm 10+ (use the committed `package-lock.json` with `npm ci`)

EC2 production:

- Ubuntu server with a public IP, DNS A/AAAA record, and ports 80/443 open
- PostgreSQL 18 installed locally and bound to `127.0.0.1`
- PM2 for the Next.js cluster
- Caddy for automatic HTTPS

## Local development

```sh
cp .env.example .env
chmod 600 .env
npm ci
npm run dev
```

Open `http://127.0.0.1:3000`. To check a production build locally:

```sh
npm run build
npm start
```

`npm start` also binds to `127.0.0.1:3000`.

## Environment

Copy `.env.example` to `.env` and fill in real values. The real `.env` is ignored by Git and must stay on the server with mode `600`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Local PostgreSQL 18 connection string |
| `ADMIN_EMAILS` | Comma-separated organiser email allowlist |
| `NEXT_PUBLIC_SITE_URL` | Public site URL used in metadata |
| `SHEET_URL` | Native Google Sheets workbook URL |
| `SHEETS_WEBHOOK_URL` | Optional Apps Script bridge endpoint |
| `SHEETS_SYNC_TOKEN` | Private signing token for the Sheets bridge |
| `WHATSAPP_API_URL` | Optional WhatsApp delivery endpoint |
| `WHATSAPP_API_TOKEN` | Optional WhatsApp delivery token |

WhatsApp/OTP delivery is optional and not configured by default; the OTP routes remain disabled until credentials are provided.

## Database

The schema is `db/postgres-schema.ts`. The active connection is created in `db/index.ts`, and shared query helpers live in `db/active-db.ts`. Tables cover registrations, questions, attempts, settings, sync queue entries, and POST rate limits.

Apply migrations once to a new database:

```sh
set -a
. ./.env
set +a
psql "$DATABASE_URL" -f db/migrations/20261121000000_technova.sql
psql "$DATABASE_URL" -f db/migrations/20261128000000_post_rate_limits.sql
```

Generate a new migration after editing the schema:

```sh
npm run db:generate
```

Keep PostgreSQL bound to loopback:

```sh
sudo ss -tlnp | grep 5432
```

## EC2 deployment

On the EC2 instance:

```sh
cd ~/technova-2k26
git pull origin main
npm ci
npm run build
pm2 delete technova 2>/dev/null || true
pm2 start node_modules/next/dist/bin/next -i 2 --name technova -- start -p 3000 -H 127.0.0.1
pm2 save
```

Use a different `-i` value to match the instance CPU count. Do not expose port 3000 in the firewall; only Caddy should reach it.

Recommended Caddyfile:

```caddyfile
technovaukfcet.in {
    @gzhead {
        method HEAD
        header Accept-Encoding *gzip*
    }

    header @gzhead {
        Content-Encoding gzip
        Vary Accept-Encoding
    }

    header {
        -Server
        -X-Powered-By
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
        Permissions-Policy "camera=(), microphone=(), geolocation=()"
    }

    encode zstd gzip {
        minimum_length 1
    }

    reverse_proxy 127.0.0.1:3000 {
        header_up Host {host}
        header_up X-Forwarded-For {http.request.remote.host}
    }
}
```

Point the domain at the instance, allow OpenSSH, 80/tcp and 443/tcp through UFW, validate the config, and reload Caddy:

```sh
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Caddy obtains and renews certificates automatically. Confirm the deployment with:

```sh
curl -I http://127.0.0.1:3000
curl -I https://technovaukfcet.in
curl -sI https://technovaukfcet.in | grep -i cache-control
pm2 status
```

## npm scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `npm run dev` | `next dev -H 127.0.0.1 -p 3000` | Local development server |
| `npm run build` | `next build` | Production build |
| `npm start` | `next start -H 127.0.0.1 -p 3000` | Local production server |
| `npm run lint` | `eslint . --ignore-pattern .next` | ESLint checks |
| `npm run typecheck` | `tsc --noEmit` | TypeScript checks |
| `npm run db:generate` | `drizzle-kit generate` | Generate PostgreSQL migration SQL |

## Project layout

- `app/` — App Router pages, API routes, and global styles
- `components/ui/` — vendored UI primitives
- `db/` — `index.ts`, `active-db.ts`, `postgres-schema.ts`, and tracked migrations
- `hooks/` — client hooks
- `lib/` — event rules, sessions, password auth, and rate limiting
- `public/` — static artwork and metadata
- `vendor/` — vendored QR renderer and stylesheet
- Root config — `package.json`, `tsconfig.json`, `next.config.ts`, `drizzle.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`

## Secrets safety

- `.env`, `.env.*`, `node_modules/`, `.next/`, and `*.tsbuildinfo` are ignored.
- SQL dumps matching `*.sql` are ignored; only the required files under `db/migrations/` are explicitly allowed.
- `.env.example` contains placeholders only. Never commit the real `.env`, database passwords, PM2 secrets, or private student data.
