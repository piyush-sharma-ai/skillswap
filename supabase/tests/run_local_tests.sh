#!/usr/bin/env bash
set -euo pipefail

PG_BIN="/opt/homebrew/opt/postgresql@16/bin"
if [ ! -x "$PG_BIN/initdb" ]; then
  PG_BIN="$(dirname "$(command -v psql)")"
fi

TEST_DIR="/tmp/skillswap_pgtest_$$"
PORT=55432
DB_NAME="skillswap_test"
ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"

cleanup() {
  if [ -d "$TEST_DIR" ]; then
    "$PG_BIN/pg_ctl" -D "$TEST_DIR" -m immediate stop >/dev/null 2>&1 || true
    rm -rf "$TEST_DIR"
  fi
}
trap cleanup EXIT

echo "1. Initializing ephemeral PostgreSQL 16 cluster..."
"$PG_BIN/initdb" -D "$TEST_DIR" -U postgres -A trust >/dev/null
"$PG_BIN/pg_ctl" -D "$TEST_DIR" -o "-p $PORT -k $TEST_DIR" -l "$TEST_DIR/pg.log" start >/dev/null
"$PG_BIN/createdb" -h "$TEST_DIR" -p "$PORT" -U postgres "$DB_NAME"

PSQL="$PG_BIN/psql -h $TEST_DIR -p $PORT -U postgres -d $DB_NAME -v ON_ERROR_STOP=1 -q"

echo "2. Setting up Supabase auth schema shim and roles..."
$PSQL <<'SQL'
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  email text,
  is_anonymous boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
END $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated;
SQL

echo "3. Applying migrations 001..006..."
for f in "$ROOT_DIR"/supabase/migrations/*.sql; do
  echo "   -> $(basename "$f")"
  $PSQL -f "$f"
done

echo "4. Running supabase/tests/database_tests.sql..."
$PSQL -f "$ROOT_DIR/supabase/tests/database_tests.sql"
echo "   -> database_tests.sql PASSED!"

echo "5. Running real multi-connection concurrency tests..."
# Bootstrap Visitor C for real concurrent connections
$PSQL <<'SQL'
INSERT INTO auth.users (id, email) VALUES ('33333333-3333-3333-3333-333333333333', 'anon-c@example.invalid');
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
SELECT public.bootstrap_demo_workspace();
SQL

# Race Test A: Two concurrent connections booking the exact same slot (slt-2-2)
RES_A1="/tmp/skillswap_conc_a1_$$"
RES_A2="/tmp/skillswap_conc_a2_$$"
(
  $PSQL -t -A -c "
    SET ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
    SELECT public.book_session(
      (SELECT id FROM public.demo_members WHERE member_key = 'mem-rahul'),
      (SELECT id FROM public.offers WHERE offer_key = 'off-2'),
      (SELECT id FROM public.time_slots WHERE slot_key = 'slt-2-2'),
      'conc-slot-1'
    );
  " > "$RES_A1"
) &
P1=$!
(
  $PSQL -t -A -c "
    SET ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
    SELECT public.book_session(
      (SELECT id FROM public.demo_members WHERE member_key = 'mem-arjun'),
      (SELECT id FROM public.offers WHERE offer_key = 'off-2'),
      (SELECT id FROM public.time_slots WHERE slot_key = 'slt-2-2'),
      'conc-slot-2'
    );
  " > "$RES_A2"
) &
P2=$!
wait $P1 $P2

OUT1=$(cat "$RES_A1"); OUT2=$(cat "$RES_A2")
rm -f "$RES_A1" "$RES_A2"
echo "   -> Concurrent same-slot Race 1: $OUT1"
echo "   -> Concurrent same-slot Race 2: $OUT2"

SUCCESS_COUNT=$(printf "%s\n%s\n" "$OUT1" "$OUT2" | grep -c '"success": true' || true)
FAIL_COUNT=$(printf "%s\n%s\n" "$OUT1" "$OUT2" | grep -c '"success": false' || true)
if [ "$SUCCESS_COUNT" -ne 1 ] || [ "$FAIL_COUNT" -ne 1 ]; then
  echo "FAIL: Expected exactly 1 success and 1 rejection for concurrent same-slot booking"
  exit 1
fi

# Race Test B: Concurrent spending attempts (Rohan has 9 credits; two 5-credit bookings race!)
RES_B1="/tmp/skillswap_conc_b1_$$"
RES_B2="/tmp/skillswap_conc_b2_$$"
(
  $PSQL -t -A -c "
    SET ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
    SELECT public.book_session(
      (SELECT id FROM public.demo_members WHERE member_key = 'mem-rohan'),
      (SELECT id FROM public.offers WHERE offer_key = 'off-8'),
      (SELECT id FROM public.time_slots WHERE slot_key = 'slt-8-1'),
      'conc-spend-1'
    );
  " > "$RES_B1"
) &
P1=$!
(
  $PSQL -t -A -c "
    SET ROLE authenticated;
    SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
    SELECT public.book_session(
      (SELECT id FROM public.demo_members WHERE member_key = 'mem-rohan'),
      (SELECT id FROM public.offers WHERE offer_key = 'off-8'),
      (SELECT id FROM public.time_slots WHERE slot_key = 'slt-8-2'),
      'conc-spend-2'
    );
  " > "$RES_B2"
) &
P2=$!
wait $P1 $P2

SPEND1=$(cat "$RES_B1"); SPEND2=$(cat "$RES_B2")
rm -f "$RES_B1" "$RES_B2"
echo "   -> Concurrent spend Race 1: $SPEND1"
echo "   -> Concurrent spend Race 2: $SPEND2"

SPEND_OK=$(printf "%s\n%s\n" "$SPEND1" "$SPEND2" | grep -c '"success": true' || true)
SPEND_FAIL=$(printf "%s\n%s\n" "$SPEND1" "$SPEND2" | grep -c '"success": false' || true)
if [ "$SPEND_OK" -ne 1 ] || [ "$SPEND_FAIL" -ne 1 ]; then
  echo "FAIL: Expected exactly 1 success and 1 rejection when spending 5+5 against 9 credits"
  exit 1
fi

# Verify reconciliation after concurrency races
$PSQL <<'SQL'
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
DO $$
DECLARE
  v_unreconciled int;
  v_rahul_bal int;
BEGIN
  SELECT COUNT(*) INTO v_unreconciled
  FROM public.reconcile_workspace_wallets()
  WHERE is_reconciled = false OR discrepancy <> 0 OR cached_balance < 0;
  ASSERT v_unreconciled = 0, 'All wallets must stay non-negative and reconciled after concurrent races';

  SELECT cached_balance INTO v_rahul_bal
  FROM public.reconcile_workspace_wallets()
  WHERE member_key = 'mem-rahul';
  ASSERT v_rahul_bal >= 0, 'Rahul balance must never go negative';
END $$;
SQL

echo "ALL POSTGRESQL INTEGRATION, RLS, AND CONCURRENCY TESTS PASSED!"
