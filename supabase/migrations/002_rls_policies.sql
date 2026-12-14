-- 002_rls_policies.sql
-- Enables Row Level Security on every exposed table and locks down direct client mutations.
-- Authenticated anonymous users only have SELECT access to their own workspace rows.
-- All state-changing financial, booking, offer, and rating operations execute via validated RPCs.

ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_seed_ratings ENABLE ROW LEVEL SECURITY;

-- Workspaces: visitor can read only their own workspace
CREATE POLICY workspaces_select_own
  ON public.workspaces
  FOR SELECT
  TO authenticated
  USING (owner_id = (SELECT auth.uid()));

-- Demo members: visitor can read only members in their own workspace
CREATE POLICY demo_members_select_own
  ON public.demo_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces w
      WHERE w.id = demo_members.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- Offers: visitor can read only offers in their own workspace
CREATE POLICY offers_select_own
  ON public.offers
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces w
      WHERE w.id = offers.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- Time slots: visitor can read only slots in their own workspace
CREATE POLICY time_slots_select_own
  ON public.time_slots
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces w
      WHERE w.id = time_slots.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- Bookings: visitor can read only bookings in their own workspace
CREATE POLICY bookings_select_own
  ON public.bookings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces w
      WHERE w.id = bookings.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- Wallet accounts: visitor can read only wallets in their own workspace
CREATE POLICY wallet_accounts_select_own
  ON public.wallet_accounts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces w
      WHERE w.id = wallet_accounts.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- Wallet transactions: visitor can read only ledger entries in their own workspace
CREATE POLICY wallet_transactions_select_own
  ON public.wallet_transactions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces w
      WHERE w.id = wallet_transactions.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- Ratings: visitor can read only ratings in their own workspace
CREATE POLICY ratings_select_own
  ON public.ratings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces w
      WHERE w.id = ratings.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );

-- Offer seed ratings: visitor can read only seed ratings in their own workspace
CREATE POLICY offer_seed_ratings_select_own
  ON public.offer_seed_ratings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces w
      WHERE w.id = offer_seed_ratings.workspace_id
        AND w.owner_id = (SELECT auth.uid())
    )
  );
