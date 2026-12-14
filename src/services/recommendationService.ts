import type { AppState, Member, Offer, SkillCategory } from '../types';
import { getAvailableSlots } from './offerService';
import { calculateAverageRating } from './ratingService';

export interface RecommendedOffer {
  offer: Offer;
  reason: string;
}

export interface MentorLeaderboardEntry {
  member: Member;
  completedSessions: number;
  averageRating: number;
  totalReviews: number;
  activeOffers: number;
}

export function getRecommendedOffers(
  state: AppState,
  memberId: string,
  limit: number = 3,
  nowMs: number = Date.now()
): RecommendedOffer[] {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedCategories = new Set<SkillCategory>();
  const bookedOfferIds = new Set<string>();

  for (const b of memberBookings) {
    bookedOfferIds.add(b.offerId);
    const offer = state.offers.find((o) => o.id === b.offerId);
    if (offer) {
      bookedCategories.add(offer.category);
    }
  }

  const candidates = state.offers
    .filter(
      (offer) =>
        offer.mentorId !== memberId &&
        getAvailableSlots(state, offer.id, nowMs).length > 0
    )
    .map((offer) => {
      const { average, count } = calculateAverageRating(offer);
      const matchesInterest = bookedCategories.has(offer.category);
      const notBookedYet = !bookedOfferIds.has(offer.id);
      const score =
        (matchesInterest ? 2 : 0) +
        (notBookedYet ? 0.5 : 0) +
        average +
        Math.min(count, 5) * 0.05;
      const reason = matchesInterest
        ? `Matches your interest in ${offer.category}`
        : average >= 4.7
          ? 'Top-rated by peers'
          : 'Open slots available';
      return { offer, score, reason };
    })
    .sort((a, b) => b.score - a.score);

  return candidates.slice(0, limit).map(({ offer, reason }) => ({ offer, reason }));
}

export function getMentorLeaderboard(state: AppState): MentorLeaderboardEntry[] {
  return state.members
    .map((member) => {
      const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
      const completedSessions = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === 'Completed'
      ).length;

      let totalScore = 0;
      let totalReviews = 0;
      for (const offer of mentorOffers) {
        for (const r of offer.ratings) {
          totalScore += r.score;
          totalReviews += 1;
        }
      }

      const averageRating =
        totalReviews > 0 ? Number((totalScore / totalReviews).toFixed(1)) : 0;

      return {
        member,
        completedSessions,
        averageRating,
        totalReviews,
        activeOffers: mentorOffers.length,
      };
    })
    .sort(
      (a, b) =>
        b.completedSessions - a.completedSessions ||
        b.averageRating - a.averageRating ||
        b.totalReviews - a.totalReviews
    );
}
