#!/bin/sh
set -e

# Applies any migration not yet in the DB — safe to run on every container
# start (no-op when already up to date).
npx prisma migrate deploy

# prisma/seed.ts is all upserts-by-code or full delete+recreate of a table
# nothing else references by foreign key (BandConversionTable) — safe to
# re-run on every start. It's not optional seed data either:
# BandConversionTable has no rows without it, so raw-to-band score
# conversion (Listening/Reading results) would silently have nothing to
# look up. The admin account part only acts if SEED_ADMIN_EMAIL/PASSWORD
# are set, and upserts (same real credentials every time), so this never
# creates duplicate admins or resets an unrelated account.
npx prisma db seed

exec "$@"
