-- 004_database_functions.sql
-- Integrity triggers, wallet reconciliation, and validated transactional RPC business logic.

-- ============================================================================
-- TRIGGER HELPERS & FINANCIAL IMMUTABILITY GUARDS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.trg_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_workspaces_updated_at
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_set_updated_at();

CREATE TRIGGER set_offers_updated_at
  BEFORE UPDATE ON public.offers
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_set_updated_at();

-- Prevent mutations or deletions of historical ledger entries outside explicit workspace resets
CREATE OR REPLACE FUNCTION public.trg_prevent_ledger_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF current_setting('app.resetting_workspace', true) = 'on' THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'wallet_transactions is an append-only financial ledger; % is forbidden', TG_OP;
END;
$$;

CREATE TRIGGER prevent_wallet_transactions_mutation
  BEFORE UPDATE OR DELETE ON public.wallet_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_prevent_ledger_mutation();

-- Ensure every rating row references a valid Completed booking with matching participants and offer
CREATE OR REPLACE FUNCTION public.trg_validate_rating_booking()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
BEGIN
  SELECT *
  INTO v_booking
  FROM public.bookings b
  WHERE b.id = NEW.booking_id
    AND b.workspace_id = NEW.workspace_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rating must reference an existing booking in the same workspace';
  END IF;

  IF v_booking.status <> 'Completed' THEN
    RAISE EXCEPTION 'Ratings are only allowed for Completed bookings';
  END IF;

  IF v_booking.learner_id <> NEW.learner_id
     OR v_booking.mentor_id <> NEW.mentor_id
     OR v_booking.offer_id <> NEW.offer_id THEN
    RAISE EXCEPTION 'Rating participants or offer do not match the referenced booking';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_rating_completed_booking
  BEFORE INSERT OR UPDATE ON public.ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_validate_rating_booking();

-- ============================================================================
-- INTERNAL AUTHENTICATION & WORKSPACE RESOLUTION HELPER
-- ============================================================================

CREATE OR REPLACE FUNCTION public._require_owned_workspace_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_uid uuid;
  v_workspace_id uuid;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT w.id
  INTO v_workspace_id
  FROM public.workspaces w
  WHERE w.owner_id = v_uid;

  IF v_workspace_id IS NULL THEN
    RAISE EXCEPTION 'Demo workspace not initialized for current user';
  END IF;

  RETURN v_workspace_id;
END;
$$;

-- ============================================================================
-- RPC: SET ACTIVE DEMO MEMBER (NON-AUTHORITATIVE UI PREFERENCE SYNC)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_active_member(p_member_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
  v_member public.demo_members%ROWTYPE;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  SELECT *
  INTO v_member
  FROM public.demo_members dm
  WHERE dm.id = p_member_id
    AND dm.workspace_id = v_workspace_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Member not found in your workspace.'
    );
  END IF;

  UPDATE public.workspaces
  SET active_member_id = v_member.id,
      updated_at = now()
  WHERE id = v_workspace_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', format('Switched to %s', v_member.name),
    'active_member_id', v_member.id
  );
END;
$$;

