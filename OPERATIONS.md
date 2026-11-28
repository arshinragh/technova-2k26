# UKF × TCS Hackathon — Operations

The site runs on AWS EC2 with local PostgreSQL, Caddy terminating HTTPS on ports 80/443, and PM2 managing the Next.js cluster.

## Before opening registrations

The first deployment is private to the owner. Sign in with an organiser email listed in `ADMIN_EMAILS`. Organiser access is checked on the server; hiding navigation is not access control.

Set the actual event date under Rounds & timing. No date or student records are fabricated. The countdown uses the stored IST date.

## Google Sheets

The event workbook creates Registrations, Attempts and Questions tabs as their first records arrive. Open Admin > Google Sheets for the Apps Script bridge, deploy it from the spreadsheet owner's Google account, and save its `/exec` URL. Alternatively set `SHEETS_WEBHOOK_URL` and `SHEETS_SYNC_TOKEN` in the server `.env`. Registration is saved even if Sheets is unavailable; pending updates are queued and can be retried from Admin > Google Sheets. Keep the workbook private to authorised organisers and do not share the signing script.

## Assessment

Create exactly 10 Mathematics, 10 Programming, 5 Analytical Thinking and 5 PCB Designing published questions. Each question has four options and one correct option. Questions can also be imported as a JSON array using the schema described in the UI. Once a round is open or any attempt exists, questions are locked.

A participant needs a signed-in account and a registration before starting. The server records the start time and snapshots the questions. It withholds correct answers and explanations. Only explicitly saved answers count. The timer continues across browser sessions; late changes are rejected. Each participant gets one attempt.

## Data

PostgreSQL on the EC2 instance is the source of truth. It listens only on `127.0.0.1:5432`. Student details are returned only to their own account and authorised administrators. Organisers can export registrations and attempts as CSV. Secrets and private student data are never placed in source code.

Migrations are in `db/migrations/`. The active schema is `db/postgres-schema.ts`. The database driver is `postgres-js` with `max: 20` and `prepare: false`.

## Runtime secrets

- `DATABASE_URL` — local PostgreSQL connection string
- `ADMIN_EMAILS` — comma-separated organiser email allowlist
- `SHEETS_SYNC_TOKEN` — private bridge signing token
- `SHEET_URL` — native event workbook URL
- `SHEETS_WEBHOOK_URL` — optional Apps Script endpoint
- `NEXT_PUBLIC_SITE_URL` — public site URL used in metadata

Keep the real `.env` on the server with mode `600`. Do not put secrets in client code or source control.

## Participant access and tickets

A registration issues an ID and a private access code for sign-in on another device. Generating a new code invalidates the previous one. Login credentials are excluded from Sheets syncing and exports.

The dashboard shows category schedules, challenge summaries and submitted Round 1 standings, plus a printable Round 3 ticket. Registration alone does not confirm qualification.

## EC2 maintenance

```sh
cd ~/technova-2k26
npm ci
npm run build
pm2 restart technova
pm2 save
```

PostgreSQL should remain bound to loopback only:

```sh
sudo ss -tlnp | grep 5432
```

UFW should allow only OpenSSH, 80/tcp and 443/tcp. Fail2ban protects SSH. Caddy supplies compression and security headers; the Next.js config also disables `X-Powered-By`.
