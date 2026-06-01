#!/bin/sh
set -e

echo "Applying database migrations..."
npx prisma migrate deploy

echo "Starting API + SPA on port ${PORT:-3000}..."
exec node dist/src/main.js