-- ============================================================================
-- RPC: CREATE OFFER
-- Validates title, description, category, level, duration, credit cost (1-5),
-- and at least one unique future time slot.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_offer(
  p_mentor_id uuid,
  p_title text,
  p_description text,
  p_category text,
  p_level text,
  p_duration integer,
  p_credit_cost integer,
  p_slot_start_times timestamptz[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
  v_mentor public.demo_members%ROWTYPE;
  v_now timestamptz := now();
  v_title text := btrim(COALESCE(p_title, ''));
  v_description text := btrim(COALESCE(p_description, ''));
  v_offer_id uuid;
  v_offer public.offers%ROWTYPE;
  v_slot_time timestamptz;
  v_seen timestamptz[] := ARRAY[]::timestamptz[];
  v_slot_count integer := 0;
  v_slots_json jsonb := '[]'::jsonb;
  v_slot_row public.time_slots%ROWTYPE;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  SELECT *
  INTO v_mentor
  FROM public.demo_members dm
  WHERE dm.id = p_mentor_id
    AND dm.workspace_id = v_workspace_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Mentor account not found.');
  END IF;

  IF char_length(v_title) < 3 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Skill title must be at least 3 characters long.'
    );
  END IF;

  IF char_length(v_description) < 10 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Description must be at least 10 characters long.'
    );
  END IF;

  IF p_category NOT IN (
    'Programming',
    'Web Development',
    'Design',
    'Mathematics',
    'Languages',
    'Music',
    'Business',
    'Communication',
    'Photography',
    'Data Science'
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Please select a valid skill category.'
    );
  END IF;

  IF p_level NOT IN ('Beginner', 'Intermediate', 'Advanced') THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Please select a valid skill level.'
    );
  END IF;

  IF p_duration NOT IN (30, 60) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Session duration must be either 30 or 60 minutes.'
    );
  END IF;

  IF p_credit_cost IS NULL OR p_credit_cost < 1 OR p_credit_cost > 5 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Credit cost must be a whole number between 1 and 5.'
    );
  END IF;

  IF p_slot_start_times IS NULL OR array_length(p_slot_start_times, 1) IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'At least one valid future time slot is required.'
    );
  END IF;

  FOREACH v_slot_time IN ARRAY p_slot_start_times LOOP
    IF v_slot_time IS NULL OR v_slot_time <= v_now THEN
      RETURN jsonb_build_object(
        'success', false,
        'message', 'All time slots must be scheduled in the future.'
      );
    END IF;
    IF v_slot_time = ANY(v_seen) THEN
      RETURN jsonb_build_object(
        'success', false,
        'message', 'Duplicate time slots are not allowed in the same offer.'
      );
    END IF;
    v_seen := array_append(v_seen, v_slot_time);
  END LOOP;

  INSERT INTO public.offers (
    workspace_id,
    mentor_id,
    title,
    description,
    category,
    level,
    duration,
    credit_cost,
    created_at,
    updated_at
  )
  VALUES (
    v_workspace_id,
    v_mentor.id,
    v_title,
    v_description,
    p_category,
    p_level,
    p_duration,
    p_credit_cost,
    v_now,
    v_now
  )
  RETURNING * INTO v_offer;

  v_offer_id := v_offer.id;

  FOR v_slot_time IN
    SELECT DISTINCT unnest(p_slot_start_times) AS ts
    ORDER BY ts ASC
  LOOP
    INSERT INTO public.time_slots (
      workspace_id,
      offer_id,
      start_time,
      end_time,
      status,
      created_at
    )
    VALUES (
      v_workspace_id,
      v_offer_id,
      v_slot_time,
      v_slot_time + make_interval(mins => p_duration),
      'available',
      v_now
    )
    RETURNING * INTO v_slot_row;

    v_slot_count := v_slot_count + 1;
    v_slots_json := v_slots_json || jsonb_build_array(to_jsonb(v_slot_row));
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'message', format(
      'Offer "%s" published with %s open %s.',
      v_offer.title,
      v_slot_count,
      CASE WHEN v_slot_count = 1 THEN 'slot' ELSE 'slots' END
    ),
    'data', jsonb_build_object(
      'offer', to_jsonb(v_offer),
      'slots', v_slots_json
    )
  );
END;
$$;

-- ============================================================================
-- RPC: ADD OFFER SLOT
-- Adds a validated future slot to an existing offer owned by the mentor.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.add_offer_slot(
  p_mentor_id uuid,
  p_offer_id uuid,
  p_start_time timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
  v_offer public.offers%ROWTYPE;
  v_now timestamptz := now();
  v_slot public.time_slots%ROWTYPE;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  SELECT *
  INTO v_offer
  FROM public.offers o
  WHERE o.id = p_offer_id
    AND o.workspace_id = v_workspace_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Offer not found.');
  END IF;

  IF v_offer.mentor_id <> p_mentor_id THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Only the mentor can add slots to this offer.'
    );
  END IF;

  IF p_start_time IS NULL OR p_start_time <= v_now THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'New time slot must be in the future.'
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.time_slots s
    WHERE s.offer_id = v_offer.id
      AND s.start_time = p_start_time
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'This time slot already exists for this offer.'
    );
  END IF;

  INSERT INTO public.time_slots (
    workspace_id,
    offer_id,
    start_time,
    end_time,
    status,
    created_at
  )
  VALUES (
    v_workspace_id,
    v_offer.id,
    p_start_time,
    p_start_time + make_interval(mins => v_offer.duration),
    'available',
    v_now
  )
  RETURNING * INTO v_slot;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'New time slot added successfully.',
    'data', to_jsonb(v_slot)
  );
END;
$$;

