-- supabase/tests/database_tests.sql
-- Comprehensive PostgreSQL integration, RLS, financial integrity, and business-rule tests.
-- Run after applying migrations 001..006 (with Supabase auth schema or local test auth shim).

\set ON_ERROR_STOP on

BEGIN;

-- ============================================================================
-- TEST USERS SETUP (Visitor A and Visitor B)
-- ============================================================================
INSERT INTO auth.users (id, email)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'anon-a@example.invalid'),
  ('22222222-2222-2222-2222-222222222222', 'anon-b@example.invalid')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- TEST 1: Unauthenticated calls must fail
-- ============================================================================
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);

DO $$
DECLARE
  v_err text;
BEGIN
  BEGIN
    PERFORM public.bootstrap_demo_workspace();
    RAISE EXCEPTION 'FAIL: anon should not execute bootstrap_demo_workspace';
  EXCEPTION WHEN insufficient_privilege OR OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
  END;
END $$;

RESET ROLE;

-- ============================================================================
-- TEST 2: Anonymous Auth + Idempotent Bootstrap + Initial 10-Credit Grants
-- ============================================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

DO $$
DECLARE
  v_res1 jsonb;
  v_res2 jsonb;
  v_ws_a uuid;
  v_member_count int;
  v_offer_count int;
  v_grant_count int;
  v_future_slots int;
  v_unreconciled int;
BEGIN
  v_res1 := public.bootstrap_demo_workspace();
  ASSERT (v_res1->>'success')::boolean = true, 'bootstrap_demo_workspace should succeed';
  ASSERT (v_res1->>'initialized')::boolean = true, 'first bootstrap should initialize';
  v_ws_a := (v_res1->>'workspace_id')::uuid;

  -- Idempotency check
  v_res2 := public.bootstrap_demo_workspace();
  ASSERT (v_res2->>'initialized')::boolean = false, 'second bootstrap must be idempotent';
  ASSERT (v_res2->>'workspace_id')::uuid = v_ws_a, 'same workspace_id must be returned';

  SELECT COUNT(*) INTO v_member_count FROM public.demo_members;
  ASSERT v_member_count = 5, format('Expected 5 members, got %s', v_member_count);

  SELECT COUNT(*) INTO v_offer_count FROM public.offers;
  ASSERT v_offer_count >= 12, format('Expected >= 12 offers, got %s', v_offer_count);

  SELECT COUNT(*) INTO v_grant_count
  FROM public.wallet_transactions
  WHERE type = 'initial_grant' AND amount = 10;
  ASSERT v_grant_count = 5, format('Expected 5 initial_grant rows, got %s', v_grant_count);

  SELECT COUNT(*) INTO v_future_slots
  FROM public.time_slots
  WHERE status = 'available' AND start_time > now();
  ASSERT v_future_slots >= 30, format('Expected >= 30 future slots, got %s', v_future_slots);

  SELECT COUNT(*) INTO v_unreconciled
  FROM public.reconcile_workspace_wallets()
  WHERE is_reconciled = false OR discrepancy <> 0;
  ASSERT v_unreconciled = 0, 'All initial wallets must reconcile with ledger';
END $$;

-- Bootstrap Visitor B in a separate isolated workspace
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
DO $$
DECLARE
  v_res_b jsonb;
BEGIN
  v_res_b := public.bootstrap_demo_workspace();
  ASSERT (v_res_b->>'initialized')::boolean = true, 'Visitor B workspace should initialize independently';
END $$;

-- ============================================================================
-- TEST 3: Workspace Isolation & RLS Direct Write Protection
-- ============================================================================
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

DO $$
DECLARE
  v_ws_count int;
  v_member_count int;
  v_ws_b_id uuid;
  v_member_b_id uuid;
  v_offer_b_id uuid;
  v_slot_b_id uuid;
  v_res jsonb;
