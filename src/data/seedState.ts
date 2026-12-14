import { STATE_VERSION } from '../config/appConfig';
import type { AppState, Booking, Transaction } from '../types';
import { INITIAL_MEMBERS } from './initialMembers';
import { createInitialOffers } from './initialOffers';
import { createInitialSlots } from './initialSlots';

export function createSeedState(nowMs: number = Date.now()): AppState {
  const offers = createInitialOffers(nowMs);
  const slots = createInitialSlots(nowMs);

  const slotMap = new Map(slots.map((s) => [s.id, s]));
  const s1 = slotMap.get('slt-1-1')!;
  const s2 = slotMap.get('slt-1-2')!;
  const s11 = slotMap.get('slt-11-1')!;
  const s12 = slotMap.get('slt-12-1')!;

  const bookings: Booking[] = [
    // Past-start Booked session: Arjun booked Rahul's Python class (started 2h ago)
    // Allows Rahul to immediately test Mentor Desk -> Mark Completed!
    {
      id: 'BK-SEED01',
      offerId: 'off-1',
      slotId: s1.id,
      learnerId: 'mem-arjun',
      mentorId: 'mem-rahul',
      startTime: s1.startTime,
      endTime: s1.endTime,
      creditCost: 3,
      status: 'Booked',
      rating: null,
      createdAt: new Date(nowMs - 26 * 60 * 60 * 1000).toISOString(),
    },
    // Future Booked session: Rohan booked Rahul's Python class (starts in 4h)
    // Allows Rahul to verify Mentor Desk blocks completing a session before its start time!
    {
      id: 'BK-SEED02',
      offerId: 'off-1',
      slotId: s2.id,
      learnerId: 'mem-rohan',
      mentorId: 'mem-rahul',
      startTime: s2.startTime,
      endTime: s2.endTime,
      creditCost: 3,
      status: 'Booked',
      rating: null,
      createdAt: new Date(nowMs - 3 * 60 * 60 * 1000).toISOString(),
    },
    // Completed & unrated session: Ananya took Rohan's Photography class 2 days ago
    // Allows Ananya to test rating a completed session once!
    {
      id: 'BK-SEED03',
      offerId: 'off-11',
      slotId: s11.id,
      learnerId: 'mem-ananya',
      mentorId: 'mem-rohan',
      startTime: s11.startTime,
      endTime: s11.endTime,
      creditCost: 2,
      status: 'Completed',
      rating: null,
      createdAt: new Date(nowMs - 72 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(nowMs - 47 * 60 * 60 * 1000).toISOString(),
    },
    // Booked session taking the sole slot of off-12 so off-12 renders as "Fully Booked"
    {
      id: 'BK-SEED04',
      offerId: 'off-12',
      slotId: s12.id,
      learnerId: 'mem-ananya',
      mentorId: 'mem-rohan',
      startTime: s12.startTime,
      endTime: s12.endTime,
      creditCost: 2,
      status: 'Booked',
      rating: null,
      createdAt: new Date(nowMs - 5 * 60 * 60 * 1000).toISOString(),
    },
  ];

  // Every seeded booking/completion has an exact matching ledger transaction
  // so balance === startingCredits + sum(transactions) for every member.
  // Rahul and Priya start cleanly with 10 credits.
  const transactions: Transaction[] = [
    {
      id: 'TX-SEED01',
      memberId: 'mem-arjun',
      bookingId: 'BK-SEED01',
      type: 'Booking',
      amount: -3,
      description: 'Booked "Python Problem Solving & Clean Code" with Rahul Sharma',
      createdAt: new Date(nowMs - 26 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'TX-SEED02',
      memberId: 'mem-rohan',
      bookingId: 'BK-SEED02',
      type: 'Booking',
      amount: -3,
      description: 'Booked "Python Problem Solving & Clean Code" with Rahul Sharma',
      createdAt: new Date(nowMs - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'TX-SEED03',
      memberId: 'mem-ananya',
      bookingId: 'BK-SEED03',
      type: 'Booking',
      amount: -2,
      description: 'Booked "Portrait Photography & Natural Lighting" with Rohan Mehta',
      createdAt: new Date(nowMs - 72 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'TX-SEED04',
      memberId: 'mem-rohan',
      bookingId: 'BK-SEED03',
      type: 'Earning',
      amount: 2,
      description: 'Earned credits for completing "Portrait Photography & Natural Lighting"',
      createdAt: new Date(nowMs - 47 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'TX-SEED05',
      memberId: 'mem-ananya',
      bookingId: 'BK-SEED04',
      type: 'Booking',
      amount: -2,
      description: 'Booked "Acoustic Guitar Fingerpicking Essentials" with Rohan Mehta',
      createdAt: new Date(nowMs - 5 * 60 * 60 * 1000).toISOString(),
    },
  ];

  return {
    version: STATE_VERSION,
    currentMemberId: INITIAL_MEMBERS[0].id,
    darkMode: false,
    members: INITIAL_MEMBERS,
    offers,
    slots,
    bookings,
    transactions,
  };
}