-- ============================================================================
-- RPC: BOOK SESSION
-- Atomically enforces all 6 booking restrictions, reserves the slot,
-- creates the booking, inserts the debit ledger transaction, and updates balance.
-- Supports optional idempotency_key for safe network retries.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.book_session(
  p_learner_id uuid,
  p_offer_id uuid,
  p_slot_id uuid,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
  v_now timestamptz := now();
  v_learner public.demo_members%ROWTYPE;
  v_mentor public.demo_members%ROWTYPE;
  v_offer public.offers%ROWTYPE;
  v_slot public.time_slots%ROWTYPE;
  v_wallet public.wallet_accounts%ROWTYPE;
  v_existing_booking public.bookings%ROWTYPE;
  v_active_count integer;
  v_overlap_exists boolean;
  v_booking_id uuid;
  v_booking_code text;
  v_tx_code text;
  v_booking public.bookings%ROWTYPE;
  v_tx public.wallet_transactions%ROWTYPE;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  -- Idempotent replay check
  IF p_idempotency_key IS NOT NULL AND char_length(btrim(p_idempotency_key)) > 0 THEN
    SELECT *
    INTO v_existing_booking
    FROM public.bookings b
    WHERE b.workspace_id = v_workspace_id
      AND b.idempotency_key = p_idempotency_key;

    IF FOUND THEN
      SELECT wa.balance
      INTO v_wallet.balance
      FROM public.wallet_accounts wa
      WHERE wa.workspace_id = v_workspace_id
        AND wa.member_id = v_existing_booking.learner_id;

      RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', true,
        'message', format('Session booked! Booking ID: %s', v_existing_booking.booking_code),
        'data', jsonb_build_object(
          'booking', to_jsonb(v_existing_booking),
          'new_balance', v_wallet.balance
        )
      );
    END IF;
  END IF;

  -- Deterministic lock order: learner demo_member -> time_slot -> wallet_account
  SELECT *
  INTO v_learner
  FROM public.demo_members dm
  WHERE dm.id = p_learner_id
    AND dm.workspace_id = v_workspace_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Active member account not found.');
  END IF;

  SELECT *
  INTO v_offer
  FROM public.offers o
  WHERE o.id = p_offer_id
    AND o.workspace_id = v_workspace_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Skill offer not found.');
  END IF;

  -- Restriction 6: Self-booking
  IF v_offer.mentor_id = v_learner.id THEN
    RETURN jsonb_build_object('success', false, 'message', 'You cannot book your own skill offer.');
  END IF;

  SELECT *
  INTO v_mentor
  FROM public.demo_members dm
  WHERE dm.id = v_offer.mentor_id
    AND dm.workspace_id = v_workspace_id;

  SELECT *
  INTO v_slot
  FROM public.time_slots s
  WHERE s.id = p_slot_id
    AND s.workspace_id = v_workspace_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Selected time slot was not found.');
  END IF;

  IF v_slot.offer_id <> v_offer.id THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Selected time slot does not belong to this skill offer.'
    );
  END IF;

  -- Restriction 2: Already booked slot
  IF v_slot.status <> 'available' OR EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.slot_id = v_slot.id
      AND b.status IN ('Booked', 'Completed')
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'This time slot is no longer available.');
  END IF;

  -- Restriction 3: Past slot
  IF v_slot.start_time <= v_now THEN
    RETURN jsonb_build_object('success', false, 'message', 'Cannot book a time slot in the past.');
  END IF;

  -- Restriction 4: Maximum 3 active bookings
  SELECT COUNT(*)::integer
  INTO v_active_count
  FROM public.bookings b
  WHERE b.workspace_id = v_workspace_id
    AND b.learner_id = v_learner.id
    AND b.status = 'Booked';

  IF v_active_count >= 3 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'You have already reached the maximum of 3 active bookings.'
    );
  END IF;

  -- Restriction 5: Overlapping active sessions
  SELECT EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.workspace_id = v_workspace_id
      AND b.learner_id = v_learner.id
      AND b.status = 'Booked'
      AND tstzrange(b.start_time, b.end_time, '[)') && tstzrange(v_slot.start_time, v_slot.end_time, '[)')
  ) INTO v_overlap_exists;

  IF v_overlap_exists THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Another session is already scheduled during this time.'
    );
  END IF;

  -- Lock learner wallet account
  SELECT *
  INTO v_wallet
  FROM public.wallet_accounts wa
  WHERE wa.workspace_id = v_workspace_id
    AND wa.member_id = v_learner.id
  FOR UPDATE;

  -- Restriction 1: Insufficient credits
  IF v_wallet.balance < v_offer.credit_cost THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', format(
        'Insufficient credits. You need %s %s but only have %s.',
        v_offer.credit_cost,
        CASE WHEN v_offer.credit_cost = 1 THEN 'credit' ELSE 'credits' END,
        v_wallet.balance
      )
    );
  END IF;

  v_booking_id := gen_random_uuid();
  v_booking_code := 'BK-' || upper(substr(replace(v_booking_id::text, '-', ''), 1, 6));
  v_tx_code := 'TX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  UPDATE public.time_slots
  SET status = 'booked'
  WHERE id = v_slot.id;

  INSERT INTO public.bookings (
    id,
    workspace_id,
    offer_id,
    slot_id,
    learner_id,
    mentor_id,
    booking_code,
    start_time,
    end_time,
    credit_cost,
    status,
    idempotency_key,
    created_at
  )
  VALUES (
    v_booking_id,
    v_workspace_id,
    v_offer.id,
    v_slot.id,
    v_learner.id,
    v_offer.mentor_id,
    v_booking_code,
    v_slot.start_time,
    v_slot.end_time,
    v_offer.credit_cost,
    'Booked',
    COALESCE(NULLIF(btrim(p_idempotency_key), ''), 'book:' || v_booking_id::text),
    v_now
  )
  RETURNING * INTO v_booking;

  INSERT INTO public.wallet_transactions (
    workspace_id,
    member_id,
    booking_id,
    tx_code,
    type,
    amount,
    description,
    idempotency_key,
    created_at
  )
  VALUES (
    v_workspace_id,
    v_learner.id,
    v_booking.id,
    v_tx_code,
    'booking',
    -v_offer.credit_cost,
    format('Booked "%s" with %s', v_offer.title, COALESCE(v_mentor.name, 'Mentor')),
    'booking:' || v_booking.id::text,
    v_now
  )
  RETURNING * INTO v_tx;

  UPDATE public.wallet_accounts
  SET balance = balance - v_offer.credit_cost,
      updated_at = v_now
  WHERE id = v_wallet.id
  RETURNING * INTO v_wallet;

  RETURN jsonb_build_object(
    'success', true,
    'message', format('Session booked! Booking ID: %s', v_booking.booking_code),
    'data', jsonb_build_object(
      'booking', to_jsonb(v_booking),
      'transaction', to_jsonb(v_tx),
      'new_balance', v_wallet.balance
    )
  );

EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'This time slot is no longer available.'
    );
  WHEN exclusion_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Another session is already scheduled during this time.'
    );
  WHEN check_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Insufficient credits for this booking.'
    );
END;
$$;

-- ============================================================================
-- RPC: CANCEL SESSION
-- Enforces learner ownership, status checks, past-start restriction, and
-- exact DB-time 2-hour refund policy (>=2h: 100%, <2h: floor(50%)).
-- Atomically updates booking, releases slot, inserts refund ledger entry, and updates balance.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cancel_session(
  p_learner_id uuid,
  p_booking_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
  v_now timestamptz := now();
  v_booking public.bookings%ROWTYPE;
  v_offer public.offers%ROWTYPE;
  v_wallet public.wallet_accounts%ROWTYPE;
  v_seconds_remaining double precision;
  v_refund integer;
  v_is_full boolean;
  v_tx_code text;
  v_tx public.wallet_transactions%ROWTYPE;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  SELECT *
  INTO v_booking
  FROM public.bookings b
  WHERE b.id = p_booking_id
    AND b.workspace_id = v_workspace_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Booking not found.');
  END IF;

  IF v_booking.learner_id <> p_learner_id THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Only the learner can cancel this booking.'
    );
  END IF;

  IF v_booking.status = 'Completed' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Completed sessions cannot be cancelled.'
    );
  END IF;

  IF v_booking.status = 'Cancelled' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'This session has already been cancelled.'
    );
  END IF;

  -- Preserve original past-start cancellation restriction using database time
  IF v_now >= v_booking.start_time THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Cannot cancel a session after its scheduled start time.'
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.wallet_transactions wt
    WHERE wt.booking_id = v_booking.id
      AND wt.type = 'refund'
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'A refund for this booking has already been processed.'
    );
  END IF;

  SELECT *
  INTO v_offer
  FROM public.offers o
  WHERE o.id = v_booking.offer_id
    AND o.workspace_id = v_workspace_id;

  v_seconds_remaining := EXTRACT(EPOCH FROM (v_booking.start_time - v_now));
  IF v_seconds_remaining >= 7200 THEN
    v_refund := v_booking.credit_cost;
    v_is_full := true;
  ELSE
    v_refund := floor(v_booking.credit_cost * 0.5)::integer;
    v_is_full := false;
  END IF;

  -- Lock slot then wallet in consistent order
  PERFORM 1
  FROM public.time_slots s
  WHERE s.id = v_booking.slot_id
    AND s.workspace_id = v_workspace_id
  FOR UPDATE;

  SELECT *
  INTO v_wallet
  FROM public.wallet_accounts wa
  WHERE wa.workspace_id = v_workspace_id
    AND wa.member_id = v_booking.learner_id
  FOR UPDATE;

  UPDATE public.bookings
  SET status = 'Cancelled',
      refund_amount = v_refund,
      cancelled_at = v_now
  WHERE id = v_booking.id
  RETURNING * INTO v_booking;

  UPDATE public.time_slots
  SET status = 'available'
  WHERE id = v_booking.slot_id;

  v_tx_code := 'TX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.wallet_transactions (
    workspace_id,
    member_id,
    booking_id,
    tx_code,
    type,
    amount,
    description,
    idempotency_key,
    created_at
  )
  VALUES (
    v_workspace_id,
    v_booking.learner_id,
    v_booking.id,
    v_tx_code,
    'refund',
    v_refund,
    format(
      '%s cancellation refund for "%s"',
      CASE WHEN v_is_full THEN 'Full (100%)' ELSE 'Late (<2h, 50%)' END,
      COALESCE(v_offer.title, 'Session')
    ),
    'refund:' || v_booking.id::text,
    v_now
  )
  RETURNING * INTO v_tx;

  UPDATE public.wallet_accounts
  SET balance = balance + v_refund,
      updated_at = v_now
  WHERE id = v_wallet.id
  RETURNING * INTO v_wallet;

  RETURN jsonb_build_object(
    'success', true,
    'message', format(
      'Session cancelled. %s %s refunded (%s).',
      v_refund,
      CASE WHEN v_refund = 1 THEN 'credit' ELSE 'credits' END,
      CASE WHEN v_is_full THEN '100% policy' ELSE '<2h 50% policy' END
    ),
    'data', jsonb_build_object(
      'booking', to_jsonb(v_booking),
      'refund_amount', v_refund,
      'transaction', to_jsonb(v_tx),
      'new_balance', v_wallet.balance
    )
  );
