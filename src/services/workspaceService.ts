import { STATE_VERSION, STARTING_CREDITS } from '../config/appConfig';
import { getSupabaseClient } from '../lib/supabase';
import type {
  ActionResult,
  AppState,
  Booking,
  Member,
  Offer,
  OfferRating,
  SkillCategory,
  SkillLevel,
  SessionDuration,
  TimeSlot,
  Transaction,
  TransactionType,
} from '../types';

const UI_PREFS_KEY = 'skillswap_ui_prefs_v1';

export function loadDarkModePref(): boolean {
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { darkMode?: boolean };
    return Boolean(parsed.darkMode);
  } catch {
    return false;
  }
}

export function saveDarkModePref(darkMode: boolean): void {
  try {
    window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify({ darkMode }));
  } catch {
    // Ignore storage quota errors for non-authoritative UI preference
  }
}

function mapTxType(dbType: 'initial_grant' | 'booking' | 'refund' | 'earning'): TransactionType | null {
  switch (dbType) {
    case 'booking':
      return 'Booking';
    case 'refund':
      return 'Refund';
    case 'earning':
      return 'Earning';
    case 'initial_grant':
      return null;
  }
}

export interface RpcEnvelope<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export function parseRpcResponse<T = unknown>(payload: unknown, fallbackError: string): RpcEnvelope<T> {
  if (!payload || typeof payload !== 'object') {
    return { success: false, message: fallbackError };
  }
  const obj = payload as Record<string, unknown>;
  return {
    success: Boolean(obj.success),
    message: typeof obj.message === 'string' ? obj.message : fallbackError,
    data: obj.data as T | undefined,
  };
}

export async function bootstrapAndLoadWorkspace(): Promise<AppState> {
  const supabase = getSupabaseClient();

  const { data: bootstrapPayload, error: bootstrapError } = await supabase.rpc(
    'bootstrap_demo_workspace'
  );
  if (bootstrapError) {
    throw new Error(bootstrapError.message);
  }

  const bootstrapObj = bootstrapPayload as { success?: boolean; workspace_id?: string } | null;
  if (!bootstrapObj?.success || !bootstrapObj.workspace_id) {
    throw new Error('Failed to initialize workspace.');
  }

  return fetchWorkspaceState();
}