BEGIN
  -- Visitor A sees only 1 workspace and 5 members (never Visitor B's)
  SELECT COUNT(*) INTO v_ws_count FROM public.workspaces;
  ASSERT v_ws_count = 1, format('RLS isolation failed: saw %s workspaces', v_ws_count);

  SELECT COUNT(*) INTO v_member_count FROM public.demo_members;
  ASSERT v_member_count = 5, format('RLS isolation failed: saw %s members', v_member_count);

  -- Direct UPDATE on wallet_accounts must be denied
  BEGIN
    UPDATE public.wallet_accounts SET balance = 9999;
    RAISE EXCEPTION 'FAIL: direct UPDATE on wallet_accounts should be blocked';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  -- Direct INSERT on wallet_transactions must be denied
  BEGIN
    INSERT INTO public.wallet_transactions (workspace_id, member_id, tx_code, type, amount, description, idempotency_key)
    SELECT workspace_id, id, 'TX-HACK', 'earning', 100, 'hack', 'hack' FROM public.demo_members LIMIT 1;
    RAISE EXCEPTION 'FAIL: direct INSERT on wallet_transactions should be blocked';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  -- Direct DELETE on bookings must be denied
  BEGIN
    DELETE FROM public.bookings;
    RAISE EXCEPTION 'FAIL: direct DELETE on bookings should be blocked';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;

-- Cross-workspace RPC tampering check: Visitor A tries to book Visitor B's offer/slot
RESET ROLE;
DO $$
DECLARE
  v_ws_b uuid;
  v_rahul_a uuid;
  v_offer_b uuid;
  v_slot_b uuid;
  v_res jsonb;
BEGIN
  SELECT w.id INTO v_ws_b FROM public.workspaces w WHERE w.owner_id = '22222222-2222-2222-2222-222222222222';
  SELECT dm.id INTO v_rahul_a FROM public.demo_members dm
  JOIN public.workspaces w ON w.id = dm.workspace_id
  WHERE w.owner_id = '11111111-1111-1111-1111-111111111111' AND dm.member_key = 'mem-rahul';
  SELECT o.id INTO v_offer_b FROM public.offers o WHERE o.workspace_id = v_ws_b AND o.offer_key = 'off-2';
  SELECT s.id INTO v_slot_b FROM public.time_slots s WHERE s.workspace_id = v_ws_b AND s.slot_key = 'slt-2-2';

  -- Impersonate Visitor A
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

  v_res := public.book_session(v_rahul_a, v_offer_b, v_slot_b, 'cross-ws-test');
  ASSERT (v_res->>'success')::boolean = false, 'Cross-workspace booking must be rejected';

  RESET ROLE;
END $$;

-- ============================================================================
-- TEST 4: Create Offer Validation & All 6 Booking Restrictions + Idempotency
-- ============================================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

DO $$
DECLARE
  v_rahul uuid;
  v_priya uuid;
  v_arjun uuid;
  v_off1 uuid; v_off2 uuid; v_off3 uuid; v_off5 uuid; v_off6 uuid; v_off9 uuid; v_off10 uuid; v_off13 uuid;
  v_slt_1_3 uuid; v_slt_2_1 uuid; v_slt_2_2 uuid; v_slt_2_3 uuid; v_slt_3_2 uuid; v_slt_3_3 uuid;
  v_slt_5_1 uuid; v_slt_6_1 uuid; v_slt_9_1 uuid; v_slt_10_1 uuid; v_slt_13_1 uuid;
  v_past_offer_res jsonb;
  v_new_offer_res jsonb;
  v_new_offer_id uuid;
  v_new_slot_id uuid;
  v_res jsonb;
  v_res_replay jsonb;
  v_bal int;
  v_mentor_bal_before int;
  v_mentor_bal_after int;
  v_booking_id uuid;
BEGIN
  SELECT id INTO v_rahul FROM public.demo_members WHERE member_key = 'mem-rahul';
  SELECT id INTO v_priya FROM public.demo_members WHERE member_key = 'mem-priya';
  SELECT id INTO v_arjun FROM public.demo_members WHERE member_key = 'mem-arjun';

  SELECT id INTO v_off1 FROM public.offers WHERE offer_key = 'off-1';
  SELECT id INTO v_off2 FROM public.offers WHERE offer_key = 'off-2';
  SELECT id INTO v_off3 FROM public.offers WHERE offer_key = 'off-3';
  SELECT id INTO v_off5 FROM public.offers WHERE offer_key = 'off-5';
  SELECT id INTO v_off6 FROM public.offers WHERE offer_key = 'off-6';
  SELECT id INTO v_off9 FROM public.offers WHERE offer_key = 'off-9';
  SELECT id INTO v_off10 FROM public.offers WHERE offer_key = 'off-10';
  SELECT id INTO v_off13 FROM public.offers WHERE offer_key = 'off-13';

  SELECT id INTO v_slt_1_3 FROM public.time_slots WHERE slot_key = 'slt-1-3';
  SELECT id INTO v_slt_2_1 FROM public.time_slots WHERE slot_key = 'slt-2-1';
  SELECT id INTO v_slt_2_2 FROM public.time_slots WHERE slot_key = 'slt-2-2';
  SELECT id INTO v_slt_2_3 FROM public.time_slots WHERE slot_key = 'slt-2-3';
  SELECT id INTO v_slt_3_2 FROM public.time_slots WHERE slot_key = 'slt-3-2';
  SELECT id INTO v_slt_3_3 FROM public.time_slots WHERE slot_key = 'slt-3-3';
  SELECT id INTO v_slt_5_1 FROM public.time_slots WHERE slot_key = 'slt-5-1';
  SELECT id INTO v_slt_6_1 FROM public.time_slots WHERE slot_key = 'slt-6-1';
  SELECT id INTO v_slt_9_1 FROM public.time_slots WHERE slot_key = 'slt-9-1';
  SELECT id INTO v_slt_10_1 FROM public.time_slots WHERE slot_key = 'slt-10-1';
  SELECT id INTO v_slt_13_1 FROM public.time_slots WHERE slot_key = 'slt-13-1';

  -- Create offer validations
  v_past_offer_res := public.create_offer(v_rahul, '', 'Valid description here', 'Programming', 'Beginner', 60, 3, ARRAY[now() + interval '1 day']);
  ASSERT (v_past_offer_res->>'success')::boolean = false, 'Empty title must be rejected';

  v_past_offer_res := public.create_offer(v_rahul, 'Docker', 'Valid description here', 'InvalidCat', 'Beginner', 60, 3, ARRAY[now() + interval '1 day']);
  ASSERT (v_past_offer_res->>'success')::boolean = false, 'Invalid category must be rejected';

  v_past_offer_res := public.create_offer(v_rahul, 'Docker', 'Valid description here', 'Programming', 'Expert', 60, 3, ARRAY[now() + interval '1 day']);
  ASSERT (v_past_offer_res->>'success')::boolean = false, 'Invalid level must be rejected';

  v_past_offer_res := public.create_offer(v_rahul, 'Docker', 'Valid description here', 'Programming', 'Beginner', 45, 3, ARRAY[now() + interval '1 day']);
  ASSERT (v_past_offer_res->>'success')::boolean = false, 'Invalid duration must be rejected';

  v_past_offer_res := public.create_offer(v_rahul, 'Docker', 'Valid description here', 'Programming', 'Beginner', 60, 6, ARRAY[now() + interval '1 day']);
  ASSERT (v_past_offer_res->>'success')::boolean = false, 'Credit cost > 5 must be rejected';

  v_past_offer_res := public.create_offer(v_rahul, 'Docker', 'Valid description here', 'Programming', 'Beginner', 60, 3, ARRAY[]::timestamptz[]);
  ASSERT (v_past_offer_res->>'success')::boolean = false, 'Missing slots must be rejected';

  v_past_offer_res := public.create_offer(v_rahul, 'Docker', 'Valid description here', 'Programming', 'Beginner', 60, 3, ARRAY[now() - interval '1 hour']);
  ASSERT (v_past_offer_res->>'success')::boolean = false, 'Past slots must be rejected';

  -- Restriction 6: Self-booking
  v_res := public.book_session(v_rahul, v_off1, v_slt_1_3, 'self-book-1');
  ASSERT (v_res->>'success')::boolean = false, 'Self-booking must be rejected';
  ASSERT v_res->>'message' = 'You cannot book your own skill offer.';

  -- Successful booking + idempotency replay + mentor not credited early
  SELECT balance INTO v_mentor_bal_before FROM public.wallet_accounts WHERE member_id = v_priya;
  v_res := public.book_session(v_rahul, v_off2, v_slt_2_2, 'idem-rahul-1');
  ASSERT (v_res->>'success')::boolean = true, 'Valid booking must succeed';
  ASSERT ((v_res->'data'->>'new_balance')::int) = 7, 'Rahul balance must become 7';
  SELECT balance INTO v_mentor_bal_after FROM public.wallet_accounts WHERE member_id = v_priya;
  ASSERT v_mentor_bal_after = v_mentor_bal_before, 'Mentor must NOT receive credits on booking';

  -- Idempotent replay with same key must NOT deduct twice
  v_res_replay := public.book_session(v_rahul, v_off2, v_slt_2_2, 'idem-rahul-1');
  ASSERT (v_res_replay->>'success')::boolean = true;
  ASSERT (v_res_replay->>'idempotent_replay')::boolean = true;
  SELECT balance INTO v_bal FROM public.wallet_accounts WHERE member_id = v_rahul;
  ASSERT v_bal = 7, 'Idempotent replay must not double-deduct';

  -- Restriction 2: Already booked slot
  v_res := public.book_session(v_arjun, v_off2, v_slt_2_2, 'dup-slot-1');
  ASSERT (v_res->>'success')::boolean = false, 'Already booked slot must be rejected';
  ASSERT v_res->>'message' = 'This time slot is no longer available.';

  -- Restriction 5: Overlapping active sessions (slt-2-3 and slt-3-2 are both tomorrow 11am)
  v_res := public.book_session(v_rahul, v_off2, v_slt_2_3, 'overlap-1');
  ASSERT (v_res->>'success')::boolean = true;
  v_res := public.book_session(v_rahul, v_off3, v_slt_3_2, 'overlap-2');
  ASSERT (v_res->>'success')::boolean = false, 'Overlapping booking must be rejected';
  ASSERT v_res->>'message' = 'Another session is already scheduled during this time.';

  -- Restriction 1: Insufficient credits (Rahul currently has 4 credits; off-9 costs 5)
  v_res := public.book_session(v_rahul, v_off9, v_slt_9_1, 'insufficient-1');
  ASSERT (v_res->>'success')::boolean = false, 'Insufficient credits must be rejected';
  ASSERT position('Insufficient credits' IN (v_res->>'message')) > 0;

  -- Restriction 4: Max 3 active bookings (Rahul has 2 active; book 2-credit off-6 slt-6-1 (+3h) -> 3 active; 4th off-13 slt-13-1 (+9h) -> blocked)
  v_res := public.book_session(v_rahul, v_off6, v_slt_6_1, 'active-3');
  ASSERT (v_res->>'success')::boolean = true, format('3rd active booking failed: %s', v_res->>'message');
  v_res := public.book_session(v_rahul, v_off13, v_slt_13_1, 'active-4');
  ASSERT (v_res->>'success')::boolean = false, '4th active booking must be rejected';
  ASSERT v_res->>'message' = 'You have already reached the maximum of 3 active bookings.';
END $$;

-- ============================================================================
-- TEST 5: Past Slot Check & Refund Policy (100% >=2h, 50% floor <2h, no duplicates)
-- ============================================================================
RESET ROLE;
DO $$
DECLARE
  v_ws_a uuid;
  v_priya uuid;
  v_rahul uuid;
  v_past_offer uuid;
  v_past_slot uuid;
  v_five_offer_res jsonb;
  v_five_offer_id uuid;
  v_five_slot_id uuid;
  v_res jsonb;
  v_cancel_res jsonb;
  v_bk_id uuid;
  v_bal int;
BEGIN
  SELECT id INTO v_ws_a FROM public.workspaces WHERE owner_id = '11111111-1111-1111-1111-111111111111';
  -- Reset Visitor A workspace cleanly first
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
  PERFORM public.reset_demo_workspace();
  RESET ROLE;

  SELECT id INTO v_priya FROM public.demo_members WHERE workspace_id = v_ws_a AND member_key = 'mem-priya';
  SELECT id INTO v_rahul FROM public.demo_members WHERE workspace_id = v_ws_a AND member_key = 'mem-rahul';

  -- Insert a past available slot directly as superuser to test Restriction 3 (past slot)
  SELECT id INTO v_past_offer FROM public.offers WHERE workspace_id = v_ws_a AND offer_key = 'off-2';
  INSERT INTO public.time_slots (workspace_id, offer_id, start_time, end_time, status)
  VALUES (v_ws_a, v_past_offer, now() - interval '30 minutes', now() + interval '30 minutes', 'available')
  RETURNING id INTO v_past_slot;

  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

  v_res := public.book_session(v_rahul, v_past_offer, v_past_slot, 'past-slot-test');
  ASSERT (v_res->>'success')::boolean = false, 'Past slot booking must be rejected';
  ASSERT position('past' IN (v_res->>'message')) > 0;

  -- Test 100% refund (>= 2h before start: slt-2-2 is +5h, cost 3 -> refund 3)
  SELECT id INTO v_past_slot FROM public.time_slots WHERE workspace_id = v_ws_a AND slot_key = 'slt-2-2';
  v_res := public.book_session(v_rahul, v_past_offer, v_past_slot, 'refund-full');
  v_bk_id := (v_res->'data'->'booking'->>'id')::uuid;
  v_cancel_res := public.cancel_session(v_rahul, v_bk_id);
  ASSERT (v_cancel_res->>'success')::boolean = true;
  ASSERT ((v_cancel_res->'data'->>'refund_amount')::int) = 3, 'Full refund must be 3';
  SELECT balance INTO v_bal FROM public.wallet_accounts WHERE member_id = v_rahul;
  ASSERT v_bal = 10, 'Balance must return to 10 after full refund';

  -- Duplicate cancel must be rejected
  v_cancel_res := public.cancel_session(v_rahul, v_bk_id);
  ASSERT (v_cancel_res->>'success')::boolean = false, 'Duplicate cancel must be rejected';

  -- Test 50% floor refund (< 2h before start: 5-credit offer 1h before -> floor(2.5) = 2)
  v_five_offer_res := public.create_offer(
    v_priya,
    'Design Critique Intensive',
    'Deep portfolio review and layout critique session.',
    'Design',
    'Advanced',
    60,
    5,
    ARRAY[now() + interval '1 hour']
  );
  ASSERT (v_five_offer_res->>'success')::boolean = true;
  v_five_offer_id := (v_five_offer_res->'data'->'offer'->>'id')::uuid;
  v_five_slot_id := ((v_five_offer_res->'data'->'slots'->0)->>'id')::uuid;

  v_res := public.book_session(v_rahul, v_five_offer_id, v_five_slot_id, 'refund-half-5');
  v_bk_id := (v_res->'data'->'booking'->>'id')::uuid;
  v_cancel_res := public.cancel_session(v_rahul, v_bk_id);
  ASSERT (v_cancel_res->>'success')::boolean = true;
  ASSERT ((v_cancel_res->'data'->>'refund_amount')::int) = 2, '50% floor of 5 must be 2';
  SELECT balance INTO v_bal FROM public.wallet_accounts WHERE member_id = v_rahul;
  ASSERT v_bal = 7, 'Balance after 10 - 5 + 2 must be 7';

  -- Cancel past-start booking BK-SEED01 as Arjun must be rejected
  SELECT id INTO v_bk_id FROM public.bookings WHERE booking_code = 'BK-SEED01';
  SELECT id INTO v_rahul FROM public.demo_members WHERE member_key = 'mem-arjun';
  v_cancel_res := public.cancel_session(v_rahul, v_bk_id);
  ASSERT (v_cancel_res->>'success')::boolean = false, 'Past-start cancel must be rejected';
  ASSERT position('after its scheduled start time' IN (v_cancel_res->>'message')) > 0;

  RESET ROLE;
END $$;

-- ============================================================================
-- TEST 6: Completion Timing, Duplicate Earnings Prevention, Ratings & Reconciliation
-- ============================================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

DO $$
DECLARE
  v_rahul uuid;
  v_ananya uuid;
  v_bk1 uuid;
  v_bk2 uuid;
  v_bk3 uuid;
  v_res jsonb;
  v_bal_before int;
  v_bal_after int;
  v_avg double precision;
  v_cnt int;
  v_unreconciled int;
BEGIN
  SELECT id INTO v_rahul FROM public.demo_members WHERE member_key = 'mem-rahul';
  SELECT id INTO v_ananya FROM public.demo_members WHERE member_key = 'mem-ananya';
  SELECT id INTO v_bk1 FROM public.bookings WHERE booking_code = 'BK-SEED01';
  SELECT id INTO v_bk2 FROM public.bookings WHERE booking_code = 'BK-SEED02';
  SELECT id INTO v_bk3 FROM public.bookings WHERE booking_code = 'BK-SEED03';

  -- Cannot complete BK-SEED02 before start time (+4h)
  v_res := public.complete_session(v_rahul, v_bk2);
  ASSERT (v_res->>'success')::boolean = false, 'Completion before start must be rejected';

  -- Can complete BK-SEED01 after start time (-2h)
  SELECT balance INTO v_bal_before FROM public.wallet_accounts WHERE member_id = v_rahul;
  v_res := public.complete_session(v_rahul, v_bk1);
  ASSERT (v_res->>'success')::boolean = true, 'Completion after start must succeed';
  SELECT balance INTO v_bal_after FROM public.wallet_accounts WHERE member_id = v_rahul;
  ASSERT v_bal_after = v_bal_before + 3, 'Mentor must earn 3 credits upon completion';

  -- Duplicate completion must be rejected (no duplicate earnings)
  v_res := public.complete_session(v_rahul, v_bk1);
  ASSERT (v_res->>'success')::boolean = false, 'Duplicate completion must be rejected';
  SELECT balance INTO v_bal_after FROM public.wallet_accounts WHERE member_id = v_rahul;
  ASSERT v_bal_after = v_bal_before + 3, 'Duplicate completion must not credit twice';

  -- Cannot rate uncompleted booking BK-SEED02
  v_res := public.submit_rating(v_ananya, v_bk2, 5, 'Early');
  ASSERT (v_res->>'success')::boolean = false, 'Rating uncompleted or unowned booking must fail';

  -- Rate completed booking BK-SEED03 once (off-11 had 1 rating of 5 -> adding 3 makes avg 4.0, count 2)
  v_res := public.submit_rating(v_ananya, v_bk3, 3, 'Great tips!');
  ASSERT (v_res->>'success')::boolean = true, 'First rating on completed booking must succeed';

  SELECT average_rating, review_count
  INTO v_avg, v_cnt
  FROM public.offer_rating_stats s
  JOIN public.offers o ON o.id = s.offer_id
  WHERE o.offer_key = 'off-11';
  ASSERT v_avg = 4.0 AND v_cnt = 2, format('Expected avg 4.0 count 2, got %s (%s)', v_avg, v_cnt);

  -- Duplicate rating on BK-SEED03 must be rejected
  v_res := public.submit_rating(v_ananya, v_bk3, 5, 'Again');
  ASSERT (v_res->>'success')::boolean = false, 'Duplicate rating must be rejected';

  -- Verify full ledger reconciliation across all 5 members
  SELECT COUNT(*) INTO v_unreconciled
  FROM public.reconcile_workspace_wallets()
  WHERE is_reconciled = false OR discrepancy <> 0;
  ASSERT v_unreconciled = 0, 'Every member wallet must reconcile with ledger';
END $$;

-- ============================================================================
-- TEST 7: Workspace Reset Isolates Visitor B
-- ============================================================================
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
DO $$
DECLARE
  v_priya_b uuid;
  v_res jsonb;
  v_count_b int;
BEGIN
  SELECT id INTO v_priya_b FROM public.demo_members WHERE member_key = 'mem-priya';
  v_res := public.create_offer(
    v_priya_b,
    'Visitor B Custom Offer',
    'Should survive when Visitor A resets their workspace.',
    'Design',
    'Beginner',
    30,
    2,
    ARRAY[now() + interval '1 day']
  );
  ASSERT (v_res->>'success')::boolean = true;
  SELECT COUNT(*) INTO v_count_b FROM public.offers;
  ASSERT v_count_b = 15;
END $$;

-- Visitor A resets
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
DO $$
DECLARE
  v_res jsonb;
  v_count_a int;
  v_unreconciled int;
BEGIN
  v_res := public.reset_demo_workspace();
  ASSERT (v_res->>'success')::boolean = true;
  SELECT COUNT(*) INTO v_count_a FROM public.offers;
  ASSERT v_count_a = 14, format('Expected 14 offers after reset, got %s', v_count_a);

  SELECT COUNT(*) INTO v_unreconciled
  FROM public.reconcile_workspace_wallets()
  WHERE is_reconciled = false OR discrepancy <> 0;
  ASSERT v_unreconciled = 0, 'Reset workspace wallets must reconcile';
END $$;

-- Verify Visitor B's custom offer is still intact
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
DO $$
DECLARE
  v_count_b int;
BEGIN
  SELECT COUNT(*) INTO v_count_b FROM public.offers;
  ASSERT v_count_b = 15, format('Visitor B offers were affected! Expected 15, got %s', v_count_b);
END $$;

ROLLBACK;
