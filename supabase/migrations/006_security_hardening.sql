-- 006_security_hardening.sql
-- Least-privilege permissions, internal helper lockdown, and view security guarantees.

-- Revoke all default public/anon access on tables and views
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Grant read-only SELECT access to authenticated users (subject to RLS policies)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON
  public.workspaces,
  public.demo_members,
  public.offers,
  public.time_slots,
  public.bookings,
  public.wallet_accounts,
  public.wallet_transactions,
  public.ratings,
  public.offer_seed_ratings,
  public.offer_rating_stats,
  public.wallet_reconciliation
TO authenticated;

-- Explicitly ensure no direct INSERT/UPDATE/DELETE privileges exist for authenticated or anon
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON
  public.workspaces,
  public.demo_members,
  public.offers,
  public.time_slots,
  public.bookings,
  public.wallet_accounts,
  public.wallet_transactions,
  public.ratings,
  public.offer_seed_ratings
FROM PUBLIC, anon, authenticated;

-- Revoke execute on all functions from PUBLIC and anon first
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM authenticated;

-- Lock down internal helper functions so clients cannot invoke them directly
REVOKE ALL ON FUNCTION public._require_owned_workspace_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._seed_workspace_data(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_prevent_ledger_mutation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_validate_rating_booking() FROM PUBLIC, anon, authenticated;

-- Grant EXECUTE on validated public RPC endpoints ONLY to authenticated users
GRANT EXECUTE ON FUNCTION public.bootstrap_demo_workspace() TO authenticated;
GRANT EXECUTE ON FUNCTION public.reset_demo_workspace() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_active_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_offer(uuid, text, text, text, text, integer, integer, timestamptz[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_offer_slot(uuid, uuid, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.book_session(uuid, uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_session(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_session(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_rating(uuid, uuid, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_workspace_wallets() TO authenticated;
