import { getSupabaseClient } from '../lib/supabase';
import type { ActionResult, AppState, Offer, TimeSlot } from '../types';
import { addMinutesIso, isFuture } from '../utils/dateUtils';
import { generateId } from '../utils/idGenerator';
import { type CreateOfferInput, validateCreateOfferInput } from '../utils/validators';
import { parseRpcResponse } from './workspaceService';

export function getAvailableSlots(
  state: AppState,
  offerId: string,
  nowMs: number = Date.now()
): TimeSlot[] {
  return state.slots
    .filter(
      (slot) =>
        slot.offerId === offerId &&
        slot.status === 'available' &&
        isFuture(slot.startTime, nowMs)
    )
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

export function getAllSlotsForOffer(state: AppState, offerId: string): TimeSlot[] {
  return state.slots
    .filter((slot) => slot.offerId === offerId)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

export function isOfferFullyBooked(
  state: AppState,
  offerId: string,
  nowMs: number = Date.now()
): boolean {
  return getAvailableSlots(state, offerId, nowMs).length === 0;
}

export function createOffer(
  state: AppState,
  mentorId: string,
  input: CreateOfferInput,
  nowMs: number = Date.now()
): { state: AppState; result: ActionResult<Offer> } {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return {
      state,
      result: { success: false, message: 'Mentor account not found.' },
    };
  }

  const validation = validateCreateOfferInput(input, nowMs);
  if (!validation.valid) {
    return {
      state,
      result: { success: false, message: validation.error ?? 'Invalid offer details.' },
    };
  }

  const offerId = generateId('OFF');
  const duration = input.duration as 30 | 60;

  const newSlots: TimeSlot[] = input.slotStartTimes
    .map((startIso) => {
      const normalizedStart = new Date(startIso).toISOString();
      return {
        id: generateId('SLT'),
        offerId,
        startTime: normalizedStart,
        endTime: addMinutesIso(normalizedStart, duration),
        status: 'available' as const,
      };
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const newOffer: Offer = {
    id: offerId,
    mentorId,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category as Offer['category'],
    level: input.level as Offer['level'],
    duration,
    creditCost: input.creditCost,
    slotIds: newSlots.map((s) => s.id),
    ratings: [],
    createdAt: new Date(nowMs).toISOString(),
  };

  const nextState: AppState = {
    ...state,
    offers: [newOffer, ...state.offers],
    slots: [...state.slots, ...newSlots],
  };

  return {
    state: nextState,
    result: {
      success: true,
      message: `Offer "${newOffer.title}" published with ${newSlots.length} open slot${newSlots.length > 1 ? 's' : ''}.`,
      data: newOffer,
    },
  };
}

export function addSlotToOffer(
  state: AppState,
  mentorId: string,
  offerId: string,
  startIso: string,
  nowMs: number = Date.now()
): { state: AppState; result: ActionResult<TimeSlot> } {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { state, result: { success: false, message: 'Offer not found.' } };
  }
  if (offer.mentorId !== mentorId) {
    return {
      state,
      result: { success: false, message: 'Only the mentor can add slots to this offer.' },
    };
  }

  const ms = new Date(startIso).getTime();
  if (Number.isNaN(ms) || !isFuture(startIso, nowMs)) {
    return {
      state,
      result: { success: false, message: 'New time slot must be in the future.' },
    };
  }

  const normalizedStart = new Date(ms).toISOString();
  const duplicate = state.slots.some(
    (s) => s.offerId === offerId && new Date(s.startTime).getTime() === ms
  );
  if (duplicate) {
    return {
      state,
      result: { success: false, message: 'This time slot already exists for this offer.' },
    };
  }

  const newSlot: TimeSlot = {
    id: generateId('SLT'),
    offerId,
    startTime: normalizedStart,
    endTime: addMinutesIso(normalizedStart, offer.duration),
    status: 'available',
  };

  const nextState: AppState = {
    ...state,
    slots: [...state.slots, newSlot],
    offers: state.offers.map((o) =>
      o.id === offerId ? { ...o, slotIds: [...o.slotIds, newSlot.id] } : o
    ),
  };

  return {
    state: nextState,
    result: {
      success: true,
      message: 'New time slot added successfully.',
      data: newSlot,
    },
  };
}

interface DbOfferRow {
  id: string;
  mentor_id: string;
  title: string;
  description: string;
  category: Offer['category'];
  level: Offer['level'];
  duration: Offer['duration'];
  credit_cost: number;
  created_at: string;
}

interface DbSlotRow {
  id: string;
  offer_id: string;
  start_time: string;
  end_time: string;
  status: 'available' | 'booked';
}

export async function createOfferRpc(
  mentorId: string,
  input: CreateOfferInput
): Promise<ActionResult<Offer>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('create_offer', {
    p_mentor_id: mentorId,
    p_title: input.title,
    p_description: input.description,
    p_category: input.category,
    p_level: input.level,
    p_duration: input.duration,
    p_credit_cost: input.creditCost,
    p_slot_start_times: input.slotStartTimes,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const parsed = parseRpcResponse<{ offer: DbOfferRow; slots: DbSlotRow[] }>(
    data,
    'Failed to create offer.'
  );
  if (!parsed.success || !parsed.data?.offer) {
    return { success: false, message: parsed.message };
  }

  const o = parsed.data.offer;
  const slots = parsed.data.slots ?? [];
  return {
    success: true,
    message: parsed.message,
    data: {
      id: o.id,
      mentorId: o.mentor_id,
      title: o.title,
      description: o.description,
      category: o.category,
      level: o.level,
      duration: o.duration,
      creditCost: o.credit_cost,
      slotIds: slots.map((s) => s.id),
      ratings: [],
      createdAt: o.created_at,
    },
  };
}

export async function addOfferSlotRpc(
  mentorId: string,
  offerId: string,
  startIso: string
): Promise<ActionResult<TimeSlot>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('add_offer_slot', {
    p_mentor_id: mentorId,
    p_offer_id: offerId,
    p_start_time: startIso,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const parsed = parseRpcResponse<DbSlotRow>(data, 'Failed to add time slot.');
  if (!parsed.success || !parsed.data) {
    return { success: false, message: parsed.message };
  }

  return {
    success: true,
    message: parsed.message,
    data: {
      id: parsed.data.id,
      offerId: parsed.data.offer_id,
      startTime: parsed.data.start_time,
      endTime: parsed.data.end_time,
      status: parsed.data.status,
    },
  };
}
