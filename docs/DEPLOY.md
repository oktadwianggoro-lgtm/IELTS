# Deploy — VPS self-hosted (Fase 17)

Target: one self-hosted VPS (not Vercel/serverless), Docker Compose for
the app + Postgres, Nginx on the host as the reverse proxy/TLS terminator.
Single instance by design — see `docker-compose.prod.yml`'s top comment
for why none of Next.js's multi-instance concerns (shared cache handler,
`deploymentId`, Server Actions encryption key sync) apply here.

## Prerequisites

- A VPS running Linux, with Docker and the Docker Compose plugin installed.
- Nginx installed on the VPS itself (not containerized — see
  `docker-compose.prod.yml`'s comment for why).
- A domain pointed at the VPS's IP, for `certbot`/Let's Encrypt.
- Node.js is **not** needed on the host — it only runs inside the `app`
  container.

## 1. Get the code onto the VPS

```bash
git clone <this repo's URL> /opt/success-ielts
cd /opt/success-ielts
```

## 2. Create the production `.env`

Copy `.env.example` to `.env` and fill in real values. A few are different
from local dev:

- `DATABASE_URL` — host must be `postgres` (the Compose service name), not
  `localhost`: `postgresql://success_ielts:<password>@postgres:5432/success_ielts?schema=public`.
  From inside the `app` container, `localhost` means the container itself,
  not the `postgres` container next to it.
- `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` — must match the
  credentials embedded in `DATABASE_URL` above; these three seed the
  Postgres container's own first-boot initialization.
- `AUTH_SECRET` — generate a real one: `openssl rand -base64 32`. Never
  reuse the dev value.
- `NEXT_PUBLIC_APP_URL` — `https://YOUR_DOMAIN` (the public URL, not
  `localhost`).
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` — upserted (by email) on
  every container start via `prisma/seed.ts`; the admin account it
  creates can change its own password afterward from `/profil` without
  that being overwritten (upsert only re-applies these two env vars'
  values, which only matters if you leave them pointing at the same
  account long-term — most operators unset them after first boot).
  Leaving these unset is fine — the app runs without an admin account,
  you'd just need to promote a user's `role` to `ADMIN` directly in the
  database instead.
- `PAYMENTS_ENABLED` — leave `false` (see `docs/DECISIONS.md` D-043); there
  is no real payment gateway integration to turn on yet.
- Leave `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, `AI_PROVIDER`/
  `AI_API_KEY`, `STORAGE_DRIVER`/`STORAGE_BUCKET` unset unless you
  genuinely have those credentials — the app is designed to keep working
  with them absent (no fake/placeholder integrations, see `docs/DECISIONS.md`
  throughout).

## 3. Build and start

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

This builds the image, starts Postgres (waiting for its healthcheck),
then starts the app. The app's entrypoint (`docker-entrypoint.sh`) runs
`prisma migrate deploy` then `prisma db seed` automatically on every
start — both are safe to re-run (migrate applies only what's missing;
seed is all upserts-by-code or a full delete+recreate of a table nothing
else references by foreign key). Seeding isn't just the admin account —
it also fills `BandConversionTable`, `Achievement`, and
`OfficialResource`, which the app has no fallback data for.

Check it came up:

```bash
docker compose -f docker-compose.prod.yml logs -f app
curl -I http://127.0.0.1:3000
```

## 4. Nginx + TLS

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo cp deploy/nginx.conf.example /etc/nginx/sites-available/success-ielts
sudo $EDITOR /etc/nginx/sites-available/success-ielts   # replace YOUR_DOMAIN
sudo ln -s /etc/nginx/sites-available/success-ielts /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d YOUR_DOMAIN
```

`certbot --nginx` edits the file in place to add the certificate, key,
and an HTTP→HTTPS redirect — don't hand-write TLS directives into it
yourself first.

Read `deploy/nginx.conf.example`'s own comments before changing it — the
`Host`/`X-Forwarded-*` forwarding and `proxy_buffering off` lines are each
tied to a specific thing elsewhere in the app that breaks without them
(`auth.ts`'s `trustHost`, Next.js's Suspense streaming).

## 5. Verify end to end

Visit `https://YOUR_DOMAIN/dashboard` (a guest account is created
automatically), then sign in at `/login` as the seeded admin and confirm
sign-in/sign-out works (this is the flow D-036/D-042/D-044 spent the most effort
getting right — worth checking for real on the actual deployment target,
not just trusting local E2E results).

## Updating / redeploying

```bash
cd /opt/success-ielts
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Rebuilds the image and recreates the `app` container; `postgres` and its
data volume are untouched. Migrations run automatically on the new
container's first start, same as initial setup.

### Upgrading to the 30-pack release (December 2026)

- The migration `20261221100233_paket_tryout` only adds a column and two tables.
  Take a `pg_dump` first anyway.
- Import the packs after the new container starts, otherwise `/tryout` has no
  packs: run `npm run content:import:publish` inside the `app` container.
- The repository and image grow by about 100 MB of audio.
- Speaking uploads need up to 16 MB. `next.config.ts` and
  `deploy/nginx.conf.example` already allow it; if your live Nginx file is older,
  check that it has `client_max_body_size 16m;`.

## Backups

Not built in this fase — `success_ielts_pg_data` (Postgres) and
`success_ielts_storage` (Speaking recordings) are named Docker volumes;
back them up with whatever mechanism you already use for the VPS itself
(e.g. `pg_dump` on a cron, or a volume-level snapshot). Deliberately out
of scope here rather than built half-heartedly — see `docs/DECISIONS.md`'s
recurring "don't build half-finished" principle.

## What this deliberately does NOT cover

- **Object storage for recordings** — `storage/speaking-recordings` stays
  on the VPS's local disk via the `success_ielts_storage` volume (see
  D-037). Migrating to S3/R2/etc. needs real credentials this environment
  doesn't have; `lib/speaking/storage.ts` is isolated specifically so that
  migration is a contained change later.
- **Server-side token revocation beyond sign-out** — D-044 already
  covers the sign-out race. A full session-management UI ("sign out all
  devices", listing active sessions) is a separate, unbuilt feature.
- **Multi-instance/horizontal scaling** — see `docker-compose.prod.yml`'s
  top comment. Revisit if this ever needs more than one VPS.
- **Automated backups, monitoring/alerting, log shipping** — none of
  these are configured; add them if/when actually needed rather than
  guessing at requirements now.
