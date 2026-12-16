<div align="center">

# INU ID

**The digital student identity platform of Injibara University.**

Bilingual (English / አማርኛ) · Responsive · Accessible · Printer-ready

![Injibara University campus](public/campus-hero.jpg)

</div>

INU ID replaces paper student-ID workflows with one auditable system: student registration, photo capture and approval, card design, printing, collection, QR verification, and replacement requests. It ships with the complete Injibara University academic catalogue, six role-scoped portals, and a polished public site in English and Amharic.

## At a glance

| | |
|---|---|
| **Academic catalogue** | 8 colleges · 61 departments · 61 programmes |
| **Programme durations** | 53 × four-year · 7 × five-year · 1 × seven-year |
| **Roles** | Super Admin · Registrar · College Officer · Print Officer · Verifier · Student |
| **Student lifecycle** | Draft → Registered → Pending photo → Ready for print → Printed → Active → Suspended / Rejected / Graduated |
| **Demo data** | 30 students, 5 staff accounts, cards in every lifecycle state |
| **Stack** | Next.js 16 App Router · React 19 · TypeScript · Tailwind · Prisma 6 · SQLite |
| **Deployment** | Render Blueprint with a persistent disk, or Docker |

## Features

- **Public experience** — bilingual landing page, campus photography, programme finder, dark/light/system theme, and reduced-motion support.
- **Registration wizard** — College → Department → Programme selection, validated student details, photo studio, and automatic student-number generation.
- **Photo studio** — webcam capture, 3:4 crop, client-side background removal and face checks, server-side MIME/signature validation, Sharp re-encoding, and private storage.
- **Records management** — search, filters, CSV/XLSX import preview, import confirmation, CSV export, duplicate detection, edits, status transitions, and audit timelines.
- **Card production** — live card designer, PNG/PDF export, batch PDFs, print queue, collection tracking, and card lifecycle actions.
- **Verification** — signed QR tokens, public verification pages with no-store caching, and a staff scanner.
- **Student self-service** — profile, digital wallet, photo submission, and lost/damaged/name-change replacement requests.
- **Governance** — role-based access control, college scoping, settings, user administration, audit log, and security headers.
- **Production plumbing** — health check, generated secrets, persistent disk layout, idempotent seeding, and a live-database backup command.

## Quick start

### Requirements

- Node.js 22 or newer (Node 24 recommended)
- npm 10 or newer

No Docker Desktop, PostgreSQL, or external service is required for local development.

### Install and run

```bash
npm ci
cp .env.example .env
```

Generate three independent secrets and paste them into `.env` (`AUTH_SECRET`, `VERIFICATION_SECRET`, `PHOTO_SIGNING_SECRET`):

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

On Windows PowerShell, use `Copy-Item .env.example .env` for the copy step.

