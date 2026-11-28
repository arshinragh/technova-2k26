# TECHNOVA 2K26

## Run locally

Install Node.js 22.13 or newer, then run:

```sh
cp .env.example .env
npm install
npm run dev
```

Open http://127.0.0.1:3000. The app needs `DATABASE_URL` pointing to a local PostgreSQL database; the SQL schema is in `db/migrations/`.

## Deploy on AWS EC2

1. Place the real `.env` in `~/technova-2k26/.env` and set it to mode `600`.
2. Apply `db/migrations/*.sql` once to the local PostgreSQL database.
3. Run `npm ci && npm run build`.
4. Start or restart the PM2 cluster:
   ```sh
   pm2 delete technova 2>/dev/null || true
   pm2 start node_modules/next/dist/bin/next -i max --name technova -- start -p 3000 -H 127.0.0.1
   pm2 save
   ```
5. Keep Caddy configured to proxy port 80 to `127.0.0.1:3000` with compression and security headers, then reload Caddy.

## Configuration

See `.env.example` for the required variables. Secrets stay on the server; only `.env.example` is kept in source. The Google Sheets bridge is optional and is configured from the organiser console.
