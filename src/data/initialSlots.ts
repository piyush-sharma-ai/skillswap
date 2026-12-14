import type { TimeSlot } from '../types';
import { addMinutesIso } from '../utils/dateUtils';

function makeSlot(
  id: string,
  offerId: string,
  startMs: number,
  durationMinutes: 30 | 60,
  status: 'available' | 'booked' = 'available'
): TimeSlot {
  const startTime = new Date(startMs).toISOString();
  const endTime = addMinutesIso(startTime, durationMinutes);
  return {
    id,
    offerId,
    startTime,
    endTime,
    status,
  };
}

export function createInitialSlots(nowMs: number = Date.now()): TimeSlot[] {
  const min = 60 * 1000;
  const hr = 60 * min;
  const day = 24 * hr;

  // Shared exact slot tomorrow to allow testing overlapping booking prevention easily
  const tomorrowBase = new Date(nowMs + 1 * day);
  tomorrowBase.setHours(11, 0, 0, 0);
  const sharedTomorrow11am = tomorrowBase.getTime();

  return [
    // off-1 (Rahul, 60m) - includes 1 past-start booked slot for Arjun, 1 upcoming booked slot for Rohan, and 3 open slots
    makeSlot('slt-1-1', 'off-1', nowMs - 2 * hr, 60, 'booked'),
    makeSlot('slt-1-2', 'off-1', nowMs + 4 * hr, 60, 'booked'),
    makeSlot('slt-1-3', 'off-1', nowMs + 1 * day + 2 * hr, 60, 'available'),
    makeSlot('slt-1-4', 'off-1', nowMs + 2 * day + 3 * hr, 60, 'available'),
    makeSlot('slt-1-5', 'off-1', nowMs + 4 * day + 1 * hr, 60, 'available'),

    // off-2 (Priya, 60m, 3 credits) - includes +1h15m (<2h rule test!), +5h (>=2h rule test!), and sharedTomorrow11am (overlap test!)
    makeSlot('slt-2-1', 'off-2', nowMs + 75 * min, 60, 'available'),
    makeSlot('slt-2-2', 'off-2', nowMs + 5 * hr, 60, 'available'),
    makeSlot('slt-2-3', 'off-2', sharedTomorrow11am, 60, 'available'),
    makeSlot('slt-2-4', 'off-2', nowMs + 3 * day + 2 * hr, 60, 'available'),

    // off-3 (Priya, 60m, 3 credits) - also has sharedTomorrow11am for overlap testing!
    makeSlot('slt-3-1', 'off-3', nowMs + 90 * min, 60, 'available'),
    makeSlot('slt-3-2', 'off-3', sharedTomorrow11am, 60, 'available'),
    makeSlot('slt-3-3', 'off-3', nowMs + 2 * day + 5 * hr, 60, 'available'),
    makeSlot('slt-3-4', 'off-3', nowMs + 5 * day + 2 * hr, 60, 'available'),

    // off-4 (Arjun, 60m, 4 credits)
    makeSlot('slt-4-1', 'off-4', nowMs + 6 * hr, 60, 'available'),
    makeSlot('slt-4-2', 'off-4', nowMs + 2 * day + 1 * hr, 60, 'available'),
    makeSlot('slt-4-3', 'off-4', nowMs + 4 * day + 4 * hr, 60, 'available'),

    // off-5 (Arjun, 30m, 2 credits)
    makeSlot('slt-5-1', 'off-5', nowMs + 80 * min, 30, 'available'),
    makeSlot('slt-5-2', 'off-5', sharedTomorrow11am, 30, 'available'),
    makeSlot('slt-5-3', 'off-5', nowMs + 3 * day + 3 * hr, 30, 'available'),
    makeSlot('slt-5-4', 'off-5', nowMs + 6 * day + 1 * hr, 30, 'available'),

    // off-6 (Ananya, 30m, 2 credits)
    makeSlot('slt-6-1', 'off-6', nowMs + 3 * hr, 30, 'available'),
    makeSlot('slt-6-2', 'off-6', nowMs + 1 * day + 5 * hr, 30, 'available'),
    makeSlot('slt-6-3', 'off-6', nowMs + 4 * day + 2 * hr, 30, 'available'),

    // off-7 (Ananya, 30m, 2 credits)
    makeSlot('slt-7-1', 'off-7', nowMs + 8 * hr, 30, 'available'),
    makeSlot('slt-7-2', 'off-7', nowMs + 2 * day + 4 * hr, 30, 'available'),
    makeSlot('slt-7-3', 'off-7', nowMs + 5 * day + 3 * hr, 30, 'available'),

    // off-8 (Rahul, 60m, 5 credits)
    makeSlot('slt-8-1', 'off-8', nowMs + 1 * day + 6 * hr, 60, 'available'),
    makeSlot('slt-8-2', 'off-8', nowMs + 3 * day + 4 * hr, 60, 'available'),
    makeSlot('slt-8-3', 'off-8', nowMs + 6 * day + 2 * hr, 60, 'available'),

    // off-9 (Arjun, 60m, 5 credits)
    makeSlot('slt-9-1', 'off-9', nowMs + 1 * day + 7 * hr, 60, 'available'),
    makeSlot('slt-9-2', 'off-9', nowMs + 3 * day + 5 * hr, 60, 'available'),
    makeSlot('slt-9-3', 'off-9', nowMs + 5 * day + 6 * hr, 60, 'available'),

    // off-10 (Ananya, 30m, 1 credit)
    makeSlot('slt-10-1', 'off-10', nowMs + 5 * hr + 30 * min, 30, 'available'),
    makeSlot('slt-10-2', 'off-10', nowMs + 2 * day + 6 * hr, 30, 'available'),
    makeSlot('slt-10-3', 'off-10', nowMs + 6 * day + 4 * hr, 30, 'available'),

    // off-11 (Rohan, 30m, 2 credits) - slt-11-1 is historical completed session for Ananya
    makeSlot('slt-11-1', 'off-11', nowMs - 48 * hr, 30, 'booked'),
    makeSlot('slt-11-2', 'off-11', nowMs + 1 * day + 4 * hr, 30, 'available'),
    makeSlot('slt-11-3', 'off-11', nowMs + 3 * day + 6 * hr, 30, 'available'),

    // off-12 (Rohan, 30m, 2 credits) - Fully Booked showcase offer (only 1 slot, pre-booked by Ananya)
    makeSlot('slt-12-1', 'off-12', nowMs + 2 * day + 2 * hr, 30, 'booked'),

    // off-13 (Priya, 30m, 1 credit)
    makeSlot('slt-13-1', 'off-13', nowMs + 9 * hr, 30, 'available'),
    makeSlot('slt-13-2', 'off-13', nowMs + 2 * day + 7 * hr, 30, 'available'),
    makeSlot('slt-13-3', 'off-13', nowMs + 5 * day + 4 * hr, 30, 'available'),

    // off-14 (Rohan, 60m, 3 credits)
    makeSlot('slt-14-1', 'off-14', nowMs + 1 * day + 8 * hr, 60, 'available'),
    makeSlot('slt-14-2', 'off-14', nowMs + 4 * day + 5 * hr, 60, 'available'),
    makeSlot('slt-14-3', 'off-14', nowMs + 6 * day + 5 * hr, 60, 'available'),
  ];
}