```bash
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Open **http://localhost:3000**. The SQLite database is created at `prisma/dev.db`; private photos and documents are written to `private-photos/` and `private-documents/`, both git-ignored.

### Demo accounts

Every demo account starts with the temporary password **`DemoPass!2026`** and must change it at first sign-in.

| Role | Login |
|---|---|
| Super Admin | `superadmin@inu.edu.et` |
| Registrar | `registrar@inu.edu.et` |
| Print Officer | `print.officer@inu.edu.et` |
| College Officer | `college.officer@inu.edu.et` |
| Verifier | `verifier@inu.edu.et` |
| Student | `INU-2026-0001` … `INU-2026-0030` |

The College Officer is scoped to the College of Agriculture.

> **Seed behaviour:** `npm run db:seed` is idempotent. It refreshes the catalogue, roles, and settings but **does not overwrite an existing user's password** after the first run. For a clean local demo database, stop the server, delete `prisma/dev.db` (plus `-wal`/`-shm` sidecars if present), then rerun the migration and seed commands. To restore the documented demo credentials without deleting anything, run `RESET_DEMO_PASSWORDS=true npm run db:seed` once, then leave the flag unset.

## Academic catalogue

The single source of truth is [`lib/academic-structure.ts`](lib/academic-structure.ts). Prisma is seeded from it, so the landing page, registration wizard, directories, and reports always agree.

| College | Code | Departments | Programmes |
|---|---|--:|--:|
| College of Agriculture | `AGR` | 10 | 10 |
| College of Business and Economics | `BE` | 6 | 6 |
| College of Education and Behavioral Sciences | `EBS` | 6 | 6 |
| College of Engineering and Technology | `ET` | 9 | 9 |
| College of Medicine and Health Sciences | `MHS` | 11 | 11 |
| College of Natural and Computational Sciences | `NCS` | 8 | 8 |
| College of Social Sciences and Humanities | `SSH` | 10 | 10 |
| School of Law | `LAW` | 1 | 1 |
| **Total** | | **61** | **61** |

Five-year programmes: Civil, Electrical and Computer, Hydraulic and Water Resource, Software, and Mining Engineering; Pharmacy; Law. Medicine is the seven-year programme. All others are four years. Update the catalogue file and rerun the seed to apply changes everywhere.

## Environment variables

Copy [`.env.example`](.env.example) for local development or [`.env.render.example`](.env.render.example) for a manually created Render service. The application reads environment variables at runtime; never commit `.env`.

### Core

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | SQLite URL. Local: `file:./dev.db`. Render: `file:/var/data/inu-id.db`. |
| `AUTH_SECRET` | Yes | Base secret for private-photo URL signing; also a fallback for verification. At least 32 characters. |
| `VERIFICATION_SECRET` | Recommended | Independent HMAC secret for QR verification tokens. Falls back to `AUTH_SECRET`. |
| `PHOTO_SIGNING_SECRET` | Recommended | Independent HMAC secret for five-minute private-photo URLs. Falls back to `AUTH_SECRET`. |
| `NEXT_PUBLIC_APP_URL` | Optional | Public HTTPS origin used in QR links and password-reset emails. On Render, `RENDER_EXTERNAL_URL` is used when unset. |

### Storage

| Variable | Default | Purpose |
|---|---|---|
| `PHOTO_STORAGE_DRIVER` | `local` | `local` or `s3`. |
| `PHOTO_STORAGE_DIR` | `private-photos` | Local private photo root. On Render: `/var/data/private-photos`. |
| `PRIVATE_DOCUMENTS_DIR` | `private-documents` | Replacement-request documents. On Render: `/var/data/private-documents`. |
| `S3_BUCKET`, `AWS_REGION`, `S3_ENDPOINT` | — | Private S3-compatible bucket for photos. Keep it private. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | — | Optional explicit S3 credentials; otherwise the AWS credential chain is used. |

### Email and recovery

| Variable | Purpose |
|---|---|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Password-reset delivery. In production, without `SMTP_HOST` or `SMS_WEBHOOK_URL`, reset requests return `503`. Reset URLs are never logged. |
| `SMS_WEBHOOK_URL` | Optional SMS recovery webhook. |
| `TRUSTED_PROXY_IPS` | Comma-separated proxy addresses/ranges, or `*`. Required for rate-limit identity behind a proxy; Render uses `*`. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated additional origins for cross-origin API clients. Same-origin is always allowed. |

### Seeding and bootstrap

| Variable | Purpose |
|---|---|
| `ALLOW_DEMO_SEED` | Outside production, demo data is always seeded. In production, set `true` only for a demo deployment. |
| `RESET_DEMO_PASSWORDS` | Set `true` for one seed run to restore demo passwords and force a first-login change. Leave it false otherwise. |
| `INITIAL_ADMIN_EMAIL` | Email of the first Super Admin for a non-demo production deployment. |
| `INITIAL_ADMIN_PASSWORD` | Password for that account, at least 12 characters. The account must change it at first sign-in. |
| `INITIAL_ADMIN_FIRST_NAME`, `INITIAL_ADMIN_LAST_NAME` | Optional English names (defaults: System Administrator). |
| `INITIAL_ADMIN_FIRST_NAME_AM`, `INITIAL_ADMIN_LAST_NAME_AM` | Optional Amharic names. |

The seed always creates roles, the academic catalogue, and settings. In production it skips every demo account unless `ALLOW_DEMO_SEED=true`. If demo seeding is off and no Super Admin exists, it stops with a clear error instead of starting an unadministrable system.

## Deploy to Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AbelGit33/StudId-centers)

The repository includes a [Render Blueprint](render.yaml) tuned for this app.

### Why a paid service and a disk?

Prisma uses SQLite, and private photos/documents are written to disk. Render's free web services have an ephemeral filesystem and cannot attach disks, so data would disappear on every deploy or restart. The blueprint uses the smallest paid plan with a **1 GB persistent disk mounted at `/var/data`**.

### Steps

1. Open the [repository](https://github.com/AbelGit33/StudId-centers) and sign in to Render with access to it. Use a fork if you want to keep deployment changes separate.
2. Click **Deploy to Render** above, or in Render choose **New → Blueprint**, select the repository, and apply the detected `render.yaml`.
3. Review the service: `inu-id`, Node runtime, Frankfurt region, `/api/health` health check, and the `inu-id-data` disk.
4. Wait for the build and first boot. The start command applies migrations, seeds the catalogue, and starts Next.js.
5. Open the service URL. Confirm `https://<service>.onrender.com/api/health` returns `{"status":"ok","database":"up",...}`.
6. Sign in with a demo account.

