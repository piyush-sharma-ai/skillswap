-- 001_initial_schema.sql
-- Core normalized PostgreSQL schema for SkillSwap.
-- Supports multi-tenant isolated workspaces owned by Supabase Anonymous Auth users.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============================================================================
-- 1. WORKSPACES
-- Each anonymous authenticated visitor owns one isolated workspace.
-- ============================================================================
CREATE TABLE public.workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  active_member_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. DEMO MEMBERS
-- Five fictional campus members per workspace, each starting with 10 credits.
-- ============================================================================
CREATE TABLE public.demo_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  member_key text NOT NULL,
  name text NOT NULL,
  role text NOT NULL DEFAULT '',
  bio text NOT NULL,
  avatar text NOT NULL,
  starting_credits integer NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, member_key)
);

-- ============================================================================
-- 3. OFFERS
-- Skill offerings published by mentors within a workspace.
-- ============================================================================
CREATE TABLE public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  mentor_id uuid NOT NULL,
  offer_key text,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  level text NOT NULL,
  duration integer NOT NULL,
  credit_cost integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, offer_key)
);

-- ============================================================================
-- 4. TIME SLOTS
-- Bookable future or historical session windows belonging to an offer.
-- ============================================================================
CREATE TABLE public.time_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL,
  slot_key text,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'available',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, slot_key)
);

-- ============================================================================
-- 5. BOOKINGS
-- Learning session reservations linking learner, mentor, offer, and slot.
-- ============================================================================
CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL,
  slot_id uuid NOT NULL,
  learner_id uuid NOT NULL,
  mentor_id uuid NOT NULL,
  booking_code text NOT NULL,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  credit_cost integer NOT NULL,
  status text NOT NULL DEFAULT 'Booked',
  refund_amount integer,
  idempotency_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  completed_at timestamptz,
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, booking_code)
);

-- ============================================================================
-- 6. WALLET ACCOUNTS
-- Cached current credit balance per member (always reconciled with ledger).
-- ============================================================================
CREATE TABLE public.wallet_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  member_id uuid NOT NULL,
  balance integer NOT NULL DEFAULT 10,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, member_id)
);

-- ============================================================================
-- 7. WALLET TRANSACTIONS (APPEND-ONLY SOURCE OF TRUTH LEDGER)
-- Transaction types: initial_grant, booking, refund, earning.
-- ============================================================================
CREATE TABLE public.wallet_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  member_id uuid NOT NULL,
  booking_id uuid,
  tx_code text NOT NULL,
  type text NOT NULL,
  amount integer NOT NULL,
  description text NOT NULL,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, tx_code),
  UNIQUE (workspace_id, idempotency_key)
);

-- ============================================================================
-- 8. RATINGS
-- One rating per completed booking, submitted by the learner.
-- ============================================================================
CREATE TABLE public.ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL,
  booking_id uuid NOT NULL UNIQUE,
  learner_id uuid NOT NULL,
  mentor_id uuid NOT NULL,
  score integer NOT NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 9. OFFER SEED RATINGS (SUPPORTING TABLE)
-- Read-only pre-seeded showcase peer ratings for initial demo offers.
-- User-submitted ratings always go into public.ratings linked to completed bookings.
-- ============================================================================
CREATE TABLE public.offer_seed_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL,
  learner_id uuid NOT NULL,
  score integer NOT NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);