END;
$$;

-- ============================================================================
-- RPC: COMPLETE SESSION
-- Enforces mentor ownership, Booked status, and start_time <= now().
-- Atomically marks booking Completed, records earning transaction, and credits mentor.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.complete_session(
  p_mentor_id uuid,
  p_booking_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
  v_now timestamptz := now();
  v_booking public.bookings%ROWTYPE;
  v_offer public.offers%ROWTYPE;
  v_wallet public.wallet_accounts%ROWTYPE;
  v_tx_code text;
  v_tx public.wallet_transactions%ROWTYPE;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  SELECT *
  INTO v_booking
  FROM public.bookings b
  WHERE b.id = p_booking_id
    AND b.workspace_id = v_workspace_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Booking not found.');
  END IF;

  SELECT *
  INTO v_offer
  FROM public.offers o
  WHERE o.id = v_booking.offer_id
    AND o.workspace_id = v_workspace_id;

  IF v_booking.mentor_id <> p_mentor_id OR NOT FOUND OR v_offer.mentor_id <> p_mentor_id THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Only the assigned mentor can complete this session.'
    );
  END IF;

  IF v_booking.status = 'Cancelled' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Cancelled sessions cannot be marked as completed.'
    );
  END IF;

  IF v_booking.status = 'Completed' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'This session has already been marked as completed.'
    );
  END IF;

  IF v_now < v_booking.start_time THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Cannot complete a session before its scheduled start time.'
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.wallet_transactions wt
    WHERE wt.booking_id = v_booking.id
      AND wt.type = 'earning'
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Credits for this session have already been awarded.'
    );
  END IF;

  SELECT *
  INTO v_wallet
  FROM public.wallet_accounts wa
  WHERE wa.workspace_id = v_workspace_id
    AND wa.member_id = p_mentor_id
  FOR UPDATE;

  UPDATE public.bookings
  SET status = 'Completed',
      completed_at = v_now
  WHERE id = v_booking.id
  RETURNING * INTO v_booking;

  v_tx_code := 'TX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.wallet_transactions (
    workspace_id,
    member_id,
    booking_id,
    tx_code,
    type,
    amount,
    description,
    idempotency_key,
    created_at
  )
  VALUES (
    v_workspace_id,
    p_mentor_id,
    v_booking.id,
    v_tx_code,
    'earning',
    v_booking.credit_cost,
    format('Earned credits for teaching "%s"', COALESCE(v_offer.title, 'Session')),
    'earning:' || v_booking.id::text,
    v_now
  )
  RETURNING * INTO v_tx;

  UPDATE public.wallet_accounts
  SET balance = balance + v_booking.credit_cost,
      updated_at = v_now
  WHERE id = v_wallet.id
  RETURNING * INTO v_wallet;

  RETURN jsonb_build_object(
    'success', true,
    'message', format(
      'Session completed! You earned %s %s.',
      v_booking.credit_cost,
      CASE WHEN v_booking.credit_cost = 1 THEN 'credit' ELSE 'credits' END
    ),
    'data', jsonb_build_object(
      'booking', to_jsonb(v_booking),
      'transaction', to_jsonb(v_tx),
      'new_balance', v_wallet.balance
    )
  );