> Deploying from `render.yaml` requires no manual environment entry: the Blueprint generates the secrets and sets the disk paths. If you create the web service manually, attach a 1 GB disk at `/var/data` first, then paste the values from [`.env.render.example`](.env.render.example).

The first deployment seeds the full demo dataset because `ALLOW_DEMO_SEED=true` in `render.yaml`. **Do not enter real student data until you complete the hardening steps below.**

### What the start command does

Render cannot access a persistent disk during build or pre-deploy phases. Therefore [`scripts/render-start.mjs`](scripts/render-start.mjs) runs at boot, in this order:

1. Creates the disk directories if needed.
2. Applies pending Prisma migrations (`prisma migrate deploy`).
3. Runs the idempotent seed.
4. Starts `next start` on `0.0.0.0:$PORT`.

This also means:
- Deploys briefly interrupt service (a disk prevents zero-downtime deploys).
- Only **one instance** can use the disk; do not enable autoscaling or multiple instances.
- Migration failures stop the boot, so the health check stays red and the previous deploy is retained.

### Custom domain

1. Add the domain in Render under **Settings → Custom Domains** and create the DNS records Render shows.
2. Set `NEXT_PUBLIC_APP_URL=https://id.your-university.edu.et` in the service environment.
3. Redeploy or restart so links and QR codes use the new origin.

`RENDER_EXTERNAL_URL` is used automatically until then, so the default `onrender.com` URL works out of the box.

### Production hardening

Do this before using real data:

