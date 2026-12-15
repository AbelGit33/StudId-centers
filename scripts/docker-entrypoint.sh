#!/bin/sh
set -eu

mkdir -p /app/data /app/private-photos /app/private-documents

npx prisma migrate deploy --schema prisma/schema.prisma
npx tsx prisma/seed.ts

exec node server.js