END;
$$;

-- ============================================================================
-- RPC: SUBMIT RATING
-- Validates score (1..5), learner ownership, Completed booking status,
-- and prevents duplicate ratings per booking.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.submit_rating(
  p_learner_id uuid,
  p_booking_id uuid,
  p_score integer,
  p_comment text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
  v_booking public.bookings%ROWTYPE;
  v_trimmed_comment text;
  v_rating public.ratings%ROWTYPE;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  IF p_score IS NULL OR p_score < 1 OR p_score > 5 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Rating must be a whole number between 1 and 5.'
    );
  END IF;

  SELECT *
  INTO v_booking
  FROM public.bookings b
  WHERE b.id = p_booking_id
    AND b.workspace_id = v_workspace_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Booking not found.');
  END IF;

  IF v_booking.learner_id <> p_learner_id THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Only the learner can rate this session.'
    );
  END IF;

  IF v_booking.status <> 'Completed' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'You can only rate a session after it has been marked Completed.'
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.ratings r
    WHERE r.booking_id = v_booking.id
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'You have already submitted a rating for this completed session.'
    );
  END IF;

  v_trimmed_comment := NULLIF(btrim(COALESCE(p_comment, '')), '');

  INSERT INTO public.ratings (
    workspace_id,
    offer_id,
    booking_id,
    learner_id,
    mentor_id,
    score,
    comment,
    created_at
  )
  VALUES (
    v_workspace_id,
    v_booking.offer_id,
    v_booking.id,
    v_booking.learner_id,
    v_booking.mentor_id,
    p_score,
    v_trimmed_comment,
    now()
  )
  RETURNING * INTO v_rating;

  RETURN jsonb_build_object(
    'success', true,
    'message', format('Thank you! Your %s-star review has been saved.', p_score),
    'data', to_jsonb(v_rating)
  );

EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'You have already submitted a rating for this completed session.'
    );
END;
$$;

-- ============================================================================
-- RPC: RECONCILE WORKSPACE WALLETS
-- Compares each member's cached wallet_accounts.balance against SUM(wallet_transactions.amount).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.reconcile_workspace_wallets()
RETURNS TABLE (
  member_id uuid,
  member_key text,
  member_name text,
  cached_balance integer,
  ledger_sum integer,
  discrepancy integer,
  is_reconciled boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  RETURN QUERY
  SELECT
    dm.id AS member_id,
    dm.member_key,
    dm.name AS member_name,
    wa.balance AS cached_balance,
    COALESCE(SUM(wt.amount), 0)::integer AS ledger_sum,
    (wa.balance - COALESCE(SUM(wt.amount), 0))::integer AS discrepancy,
    (wa.balance = COALESCE(SUM(wt.amount), 0)) AS is_reconciled
  FROM public.demo_members dm
  JOIN public.wallet_accounts wa
    ON wa.workspace_id = dm.workspace_id
   AND wa.member_id = dm.id
  LEFT JOIN public.wallet_transactions wt
    ON wt.workspace_id = dm.workspace_id
   AND wt.member_id = dm.id
  WHERE dm.workspace_id = v_workspace_id
  GROUP BY dm.id, dm.member_key, dm.name, wa.balance
  ORDER BY dm.created_at ASC, dm.name ASC;
END;
$$;
