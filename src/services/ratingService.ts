import { getSupabaseClient } from '../lib/supabase';
import type { ActionResult, AppState, Offer, OfferRating } from '../types';
import { generateId } from '../utils/idGenerator';
import { validateRatingScore } from '../utils/validators';
import { parseRpcResponse } from './workspaceService';

export function calculateAverageRating(offer: Offer): { average: number; count: number } {
  const count = offer.ratings.length;
  if (count === 0) {
    return { average: 0, count: 0 };
  }
  const sum = offer.ratings.reduce((acc, item) => acc + item.score, 0);
  return {
    average: Number((sum / count).toFixed(1)),
    count,
  };
}

export function submitRating(
  state: AppState,
  learnerId: string,
  bookingId: string,
  score: number,
  comment?: string,
  nowMs: number = Date.now()
): { state: AppState; result: ActionResult<OfferRating> } {
  if (!validateRatingScore(score)) {
    return {
      state,
      result: { success: false, message: 'Rating must be a whole number between 1 and 5.' },
    };
  }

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
      result: { success: false, message: 'Only the learner can rate this session.' },
    };
  }

  if (booking.status !== 'Completed') {
    return {
      state,
      result: {
        success: false,
        message: 'You can only rate a session after it has been marked Completed.',
      },
    };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  if (!offer) {
    return {
      state,
      result: { success: false, message: 'Related skill offer not found.' },
    };
  }

  const alreadyRatedOnOffer = offer.ratings.some((r) => r.bookingId === bookingId);
  if (booking.rating !== null || alreadyRatedOnOffer) {
    return {
      state,
      result: {
        success: false,
        message: 'You have already submitted a rating for this completed session.',
      },
    };
  }

  const trimmedComment = comment?.trim() ? comment.trim() : undefined;
  const newRating: OfferRating = {
    id: generateId('RAT'),
    bookingId,
    learnerId,
    score,
    comment: trimmedComment,
    createdAt: new Date(nowMs).toISOString(),
  };

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === bookingId
        ? { ...b, rating: score, ratingComment: trimmedComment }
        : b
    ),
    offers: state.offers.map((o) =>
      o.id === offer.id ? { ...o, ratings: [...o.ratings, newRating] } : o
    ),
  };

  return {
    state: nextState,
    result: {
      success: true,
      message: `Thank you! Your ${score}-star review has been saved.`,
      data: newRating,
    },
  };
}

interface DbRatingRow {
  id: string;
  booking_id: string;
  learner_id: string;
  score: number;
  comment: string | null;
  created_at: string;
}

export async function submitRatingRpc(
  learnerId: string,
  bookingId: string,
  score: number,
  comment?: string
): Promise<ActionResult<OfferRating>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('submit_rating', {
    p_learner_id: learnerId,
    p_booking_id: bookingId,
    p_score: score,
    p_comment: comment?.trim() ? comment.trim() : null,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const parsed = parseRpcResponse<DbRatingRow>(data, 'Failed to submit rating.');
  if (!parsed.success || !parsed.data) {
    return { success: false, message: parsed.message };
  }

  return {
    success: true,
    message: parsed.message,
    data: {
      id: parsed.data.id,
      bookingId: parsed.data.booking_id,
      learnerId: parsed.data.learner_id,
      score: parsed.data.score,
      comment: parsed.data.comment ?? undefined,
      createdAt: parsed.data.created_at,
    },
  };
}