1. **Take a backup** (see [Backups](#backups-and-restore)).
2. **Disable demo seeding:** set `ALLOW_DEMO_SEED=false`.
3. **Create the first administrator:** set `INITIAL_ADMIN_EMAIL` and a strong `INITIAL_ADMIN_PASSWORD` (12+ characters, mixed case, number, symbol).
4. **Start from a clean database** for a real deployment. The seed does not delete demo accounts that already exist. In the Render Shell, remove the database files and restart:
   ```bash
   rm -f /var/data/inu-id.db /var/data/inu-id.db-wal /var/data/inu-id.db-shm
   ```
   With the two settings above in place, the next boot creates a clean catalogue and the initial administrator only. Alternatively, keep the data and delete the five demo staff accounts and all demo students through the Super Admin UI before disabling demo seeding.
5. **Configure recovery email:** add SMTP settings if password reset must send email.
6. **Review the placeholders:** replace the landing-page community statistic in [`lib/stats.ts`](lib/stats.ts) with a verified university figure.
7. **Protect the deployment:** enable Render notifications, restrict repository access, and keep the service on HTTPS.

> Rotating `VERIFICATION_SECRET` invalidates previously issued QR tokens. Rotating `PHOTO_SIGNING_SECRET` only expires outstanding five-minute photo links. Back up the database before changing either.

### Private photo storage on Render

The blueprint stores photos under `/var/data/private-photos`. They are served only through HMAC-signed, five-minute URLs; there is no public photo directory.

For a larger deployment, move photos to a private S3-compatible bucket:

```env
PHOTO_STORAGE_DRIVER=s3
S3_BUCKET=your-private-bucket
AWS_REGION=eu-central-1
# Optional for MinIO/Cloudflare R2/Backblaze:
S3_ENDPOINT=https://...
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
```

The SQLite database and replacement documents still need the disk unless you migrate those separately.

## Backups and restore

Render creates daily disk snapshots and keeps them for seven days, but Render explicitly advises **not** to restore a disk snapshot for a custom database such as SQLite. Use application-level backups as the primary strategy and snapshots only as a last resort.

### Create a consistent SQLite backup

[`scripts/backup-db.mjs`](scripts/backup-db.mjs) uses SQLite's `VACUUM INTO`, which includes committed WAL data without stopping the app:

```bash
npm run db:backup
npm run db:backup -- /var/data/backups/inu-id-2026-12-15.db
```

On Render, run it from the service **Shell**, then copy it off the disk with SCP or Magic Wormhole (both are available on Render native runtimes). Keep database, `private-photos/`, and `private-documents/` backups together and encrypted.

### Local restore

Stop the dev server before replacing a live database:

```powershell
Copy-Item prisma\dev.db .\backups\dev-before-restore.db
Copy-Item .\backups\inu-id-2026-12-15.db prisma\dev.db
Remove-Item prisma\dev.db-wal,prisma\dev.db-shm -ErrorAction SilentlyContinue
npm run dev
```

### Render restore

A safe restore needs a no-write window:

1. Put the service into maintenance mode (paid plans) or arrange downtime.
2. Copy the backup to `/var/data/`.
3. Replace `/var/data/inu-id.db`, remove `-wal`/`-shm` sidecars, and restart the service.
4. Verify `/api/health`, sign in, and spot-check records, photos, and QR verification.

Test the whole procedure on a staging service before relying on it. Never point two running instances at the same SQLite file.

## Docker

The app also builds as a standalone Docker image:

```bash
docker compose up --build
```

The entrypoint applies migrations, seeds, and starts the standalone server. Named volumes preserve the database and private files. `docker-compose.yml` also provisions a PostgreSQL 16 service, but the application currently uses SQLite; that service is intentionally unused and its ports are not published.

To build the standalone image manually, the Dockerfile sets `BUILD_STANDALONE=true`, which enables Next.js standalone output. Render's native Node runtime builds without that flag and starts with `next start`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server. |
| `npm run build` | Create a production build. |
| `npm run start` | Start a local production server (after `build`). |
| `npm run start:render` | Production boot sequence: migrations → seed → server. Used by Render. |
| `npm run lint` | Run ESLint across the project. |
| `npm run typecheck` | Run strict TypeScript checking. |
| `npm run test` | Run the RBAC, ID-generation, and lifecycle tests. |
| `npm run test:unit` | Run the Vitest suite. |
| `npm run test:e2e` | Run Playwright tests (requires a running app). |
| `npm run db:generate` | Regenerate the Prisma client. |
| `npm run db:migrate` | Create/apply development migrations. |
| `npm run db:migrate:deploy` | Apply committed migrations in any environment. |
| `npm run db:seed` | Seed roles, catalogue, settings, and (outside production) demo data. |
| `npm run db:backup` | Write a consistent SQLite backup with `VACUUM INTO`. |

## Project structure

```text
app/
  (marketing)/         Public landing page
  login/               Sign-in, recovery, password change
  app/                 Role-scoped portals (admin, students, photos, print queue, …)
  verify/ scan/        Public verification and QR scanner
  api/                 Route handlers, including /api/health and /api/docs
components/            Shared UI, header, photo studio, card designer
lib/                   Auth, RBAC, catalogue, storage, validation, security helpers
messages/              English and Amharic copy
prisma/                Schema, migrations, catalogue seed
public/                Campus photography, logos, favicon
scripts/               Render start and SQLite backup utilities
tests/ e2e/            Automated checks
render.yaml            Render Blueprint
```

## Health and API

- `GET /api/health` — database connectivity probe used by Render. Returns `200` with `database: "up"` or `503` with `database: "down"`.
- `GET /api/docs` — OpenAPI 3.1 description; send `Accept: text/html` for a readable endpoint list.

All API responses are `no-store`; verification routes also disable caching explicitly.

## Security notes

- Passwords are hashed with bcrypt (cost 12); sessions are random tokens stored as SHA-256 hashes and sent in `HttpOnly`, `SameSite=Strict` cookies.
- Mutating API routes require a CSRF cookie/header pair and a same-origin `Origin` header. Proxy-aware origin detection supports Render and reverse proxies.
- Login and recovery endpoints are rate-limited; IP addresses are HMAC-hashed before storage.
- Uploads validate MIME type and magic bytes, and photos are re-encoded with Sharp to strip metadata.
- Photo URLs are HMAC-signed and expire after five minutes. Documents live outside `public/`.
- CSP, HSTS in production, frame denial, MIME-sniffing protection, a permissions policy, and cache controls are applied by [`proxy.ts`](proxy.ts).
- Secrets come from the environment. Demo credentials are for isolated demonstrations only.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `No Super Admin account exists` during boot | Set `INITIAL_ADMIN_EMAIL`/`INITIAL_ADMIN_PASSWORD`, or enable `ALLOW_DEMO_SEED` for a demo deployment. |
| `/api/health` returns `503` | Check `DATABASE_URL`, that `/var/data` is mounted, and the deploy logs for migration errors. |
| Prisma says `the URL must start with the protocol file:` | The project uses SQLite. Set `DATABASE_URL=file:./dev.db` locally or `file:/var/data/inu-id.db` on Render. A `mysql://`, TiDB, or `postgres://` URL requires migrating the Prisma schema and migrations first. |
| Photo uploads fail after changing storage | Use `PHOTO_STORAGE_DRIVER=local` locally, or set every S3/R2 variable and a private bucket for `s3`. |
| Data disappears after a redeploy | The disk is missing or the database/photos are outside `/var/data`. Free services cannot persist data. |
| `PHOTO_SIGNING_SECRET or a 32-character AUTH_SECRET is required` | Set `AUTH_SECRET` (and preferably `PHOTO_SIGNING_SECRET`) in the environment. |
| Login POST returns `403` | Check `TRUSTED_PROXY_IPS` and that the browser origin matches the deployed host. On Render, keep `TRUSTED_PROXY_IPS=*`. |
| Password-reset email never arrives | Configure `SMTP_HOST` and related values. In production, without `SMTP_HOST` or `SMS_WEBHOOK_URL`, reset requests return `503`; reset URLs are never logged. |
| QR verification reports tampered/expired | The `VERIFICATION_SECRET` changed or the token is older than its expiry. Reissue the card token. |
| `next start` warns about standalone output | Unset `BUILD_STANDALONE` for local/Render production; only the Docker build should set it. |
| Build is slow or runs out of memory | The blueprint uses the smallest paid instance. Upgrade the plan or trim dependencies. |
| Demo passwords stopped working | The seed does not reset passwords. Run `RESET_DEMO_PASSWORDS=true npm run db:seed` once, then unset it. |

## Known limitations

- SQLite and local disk storage are single-instance by design. A multi-instance or high-availability rollout should migrate to PostgreSQL and S3-compatible storage.
- Physical camera capture, printed QR scanning, printer output, and SMTP delivery still need hardware/provider acceptance testing.
- The landing-page `12K+` community figure is a placeholder.
- The Docker Compose PostgreSQL service is provisioned but unused.
- `ALLOW_DEMO_SEED=true` is convenient for a public demo but must never be used with real student data.

## Verification performed

The project has been checked with `tsc --noEmit`, full ESLint, all 12 Node tests, a production build, and browser smoke tests covering landing, login, registration, portals, light/dark/system themes, and public verification. See [`SECURITY-REVIEW.md`](SECURITY-REVIEW.md) and [`SECURITY-RISK-CHECKLIST.md`](SECURITY-RISK-CHECKLIST.md) for the security review trail.

---

Built for **Injibara University**.
