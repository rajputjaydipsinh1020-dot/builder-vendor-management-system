#!/usr/bin/env bash
# Runs the database tests on a THROWAWAY local PostgreSQL (not on Supabase).
# Needs PostgreSQL 15+ installed. Run as a normal (non-root) user.
set -euo pipefail
cd "$(dirname "$0")/.."
BIN="${PG_BIN:-$(dirname "$(command -v pg_ctl || ls /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")}"
DIR="$(mktemp -d)"
trap '"$BIN/pg_ctl" -D "$DIR/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT
"$BIN/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null
"$BIN/pg_ctl" -D "$DIR/data" -o "-k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
run() { "$BIN/psql" -h "$DIR" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -X -f "$1"; }
run supabase/tests/local_supabase_stub.sql
run supabase/schema.sql
run supabase/policies.sql
# The upgrade must also apply cleanly (and twice) on a current database.
run supabase/upgrade-001.sql
run supabase/upgrade-001.sql
run supabase/upgrade-002.sql
run supabase/upgrade-002.sql
run supabase/upgrade-003.sql
run supabase/upgrade-003.sql
OUT=""
for file in supabase/tests/security_and_logic.test.sql supabase/tests/seed.test.sql supabase/tests/rbac.test.sql; do
  OUT+="$(run "$file" 2>&1)"$'\n' || { echo "$OUT"; exit 1; }
done
echo "$OUT" | sed -n 's/.*NOTICE:  //p'
echo "ALL DATABASE TESTS PASSED ($(echo "$OUT" | grep -c 'PASS:') checks)"