export async function fetchWorkspaceState(): Promise<AppState> {
  const supabase = getSupabaseClient();

  const [
    workspacesRes,
    membersRes,
    offersRes,
    slotsRes,
    bookingsRes,
    walletsRes,
    txsRes,
    ratingsRes,
    seedRatingsRes,
    reconciliationRes,
  ] = await Promise.all([
    supabase.from('workspaces').select('*').limit(1).single(),
    supabase.from('demo_members').select('*').order('created_at', { ascending: true }),
    supabase.from('offers').select('*').order('created_at', { ascending: false }),
    supabase.from('time_slots').select('*').order('start_time', { ascending: true }),
    supabase.from('bookings').select('*').order('created_at', { ascending: false }),
    supabase.from('wallet_accounts').select('*'),
    supabase.from('wallet_transactions').select('*').order('created_at', { ascending: false }),
    supabase.from('ratings').select('*').order('created_at', { ascending: true }),
    supabase.from('offer_seed_ratings').select('*').order('created_at', { ascending: true }),
    supabase.rpc('reconcile_workspace_wallets'),
  ]);

  if (workspacesRes.error) throw new Error(workspacesRes.error.message);
  if (membersRes.error) throw new Error(membersRes.error.message);
  if (offersRes.error) throw new Error(offersRes.error.message);
  if (slotsRes.error) throw new Error(slotsRes.error.message);
  if (bookingsRes.error) throw new Error(bookingsRes.error.message);
  if (walletsRes.error) throw new Error(walletsRes.error.message);
  if (txsRes.error) throw new Error(txsRes.error.message);
  if (ratingsRes.error) throw new Error(ratingsRes.error.message);
  if (seedRatingsRes.error) throw new Error(seedRatingsRes.error.message);
  if (reconciliationRes.error) throw new Error(reconciliationRes.error.message);

  const workspace = workspacesRes.data;

  const members: Member[] = membersRes.data.map((m) => ({
    id: m.id,
    memberKey: m.member_key,
    name: m.name,
    avatar: m.avatar,
    role: m.role,
    bio: m.bio,
    startingCredits: m.starting_credits ?? STARTING_CREDITS,
  }));

  const slots: TimeSlot[] = slotsRes.data.map((s) => ({
    id: s.id,
    offerId: s.offer_id,
    startTime: s.start_time,
    endTime: s.end_time,
    status: s.status,
  }));

  const slotIdsByOffer = new Map<string, string[]>();
  for (const s of slots) {
    const existing = slotIdsByOffer.get(s.offerId) ?? [];
    existing.push(s.id);
    slotIdsByOffer.set(s.offerId, existing);
  }

  const ratingsByBooking = new Map<string, { score: number; comment?: string }>();
  const ratingsByOffer = new Map<string, OfferRating[]>();

  for (const sr of seedRatingsRes.data) {
    const list = ratingsByOffer.get(sr.offer_id) ?? [];
    list.push({
      id: sr.id,
      learnerId: sr.learner_id,
      score: sr.score,
      comment: sr.comment ?? undefined,
      createdAt: sr.created_at,
    });
    ratingsByOffer.set(sr.offer_id, list);
  }

  for (const r of ratingsRes.data) {
    ratingsByBooking.set(r.booking_id, {
      score: r.score,
      comment: r.comment ?? undefined,
    });
    const list = ratingsByOffer.get(r.offer_id) ?? [];
    list.push({
      id: r.id,
      bookingId: r.booking_id,
      learnerId: r.learner_id,
      score: r.score,
      comment: r.comment ?? undefined,
      createdAt: r.created_at,
    });
    ratingsByOffer.set(r.offer_id, list);
  }

  const offers: Offer[] = offersRes.data.map((o) => ({
    id: o.id,
    mentorId: o.mentor_id,
    title: o.title,
    description: o.description,
    category: o.category as SkillCategory,
    level: o.level as SkillLevel,
    duration: o.duration as SessionDuration,
    creditCost: o.credit_cost,
    slotIds: slotIdsByOffer.get(o.id) ?? [],
    ratings: ratingsByOffer.get(o.id) ?? [],
    createdAt: o.created_at,
  }));

  const bookingCodeById = new Map<string, string>();
  const bookings: Booking[] = bookingsRes.data.map((b) => {
    bookingCodeById.set(b.id, b.booking_code);
    const rated = ratingsByBooking.get(b.id);
    return {
      id: b.id,
      bookingCode: b.booking_code,
      offerId: b.offer_id,
      slotId: b.slot_id,
      learnerId: b.learner_id,
      mentorId: b.mentor_id,
      startTime: b.start_time,
      endTime: b.end_time,
      creditCost: b.credit_cost,
      status: b.status,
      rating: rated ? rated.score : null,
      ratingComment: rated?.comment,
      refundAmount: b.refund_amount ?? undefined,
      createdAt: b.created_at,
      completedAt: b.completed_at ?? undefined,
      cancelledAt: b.cancelled_at ?? undefined,
    };
  });

  const transactions: Transaction[] = [];
  for (const tx of txsRes.data) {
    const mappedType = mapTxType(tx.type);
    if (!mappedType || !tx.booking_id) {
      // initial_grant is represented as startingCredits (10) in the UI summary & chart baseline
      continue;
    }
    transactions.push({
      id: tx.id,
      txCode: tx.tx_code,
      memberId: tx.member_id,
      bookingId: tx.booking_id,
      bookingCode: bookingCodeById.get(tx.booking_id),
      type: mappedType,
      amount: tx.amount,
      description: tx.description,
      createdAt: tx.created_at,
    });
  }

  const walletBalances: Record<string, number> = {};
  for (const wa of walletsRes.data) {
    walletBalances[wa.member_id] = wa.balance;
  }

  const reconciledByMember: Record<string, boolean> = {};
  for (const rec of reconciliationRes.data) {
    reconciledByMember[rec.member_id] = rec.is_reconciled;
  }

  const activeExists = members.some((m) => m.id === workspace.active_member_id);
  const currentMemberId = activeExists
    ? (workspace.active_member_id as string)
    : members[0]?.id ?? '';

  return {
    version: STATE_VERSION,
    workspaceId: workspace.id,
    currentMemberId,
    darkMode: loadDarkModePref(),
    members,
    offers,
    slots,
    bookings,
    transactions,
    walletBalances,
    reconciledByMember,
  };
}

export async function setActiveMemberRpc(memberId: string): Promise<ActionResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('set_active_member', {
    p_member_id: memberId,
  });
  if (error) {
    return { success: false, message: error.message };
  }
  return parseRpcResponse(data, 'Failed to switch demo member.');
}

export async function resetDemoWorkspaceRpc(): Promise<ActionResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('reset_demo_workspace');
  if (error) {
    return { success: false, message: error.message };
  }
  return parseRpcResponse(data, 'Failed to reset demo workspace.');
}
