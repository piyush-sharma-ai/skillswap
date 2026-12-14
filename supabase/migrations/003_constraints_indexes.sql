-- 003_constraints_indexes.sql
-- Referential integrity, domain checks, financial & booking invariants, indexes, and views.

-- ============================================================================
-- WORKSPACES CONSTRAINTS
-- ============================================================================
ALTER TABLE public.workspaces
  ADD CONSTRAINT fk_workspaces_active_member
  FOREIGN KEY (active_member_id)
  REFERENCES public.demo_members(id)
  ON DELETE SET NULL;

CREATE INDEX idx_workspaces_owner_id ON public.workspaces (owner_id);

-- ============================================================================
-- DEMO MEMBERS CONSTRAINTS & INDEXES
-- ============================================================================
ALTER TABLE public.demo_members
  ADD CONSTRAINT chk_demo_members_starting_credits CHECK (starting_credits = 10),
  ADD CONSTRAINT chk_demo_members_name_nonempty CHECK (char_length(btrim(name)) > 0),
  ADD CONSTRAINT chk_demo_members_avatar_nonempty CHECK (char_length(btrim(avatar)) > 0);

CREATE INDEX idx_demo_members_workspace_id ON public.demo_members (workspace_id);

-- ============================================================================
-- OFFERS CONSTRAINTS & INDEXES
-- ============================================================================
ALTER TABLE public.offers
  ADD CONSTRAINT fk_offers_mentor_same_workspace
    FOREIGN KEY (workspace_id, mentor_id)
    REFERENCES public.demo_members(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT chk_offers_title_len CHECK (char_length(btrim(title)) >= 3),
  ADD CONSTRAINT chk_offers_description_len CHECK (char_length(btrim(description)) >= 10),
  ADD CONSTRAINT chk_offers_category CHECK (
    category IN (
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
    )
  ),
  ADD CONSTRAINT chk_offers_level CHECK (level IN ('Beginner', 'Intermediate', 'Advanced')),
  ADD CONSTRAINT chk_offers_duration CHECK (duration IN (30, 60)),
  ADD CONSTRAINT chk_offers_credit_cost CHECK (credit_cost BETWEEN 1 AND 5);

CREATE INDEX idx_offers_workspace_mentor ON public.offers (workspace_id, mentor_id);
CREATE INDEX idx_offers_workspace_category ON public.offers (workspace_id, category);

-- ============================================================================
-- TIME SLOTS CONSTRAINTS & INDEXES
-- ============================================================================
ALTER TABLE public.time_slots
  ADD CONSTRAINT fk_time_slots_offer_same_workspace
    FOREIGN KEY (workspace_id, offer_id)
    REFERENCES public.offers(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT chk_time_slots_range CHECK (end_time > start_time),
  ADD CONSTRAINT chk_time_slots_status CHECK (status IN ('available', 'booked')),
  ADD CONSTRAINT uq_time_slots_offer_start UNIQUE (offer_id, start_time);

CREATE INDEX idx_time_slots_workspace_offer ON public.time_slots (workspace_id, offer_id);
CREATE INDEX idx_time_slots_offer_status_start ON public.time_slots (offer_id, status, start_time);

-- ============================================================================
-- BOOKINGS CONSTRAINTS & INDEXES
-- ============================================================================
ALTER TABLE public.bookings
  ADD CONSTRAINT fk_bookings_offer_same_workspace
    FOREIGN KEY (workspace_id, offer_id)
    REFERENCES public.offers(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_bookings_slot_same_workspace
    FOREIGN KEY (workspace_id, slot_id)
    REFERENCES public.time_slots(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_bookings_learner_same_workspace
    FOREIGN KEY (workspace_id, learner_id)
    REFERENCES public.demo_members(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_bookings_mentor_same_workspace
    FOREIGN KEY (workspace_id, mentor_id)
    REFERENCES public.demo_members(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT chk_bookings_no_self_booking CHECK (learner_id <> mentor_id),
  ADD CONSTRAINT chk_bookings_time_range CHECK (end_time > start_time),
  ADD CONSTRAINT chk_bookings_credit_cost CHECK (credit_cost BETWEEN 1 AND 5),
  ADD CONSTRAINT chk_bookings_status CHECK (status IN ('Booked', 'Completed', 'Cancelled')),
  ADD CONSTRAINT chk_bookings_refund_amount CHECK (
    refund_amount IS NULL OR (refund_amount >= 0 AND refund_amount <= credit_cost)
  );

-- Prevent duplicate active or completed bookings for the same time slot
CREATE UNIQUE INDEX idx_bookings_one_active_slot
  ON public.bookings (slot_id)
  WHERE status IN ('Booked', 'Completed');

-- Idempotent booking creation protection per workspace
CREATE UNIQUE INDEX idx_bookings_idempotency
  ON public.bookings (workspace_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- Database-level protection against overlapping active learner sessions
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_no_learner_overlap
  EXCLUDE USING gist (
    workspace_id WITH =,
    learner_id WITH =,
    tstzrange(start_time, end_time, '[)') WITH &&
  )
  WHERE (status = 'Booked');

CREATE INDEX idx_bookings_workspace_learner_status
  ON public.bookings (workspace_id, learner_id, status);
CREATE INDEX idx_bookings_workspace_mentor_start
  ON public.bookings (workspace_id, mentor_id, start_time);

-- ============================================================================
-- WALLET ACCOUNTS CONSTRAINTS & INDEXES
-- ============================================================================
ALTER TABLE public.wallet_accounts
  ADD CONSTRAINT fk_wallet_accounts_member_same_workspace
    FOREIGN KEY (workspace_id, member_id)
    REFERENCES public.demo_members(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT chk_wallet_accounts_non_negative CHECK (balance >= 0);

CREATE INDEX idx_wallet_accounts_workspace_member
  ON public.wallet_accounts (workspace_id, member_id);

-- ============================================================================
-- WALLET TRANSACTIONS CONSTRAINTS & INDEXES
-- ============================================================================
ALTER TABLE public.wallet_transactions
  ADD CONSTRAINT fk_wallet_tx_member_same_workspace
    FOREIGN KEY (workspace_id, member_id)
    REFERENCES public.demo_members(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_wallet_tx_booking_same_workspace
    FOREIGN KEY (workspace_id, booking_id)
    REFERENCES public.bookings(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT chk_wallet_tx_type CHECK (
    type IN ('initial_grant', 'booking', 'refund', 'earning')
  ),
  ADD CONSTRAINT chk_wallet_tx_amount_sign CHECK (
    (type = 'initial_grant' AND booking_id IS NULL AND amount = 10)
    OR (type = 'booking' AND booking_id IS NOT NULL AND amount < 0)
    OR (type = 'refund' AND booking_id IS NOT NULL AND amount >= 0)
    OR (type = 'earning' AND booking_id IS NOT NULL AND amount > 0)
  );

-- Financial uniqueness invariants enforced by the database engine
CREATE UNIQUE INDEX idx_tx_one_initial_grant
  ON public.wallet_transactions (member_id)
  WHERE type = 'initial_grant';

CREATE UNIQUE INDEX idx_tx_one_booking_debit
  ON public.wallet_transactions (booking_id)
  WHERE type = 'booking';

CREATE UNIQUE INDEX idx_tx_one_refund
  ON public.wallet_transactions (booking_id)
  WHERE type = 'refund';

CREATE UNIQUE INDEX idx_tx_one_earning
  ON public.wallet_transactions (booking_id)
  WHERE type = 'earning';

CREATE INDEX idx_wallet_tx_workspace_member_created
  ON public.wallet_transactions (workspace_id, member_id, created_at DESC);

-- ============================================================================
-- RATINGS CONSTRAINTS & INDEXES
-- ============================================================================
ALTER TABLE public.ratings
  ADD CONSTRAINT fk_ratings_offer_same_workspace
    FOREIGN KEY (workspace_id, offer_id)
    REFERENCES public.offers(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_ratings_booking_same_workspace
    FOREIGN KEY (workspace_id, booking_id)
    REFERENCES public.bookings(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_ratings_learner_same_workspace
    FOREIGN KEY (workspace_id, learner_id)
    REFERENCES public.demo_members(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_ratings_mentor_same_workspace
    FOREIGN KEY (workspace_id, mentor_id)
    REFERENCES public.demo_members(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT chk_ratings_score CHECK (score BETWEEN 1 AND 5),
  ADD CONSTRAINT chk_ratings_no_self_rating CHECK (learner_id <> mentor_id);

CREATE INDEX idx_ratings_workspace_offer ON public.ratings (workspace_id, offer_id);

-- ============================================================================
-- OFFER SEED RATINGS CONSTRAINTS & INDEXES
-- ============================================================================
ALTER TABLE public.offer_seed_ratings
  ADD CONSTRAINT fk_seed_ratings_offer_same_workspace
    FOREIGN KEY (workspace_id, offer_id)
    REFERENCES public.offers(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_seed_ratings_learner_same_workspace
    FOREIGN KEY (workspace_id, learner_id)
    REFERENCES public.demo_members(workspace_id, id)
    ON DELETE CASCADE,
  ADD CONSTRAINT chk_seed_ratings_score CHECK (score BETWEEN 1 AND 5);

CREATE INDEX idx_seed_ratings_workspace_offer
  ON public.offer_seed_ratings (workspace_id, offer_id);

-- ============================================================================
-- VIEWS (WITH security_invoker = true SO RLS APPLIES)
-- ============================================================================
CREATE VIEW public.offer_rating_stats
WITH (security_invoker = true) AS
SELECT
  o.id AS offer_id,
  o.workspace_id,
  COALESCE(ROUND(AVG(combined.score)::numeric, 1), 0)::double precision AS average_rating,
  COUNT(combined.score)::integer AS review_count
FROM public.offers o
LEFT JOIN (
  SELECT offer_id, score FROM public.offer_seed_ratings
  UNION ALL
  SELECT offer_id, score FROM public.ratings
) combined ON combined.offer_id = o.id
GROUP BY o.id, o.workspace_id;

CREATE VIEW public.wallet_reconciliation
WITH (security_invoker = true) AS
SELECT
  wa.workspace_id,
  wa.member_id,
  dm.name AS member_name,
  wa.balance AS cached_balance,
  COALESCE(SUM(wt.amount), 0)::integer AS ledger_sum,
  (wa.balance - COALESCE(SUM(wt.amount), 0))::integer AS discrepancy,
  (wa.balance = COALESCE(SUM(wt.amount), 0)) AS is_reconciled
FROM public.wallet_accounts wa
JOIN public.demo_members dm
  ON dm.workspace_id = wa.workspace_id
 AND dm.id = wa.member_id
LEFT JOIN public.wallet_transactions wt
  ON wt.workspace_id = wa.workspace_id
 AND wt.member_id = wa.member_id
GROUP BY wa.workspace_id, wa.member_id, dm.name, wa.balance;
