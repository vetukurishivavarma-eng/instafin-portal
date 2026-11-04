#!/bin/bash
# Copy every public table (schema + rows) from the Supabase project to the new Postgres (Neon).
#   SUPABASE_DB_PASSWORD='...' NEON_URL='postgresql://...' bash scripts/copy-supabase-to-neon.sh
# Re-run only into an EMPTY database (it creates the tables). RLS policies are dropped: the
# backend is the only client and connects as the owner.
set -euo pipefail
BIN="/c/Program Files/PostgreSQL/17/bin"
DUMP=$(mktemp)
PGPASSWORD="$SUPABASE_DB_PASSWORD" "$BIN/pg_dump" -h aws-1-ap-south-1.pooler.supabase.com -p 5432 \
  -U postgres.sknevfqnfmwjbimdzpjf -d postgres -n public --no-owner --no-acl \
  | sed '/^CREATE POLICY/,/;$/d' \
  | grep -v -E '^(ALTER TABLE .* ENABLE ROW LEVEL SECURITY|CREATE SCHEMA public;|COMMENT ON SCHEMA public)' > "$DUMP"
{
  echo 'CREATE SCHEMA IF NOT EXISTS extensions;'
  echo 'CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;'
  echo 'CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;'
  cat "$DUMP"
} | "$BIN/psql" "$NEON_URL" -v ON_ERROR_STOP=1 -q
rm "$DUMP"
"$BIN/psql" "$NEON_URL" -At -c "select 'leads', count(*) from leads union all select 'users', count(*) from users union all select 'lead_checklist_status', count(*) from lead_checklist_status"
