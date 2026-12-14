import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../config/appConfig';
import { createSeedState } from '../../data/seedState';
import { loadAppState, saveAppState } from '../../hooks/useLocalStorage';
import { createBooking } from '../bookingService';
import { createOffer, getAvailableSlots } from '../offerService';
import { calculateAverageRating, submitRating } from '../ratingService';
import { cancelSession, completeSession } from '../sessionService';
import { getBalance, getWalletSummary } from '../walletService';

describe('SkillSwap Core Business Rules', () => {
  const fixedNow = new Date('2026-12-14T10:00:00.000Z').getTime();

  function verifyAllLedgersReconcile(state: ReturnType<typeof createSeedState>) {
    for (const member of state.members) {
      const summary = getWalletSummary(state, member.id);
      expect(summary.isReconciled).toBe(true);
      expect(summary.balance).toBe(summary.startingCredits + summary.ledgerSum);
    }
  }

  it('Scenario 1: Books a 3-credit session with 10 credits and updates learner balance to 7 without crediting mentor early', () => {
    const state0 = createSeedState(fixedNow);
    const mentorBalanceBefore = getBalance(state0, 'mem-priya');

    // off-2 is Priya's 3-credit offer; slt-2-2 is +5h
    const { state: state1, result } = createBooking(
      state0,
      'mem-rahul',
      'off-2',
      'slt-2-2',
      fixedNow
    );

    expect(result.success).toBe(true);
    expect(result.data?.id).toMatch(/^BK-/);
    expect(getBalance(state1, 'mem-rahul')).toBe(7);
    expect(getBalance(state1, 'mem-priya')).toBe(mentorBalanceBefore);

    const rahulSummary = getWalletSummary(state1, 'mem-rahul');
    expect(rahulSummary.totalSpent).toBe(3);
    expect(rahulSummary.transactionCount).toBe(1);
    verifyAllLedgersReconcile(state1);
  });

  it('Scenario 2: Blocks booking a 5-credit session when learner only has 4 credits', () => {
    let state = createSeedState(fixedNow);
    // Rahul (10) books two 3-credit offers -> balance becomes 4
    state = createBooking(state, 'mem-rahul', 'off-2', 'slt-2-2', fixedNow).state;
    state = createBooking(state, 'mem-rahul', 'off-3', 'slt-3-3', fixedNow).state;
    expect(getBalance(state, 'mem-rahul')).toBe(4);

    // Attempt to book 5-credit offer off-9 (Arjun)
    const { state: afterFail, result } = createBooking(
      state,
      'mem-rahul',
      'off-9',
      'slt-9-1',
      fixedNow
    );

    expect(result.success).toBe(false);
    expect(result.message).toContain('Insufficient credits');
    expect(result.message).toContain('need 5');
    expect(result.message).toContain('have 4');
    expect(getBalance(afterFail, 'mem-rahul')).toBe(4);
  });

  it('Scenario 3: Blocks a member from booking their own offer', () => {
    const state = createSeedState(fixedNow);
    // off-1 belongs to mem-rahul
    const { result } = createBooking(state, 'mem-rahul', 'off-1', 'slt-1-3', fixedNow);
    expect(result.success).toBe(false);
    expect(result.message).toBe('You cannot book your own skill offer.');
  });

  it('Scenario 4: Blocks booking an already occupied slot and a past slot', () => {
    const state0 = createSeedState(fixedNow);
    // Book slt-2-2 as Rahul
    const { state: state1 } = createBooking(state0, 'mem-rahul', 'off-2', 'slt-2-2', fixedNow);

    // Priya/Arjun tries to book slt-2-2 (already taken)
    const occupiedRes = createBooking(state1, 'mem-arjun', 'off-2', 'slt-2-2', fixedNow);
    expect(occupiedRes.result.success).toBe(false);
    expect(occupiedRes.result.message).toBe('This time slot is no longer available.');

    // Try to book past slot slt-11-1 (if somehow checked) or create a past slot check
    const pastState = {
      ...state0,
      slots: state0.slots.map((s) =>
        s.id === 'slt-2-2'
          ? { ...s, startTime: new Date(fixedNow - 60_000).toISOString() }
          : s
      ),
    };
    const pastRes = createBooking(pastState, 'mem-rahul', 'off-2', 'slt-2-2', fixedNow);
    expect(pastRes.result.success).toBe(false);
    expect(pastRes.result.message).toContain('past');
  });

  it('Scenario 5: Blocks a fourth active booking when learner already holds 3 active bookings', () => {
    let state = createSeedState(fixedNow);
    // Rahul (10 credits) books 3 cheap non-overlapping sessions (1+2+2 = 5 credits)
    state = createBooking(state, 'mem-rahul', 'off-10', 'slt-10-1', fixedNow).state; // 1 credit
    state = createBooking(state, 'mem-rahul', 'off-6', 'slt-6-1', fixedNow).state; // 2 credits
    state = createBooking(state, 'mem-rahul', 'off-5', 'slt-5-1', fixedNow).state; // 2 credits
    expect(getBalance(state, 'mem-rahul')).toBe(5);

    const fourth = createBooking(state, 'mem-rahul', 'off-13', 'slt-13-1', fixedNow);
    expect(fourth.result.success).toBe(false);
    expect(fourth.result.message).toBe(
      'You have already reached the maximum of 3 active bookings.'
    );
  });

  it('Scenario 6: Blocks booking two sessions at overlapping times', () => {
    const state0 = createSeedState(fixedNow);
    // slt-2-3 and slt-3-2 share tomorrow 11:00 AM
    const { state: state1, result: res1 } = createBooking(
      state0,
      'mem-rahul',
      'off-2',
      'slt-2-3',
      fixedNow
    );
    expect(res1.success).toBe(true);

    const { result: res2 } = createBooking(
      state1,
      'mem-rahul',
      'off-3',
      'slt-3-2',
      fixedNow
    );
    expect(res2.success).toBe(false);
    expect(res2.message).toBe('Another session is already scheduled during this time.');
  });

  it('Scenarios 7, 8 & 17: Enforces 2-hour cancellation refund rule (100% >= 2h, 50% floor < 2h) and reopens slot', () => {
    const state0 = createSeedState(fixedNow);

    // 7. Cancel 5 hours before start (off-2 slt-2-2 is +5h, cost 3 -> refund 3)
    const book5h = createBooking(state0, 'mem-rahul', 'off-2', 'slt-2-2', fixedNow);
    expect(getBalance(book5h.state, 'mem-rahul')).toBe(7);

    const cancel5h = cancelSession(
      book5h.state,
      'mem-rahul',
      book5h.result.data!.id,
      fixedNow
    );
    expect(cancel5h.result.success).toBe(true);
    expect(cancel5h.result.data?.refundAmount).toBe(3);
    expect(getBalance(cancel5h.state, 'mem-rahul')).toBe(10);

    // Slot slt-2-2 must be available again
    const openIds = getAvailableSlots(cancel5h.state, 'off-2', fixedNow).map((s) => s.id);
    expect(openIds).toContain('slt-2-2');

    // 8. Cancel 1h15m before start (off-2 slt-2-1 is +75m, cost 3 -> floor(1.5) = 1)
    const book1h = createBooking(cancel5h.state, 'mem-rahul', 'off-2', 'slt-2-1', fixedNow);
    const cancel1h = cancelSession(
      book1h.state,
      'mem-rahul',
      book1h.result.data!.id,
      fixedNow
    );
    expect(cancel1h.result.success).toBe(true);
    expect(cancel1h.result.data?.refundAmount).toBe(1);
    expect(getBalance(cancel1h.state, 'mem-rahul')).toBe(8); // 10 - 3 + 1

    // 5-credit session cancelled 1h before -> floor(2.5) = 2
    const fiveCreditOffer = createOffer(
      cancel1h.state,
      'mem-priya',
      {
        title: 'Design Critique Intensive',
        description: 'Deep portfolio review and layout critique session.',
        category: 'Design',
        level: 'Advanced',
        duration: 60,
        creditCost: 5,
        slotStartTimes: [new Date(fixedNow + 60 * 60 * 1000).toISOString()],
      },
      fixedNow
    );
    const newOffer = fiveCreditOffer.result.data!;
    const book5 = createBooking(
      fiveCreditOffer.state,
      'mem-rahul',
      newOffer.id,
      newOffer.slotIds[0],
      fixedNow
    );
    const cancel5 = cancelSession(book5.state, 'mem-rahul', book5.result.data!.id, fixedNow);
    expect(cancel5.result.data?.refundAmount).toBe(2);
    verifyAllLedgersReconcile(cancel5.state);
  });

  it('Scenarios 9, 10, 11 & 12: Enforces completion timing, mentor earnings, and rejects invalid cancel/complete', () => {
    const state0 = createSeedState(fixedNow);

    // Scenario 10: Mentor Rahul tries to complete BK-SEED02 (starts +4h) BEFORE start time
    const earlyComplete = completeSession(state0, 'mem-rahul', 'BK-SEED02', fixedNow);
    expect(earlyComplete.result.success).toBe(false);
    expect(earlyComplete.result.message).toContain('before its scheduled start time');

    // Scenario 11: Mentor Rahul completes BK-SEED01 (started -2h) AFTER start time
    const rahulBefore = getBalance(state0, 'mem-rahul');
    const validComplete = completeSession(state0, 'mem-rahul', 'BK-SEED01', fixedNow);
    expect(validComplete.result.success).toBe(true);
    expect(getBalance(validComplete.state, 'mem-rahul')).toBe(rahulBefore + 3);

    // Duplicate completion must be rejected
    const dupComplete = completeSession(validComplete.state, 'mem-rahul', 'BK-SEED01', fixedNow);
    expect(dupComplete.result.success).toBe(false);
    expect(getBalance(dupComplete.state, 'mem-rahul')).toBe(rahulBefore + 3);

    // Scenario 9: Try cancelling a Completed session -> rejected
    const cancelCompleted = cancelSession(validComplete.state, 'mem-arjun', 'BK-SEED01', fixedNow);
    expect(cancelCompleted.result.success).toBe(false);
    expect(cancelCompleted.result.message).toContain('Completed sessions cannot be cancelled');

    // Scenario 12: Cancel BK-SEED02 as Rohan, then mentor Rahul tries to complete Cancelled session
    const cancelled = cancelSession(validComplete.state, 'mem-rohan', 'BK-SEED02', fixedNow);
    const completeCancelled = completeSession(cancelled.state, 'mem-rahul', 'BK-SEED02', fixedNow);
    expect(completeCancelled.result.success).toBe(false);
    expect(completeCancelled.result.message).toContain('Cancelled sessions cannot be marked as completed');

    verifyAllLedgersReconcile(completeCancelled.state);
  });

  it('Scenario 13: Allows rating a completed session once and updates offer average rating; blocks duplicate rating', () => {
    const state0 = createSeedState(fixedNow);
    // BK-SEED03 is Ananya's Completed unrated session on off-11 (which has 1 rating of 5)
    const offerBefore = state0.offers.find((o) => o.id === 'off-11')!;
    expect(calculateAverageRating(offerBefore)).toEqual({ average: 5, count: 1 });

    const rated1 = submitRating(state0, 'mem-ananya', 'BK-SEED03', 3, 'Great tips!', fixedNow);
    expect(rated1.result.success).toBe(true);

    const offerAfter = rated1.state.offers.find((o) => o.id === 'off-11')!;
    expect(calculateAverageRating(offerAfter)).toEqual({ average: 4, count: 2 });

    // Attempt second rating on same session
    const rated2 = submitRating(rated1.state, 'mem-ananya', 'BK-SEED03', 5, undefined, fixedNow);
    expect(rated2.result.success).toBe(false);
    expect(rated2.result.message).toContain('already submitted a rating');
  });

  it('Scenario 14: Rejects creating an offer without time slots or invalid inputs', () => {
    const state0 = createSeedState(fixedNow);
    const noSlots = createOffer(
      state0,
      'mem-rahul',
      {
        title: 'Docker Basics',
        description: 'Learn containerization and compose files in 60 minutes.',
        category: 'Programming',
        level: 'Beginner',
        duration: 60,
        creditCost: 3,
        slotStartTimes: [],
      },
      fixedNow
    );

    expect(noSlots.result.success).toBe(false);
    expect(noSlots.result.message).toContain('At least one valid future time slot');
  });

  it('Scenario 15 & 16: Persists bookings, ratings, offers, and shared member state to LocalStorage', () => {
    window.localStorage.clear();
    const state0 = createSeedState(fixedNow);
    const booked = createBooking(state0, 'mem-rahul', 'off-2', 'slt-2-2', fixedNow);
    saveAppState(STORAGE_KEY, booked.state);

    const restored = loadAppState(STORAGE_KEY, () => createSeedState(fixedNow));
    expect(getBalance(restored, 'mem-rahul')).toBe(7);
    expect(
      restored.bookings.some(
        (b) => b.learnerId === 'mem-rahul' && b.mentorId === 'mem-priya' && b.status === 'Booked'
      )
    ).toBe(true);
    verifyAllLedgersReconcile(restored);
  });

  it('Financial integrity: blocks cancelling past-start sessions, enforces exact 2h boundary, and prevents duplicate deductions/refunds/earnings', () => {
    const state0 = createSeedState(fixedNow);

    // Every member starts with 10 startingCredits and reconciled seed state
    expect(state0.members.every((m) => m.startingCredits === 10)).toBe(true);
    expect(state0.offers.length).toBeGreaterThanOrEqual(12);
    verifyAllLedgersReconcile(state0);

    // 1. Arjun cannot cancel BK-SEED01 because it already started 2h ago
    const arjunBefore = getBalance(state0, 'mem-arjun');
    const cancelStarted = cancelSession(state0, 'mem-arjun', 'BK-SEED01', fixedNow);
    expect(cancelStarted.result.success).toBe(false);
    expect(cancelStarted.result.message).toContain('after its scheduled start time');
    expect(getBalance(cancelStarted.state, 'mem-arjun')).toBe(arjunBefore);

    // 2. Exact 2.0h boundary gives 100% refund
    const twoHourOffer = createOffer(
      state0,
      'mem-priya',
      {
        title: 'Boundary Testing Workshop',
        description: 'Testing exact 2-hour cancellation refund threshold.',
        category: 'Web Development',
        level: 'Intermediate',
        duration: 30,
        creditCost: 3,
        slotStartTimes: [new Date(fixedNow + 2 * 60 * 60 * 1000).toISOString()],
      },
      fixedNow
    );
    const bOffer = twoHourOffer.result.data!;
    const bookedExact2h = createBooking(
      twoHourOffer.state,
      'mem-rahul',
      bOffer.id,
      bOffer.slotIds[0],
      fixedNow
    );
    expect(getBalance(bookedExact2h.state, 'mem-rahul')).toBe(7);

    // Double-booking the exact same slot must be blocked with no duplicate deduction
    const dupBook = createBooking(
      bookedExact2h.state,
      'mem-arjun',
      bOffer.id,
      bOffer.slotIds[0],
      fixedNow
    );
    expect(dupBook.result.success).toBe(false);
    expect(getBalance(dupBook.state, 'mem-arjun')).toBe(arjunBefore);

    const cancelledExact2h = cancelSession(
      bookedExact2h.state,
      'mem-rahul',
      bookedExact2h.result.data!.id,
      fixedNow
    );
    expect(cancelledExact2h.result.success).toBe(true);
    expect(cancelledExact2h.result.data?.refundAmount).toBe(3);
    expect(getBalance(cancelledExact2h.state, 'mem-rahul')).toBe(10);

    // Duplicate cancel must be blocked with no duplicate refund
    const dupCancel = cancelSession(
      cancelledExact2h.state,
      'mem-rahul',
      bookedExact2h.result.data!.id,
      fixedNow
    );
    expect(dupCancel.result.success).toBe(false);
    expect(getBalance(dupCancel.state, 'mem-rahul')).toBe(10);
    expect(getWalletSummary(dupCancel.state, 'mem-rahul').refundCount).toBe(1);

    // 3. 1-credit session cancelled < 2h -> floor(0.5) = 0 refund
    const oneCreditOffer = createOffer(
      dupCancel.state,
      'mem-priya',
      {
        title: 'Quick Tip Session',
        description: 'Rapid 30 minute consultation for 1 credit.',
        category: 'Design',
        level: 'Beginner',
        duration: 30,
        creditCost: 1,
        slotStartTimes: [new Date(fixedNow + 60 * 60 * 1000).toISOString()],
      },
      fixedNow
    );
    const ocOffer = oneCreditOffer.result.data!;
    const book1 = createBooking(
      oneCreditOffer.state,
      'mem-rahul',
      ocOffer.id,
      ocOffer.slotIds[0],
      fixedNow
    );
    const cancel1 = cancelSession(book1.state, 'mem-rahul', book1.result.data!.id, fixedNow);
    expect(cancel1.result.success).toBe(true);
    expect(cancel1.result.data?.refundAmount).toBe(0);
    expect(getBalance(cancel1.state, 'mem-rahul')).toBe(9);
    verifyAllLedgersReconcile(cancel1.state);
  });

  it('Generates unique booking and transaction IDs across rapid consecutive bookings', () => {
    let state = createSeedState(fixedNow);
    const bookingIds = new Set<string>();
    const txIds = new Set<string>();

    const r1 = createBooking(state, 'mem-rahul', 'off-2', 'slt-2-2', fixedNow);
    state = r1.state;
    const r2 = createBooking(state, 'mem-rahul', 'off-3', 'slt-3-3', fixedNow);
    state = r2.state;
    const r3 = createBooking(state, 'mem-rahul', 'off-6', 'slt-6-2', fixedNow);
    state = r3.state;

    for (const b of state.bookings) bookingIds.add(b.id);
    for (const tx of state.transactions) txIds.add(tx.id);

    expect(bookingIds.size).toBe(state.bookings.length);
    expect(txIds.size).toBe(state.transactions.length);
  });
});
