import { MAX_ACTIVE_BOOKINGS } from '../config/appConfig';
import { getSupabaseClient } from '../lib/supabase';
import type { ActionResult, AppState, Booking, TimeSlot } from '../types';
import { doIntervalsOverlap, isPast } from '../utils/dateUtils';
import { generateId } from '../utils/idGenerator';
import { buildTransaction, getBalance } from './walletService';
import { parseRpcResponse } from './workspaceService';

export function checkSlotAvailability(
  state: AppState,
  slotId: string,
  nowMs: number = Date.now()
): { available: boolean; slot?: TimeSlot; reason?: string } {
  const slot = state.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { available: false, reason: 'Selected time slot was not found.' };
  }
  if (slot.status !== 'available') {
    return { available: false, slot, reason: 'This time slot is no longer available.' };
  }
  if (isPast(slot.startTime, nowMs)) {
    return { available: false, slot, reason: 'Cannot book a time slot in the past.' };
  }
  return { available: true, slot };
}

export function checkOverlappingSessions(
  state: AppState,
  learnerId: string,
  startTime: string,
  endTime: string
): Booking | undefined {
  return state.bookings.find(
    (b) =>
      b.learnerId === learnerId &&
      b.status === 'Booked' &&
      doIntervalsOverlap(b.startTime, b.endTime, startTime, endTime)
  );
}

export function getActiveBookingsCount(state: AppState, learnerId: string): number {
  return state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked'
  ).length;
}

export function validateBooking(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now()
): ActionResult {
  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { success: false, message: 'Active member account not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { success: false, message: 'Skill offer not found.' };
  }

  // 1. Cannot book own offer
  if (offer.mentorId === learnerId) {
    return { success: false, message: 'You cannot book your own skill offer.' };
  }

  // 2 & 3. Slot must belong to offer, be available, and be in the future
  const slotCheck = checkSlotAvailability(state, slotId, nowMs);
  if (!slotCheck.available || !slotCheck.slot) {
    return {
      success: false,
      message: slotCheck.reason ?? 'This time slot is no longer available.',
    };
  }
  const slot = slotCheck.slot;
  if (slot.offerId !== offerId) {
    return {
      success: false,
      message: 'Selected time slot does not belong to this skill offer.',
    };
  }
  const hasActiveSlotBooking = state.bookings.some(
    (b) => b.slotId === slotId && b.status === 'Booked'
  );
  if (hasActiveSlotBooking) {
    return {
      success: false,
      message: 'This time slot is no longer available.',
    };
  }

  // 4. Max 3 active bookings per learner
  const activeCount = getActiveBookingsCount(state, learnerId);
  if (activeCount >= MAX_ACTIVE_BOOKINGS) {
    return {
      success: false,
      message: `You have already reached the maximum of ${MAX_ACTIVE_BOOKINGS} active bookings.`,
    };
  }

  // 5. No overlapping active sessions
  const overlapping = checkOverlappingSessions(
    state,
    learnerId,
    slot.startTime,
    slot.endTime
  );
  if (overlapping) {
    return {
      success: false,
      message: 'Another session is already scheduled during this time.',
    };
  }

  // 6. Sufficient wallet credits
  const balance = getBalance(state, learnerId);
  if (balance < offer.creditCost) {
    return {
      success: false,
      message: `Insufficient credits. You need ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} but only have ${balance}.`,
    };
  }

  return { success: true, message: 'Booking is valid.' };
}

export function createBooking(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now()
): { state: AppState; result: ActionResult<Booking> } {
  const validation = validateBooking(state, learnerId, offerId, slotId, nowMs);
  if (!validation.success) {
    return {
      state,
      result: { success: false, message: validation.message },
    };
  }

  const offer = state.offers.find((o) => o.id === offerId)!;
  const slot = state.slots.find((s) => s.id === slotId)!;
  const mentor = state.members.find((m) => m.id === offer.mentorId);
  const createdAt = new Date(nowMs).toISOString();

  const newBooking: Booking = {
    id: generateId('BK'),
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    startTime: slot.startTime,
    endTime: slot.endTime,
    creditCost: offer.creditCost,
    status: 'Booked',
    rating: null,
    createdAt,
  };

  // Learner is charged immediately; mentor receives credits ONLY after completion.
  const bookingTx = buildTransaction({
    memberId: learnerId,
    bookingId: newBooking.id,
    type: 'Booking',
    amount: -offer.creditCost,
    description: `Booked "${offer.title}" with ${mentor?.name ?? 'Mentor'}`,
    createdAt,
  });

  const nextState: AppState = {
    ...state,
    slots: state.slots.map((s) =>
      s.id === slot.id ? { ...s, status: 'booked' } : s
    ),
    bookings: [newBooking, ...state.bookings],
    transactions: [bookingTx, ...state.transactions],
  };

  return {
    state: nextState,
    result: {
      success: true,
      message: `Session booked! Booking ID: ${newBooking.id}`,
      data: newBooking,
    },
  };
}

interface BookSessionRpcPayload {
  booking: {
    id: string;
    booking_code: string;
    offer_id: string;
    slot_id: string;
    learner_id: string;
    mentor_id: string;
    start_time: string;
    end_time: string;
    credit_cost: number;
    status: 'Booked' | 'Completed' | 'Cancelled';
    refund_amount: number | null;
    created_at: string;
    completed_at: string | null;
    cancelled_at: string | null;
  };
  new_balance: number;
}

export async function bookSessionRpc(
  learnerId: string,
  offerId: string,
  slotId: string,
  idempotencyKey?: string
): Promise<ActionResult<Booking>> {
  const supabase = getSupabaseClient();
  const key = idempotencyKey ?? `book:${learnerId}:${slotId}:${crypto.randomUUID()}`;
  const { data, error } = await supabase.rpc('book_session', {
    p_learner_id: learnerId,
    p_offer_id: offerId,
    p_slot_id: slotId,
    p_idempotency_key: key,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const parsed = parseRpcResponse<BookSessionRpcPayload>(data, 'Failed to book session.');
  if (!parsed.success || !parsed.data?.booking) {
    return { success: false, message: parsed.message };
  }

  const b = parsed.data.booking;
  return {
    success: true,
    message: parsed.message,
    data: {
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
      rating: null,
      refundAmount: b.refund_amount ?? undefined,
      createdAt: b.created_at,
      completedAt: b.completed_at ?? undefined,
      cancelledAt: b.cancelled_at ?? undefined,
    },
  };
}
