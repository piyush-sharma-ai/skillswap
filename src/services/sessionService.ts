import { CANCELLATION_FULL_REFUND_HOURS } from '../config/appConfig';
import { getSupabaseClient } from '../lib/supabase';
import type { ActionResult, AppState, Booking } from '../types';
import { hasStartPassed, hoursUntil } from '../utils/dateUtils';
import { buildTransaction } from './walletService';
import { parseRpcResponse } from './workspaceService';

export interface RefundPreview {
  refundAmount: number;
  isFullRefund: boolean;
  percentage: number;
  hoursRemaining: number;
}

export function calculateRefund(
  creditCost: number,
  startTimeIso: string,
  nowMs: number = Date.now()
): RefundPreview {
  const hoursRemaining = hoursUntil(startTimeIso, nowMs);
  if (hoursRemaining >= CANCELLATION_FULL_REFUND_HOURS) {
    return {
      refundAmount: creditCost,
      isFullRefund: true,
      percentage: 100,
      hoursRemaining,
    };
  }

  return {
    refundAmount: Math.floor(creditCost * 0.5),
    isFullRefund: false,
    percentage: 50,
    hoursRemaining,
  };
}

export function cancelSession(
  state: AppState,
  learnerId: string,
  bookingId: string,
  nowMs: number = Date.now()
): { state: AppState; result: ActionResult<{ booking: Booking; refundAmount: number }> } {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return {
      state,
      result: { success: false, message: 'Booking not found.' },
    };
  }

  if (booking.learnerId !== learnerId) {
    return {
      state,
      result: { success: false, message: 'Only the learner can cancel this booking.' },
    };
  }

  if (booking.status === 'Completed') {
    return {
      state,
      result: { success: false, message: 'Completed sessions cannot be cancelled.' },
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      state,
      result: { success: false, message: 'This session has already been cancelled.' },
    };
  }

  if (hasStartPassed(booking.startTime, nowMs)) {
    return {
      state,
      result: {
        success: false,
        message: 'Cannot cancel a session after its scheduled start time.',
      },
    };
  }

  const alreadyRefunded = state.transactions.some(
    (tx) => tx.bookingId === bookingId && tx.type === 'Refund'
  );
  if (alreadyRefunded) {
    return {
      state,
      result: { success: false, message: 'A refund for this booking has already been processed.' },
    };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  const { refundAmount, isFullRefund } = calculateRefund(
    booking.creditCost,
    booking.startTime,
    nowMs
  );
  const cancelledAt = new Date(nowMs).toISOString();

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    refundAmount,
    cancelledAt,
  };

  const refundTx = buildTransaction({
    memberId: learnerId,
    bookingId: booking.id,
    type: 'Refund',
    amount: refundAmount,
    description: `${isFullRefund ? 'Full (100%)' : 'Late (<2h, 50%)'} cancellation refund for "${offer?.title ?? 'Session'}"`,
    createdAt: cancelledAt,
  });

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
    slots: state.slots.map((s) =>
      s.id === booking.slotId ? { ...s, status: 'available' } : s
    ),
    transactions: [refundTx, ...state.transactions],
  };

  return {
    state: nextState,
    result: {
      success: true,
      message: `Session cancelled. ${refundAmount} credit${refundAmount === 1 ? '' : 's'} refunded (${isFullRefund ? '100% policy' : '<2h 50% policy'}).`,
      data: { booking: updatedBooking, refundAmount },
    },
  };
}

export function completeSession(
  state: AppState,
  mentorId: string,
  bookingId: string,
  nowMs: number = Date.now()
): { state: AppState; result: ActionResult<Booking> } {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return {
      state,
      result: { success: false, message: 'Booking not found.' },
    };
  }

  if (booking.mentorId !== mentorId) {
    return {
      state,
      result: { success: false, message: 'Only the assigned mentor can complete this session.' },
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      state,
      result: { success: false, message: 'Cancelled sessions cannot be marked as completed.' },
    };
  }

  if (booking.status === 'Completed') {
    return {
      state,
      result: { success: false, message: 'This session has already been marked as completed.' },
    };
  }

  if (!hasStartPassed(booking.startTime, nowMs)) {
    return {
      state,
      result: {
        success: false,
        message: 'Cannot complete a session before its scheduled start time.',
      },
    };
  }

  const alreadyEarned = state.transactions.some(
    (tx) => tx.bookingId === bookingId && tx.type === 'Earning'
  );
  if (alreadyEarned) {
    return {
      state,
      result: {
        success: false,
        message: 'Credits for this session have already been awarded.',
      },
    };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  const completedAt = new Date(nowMs).toISOString();

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAt,
  };

  const earningTx = buildTransaction({
    memberId: mentorId,
    bookingId: booking.id,
    type: 'Earning',
    amount: booking.creditCost,
    description: `Earned credits for teaching "${offer?.title ?? 'Session'}"`,
    createdAt: completedAt,
  });

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
    transactions: [earningTx, ...state.transactions],
  };

  return {
    state: nextState,
    result: {
      success: true,
      message: `Session completed! You earned ${booking.creditCost} credit${booking.creditCost === 1 ? '' : 's'}.`,
      data: updatedBooking,
    },
  };
}

interface DbBookingRow {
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
}

function mapDbBooking(b: DbBookingRow): Booking {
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
    rating: null,
    refundAmount: b.refund_amount ?? undefined,
    createdAt: b.created_at,
    completedAt: b.completed_at ?? undefined,
    cancelledAt: b.cancelled_at ?? undefined,
  };
}

export async function cancelSessionRpc(
  learnerId: string,
  bookingId: string
): Promise<ActionResult<{ booking: Booking; refundAmount: number }>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('cancel_session', {
    p_learner_id: learnerId,
    p_booking_id: bookingId,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const parsed = parseRpcResponse<{ booking: DbBookingRow; refund_amount: number }>(
    data,
    'Failed to cancel session.'
  );
  if (!parsed.success || !parsed.data?.booking) {
    return { success: false, message: parsed.message };
  }

  return {
    success: true,
    message: parsed.message,
    data: {
      booking: mapDbBooking(parsed.data.booking),
      refundAmount: parsed.data.refund_amount,
    },
  };
}

export async function completeSessionRpc(
  mentorId: string,
  bookingId: string
): Promise<ActionResult<Booking>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('complete_session', {
    p_mentor_id: mentorId,
    p_booking_id: bookingId,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const parsed = parseRpcResponse<{ booking: DbBookingRow }>(
    data,
    'Failed to complete session.'
  );
  if (!parsed.success || !parsed.data?.booking) {
    return { success: false, message: parsed.message };
  }

  return {
    success: true,
    message: parsed.message,
    data: mapDbBooking(parsed.data.booking),
  };
}
