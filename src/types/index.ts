export type SkillCategory =
  | 'Programming'
  | 'Web Development'
  | 'Design'
  | 'Mathematics'
  | 'Languages'
  | 'Music'
  | 'Business'
  | 'Communication'
  | 'Photography'
  | 'Data Science';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionDuration = 30 | 60;

export type SlotStatus = 'available' | 'booked';

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type TransactionType = 'Booking' | 'Refund' | 'Earning';

export type SortOption =
  | 'cost_asc'
  | 'cost_desc'
  | 'rating_desc'
  | 'rating_asc';

export interface Member {
  id: string;
  memberKey?: string;
  name: string;
  avatar: string;
  role: string;
  bio: string;
  startingCredits: number;
}

export interface OfferRating {
  id: string;
  bookingId?: string;
  learnerId: string;
  score: number; // 1 to 5
  comment?: string;
  createdAt: string;
}

export interface Offer {
  id: string;
  mentorId: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number; // 1 to 5
  slotIds: string[];
  ratings: OfferRating[];
  createdAt: string;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  status: SlotStatus;
}

export interface Booking {
  id: string;
  bookingCode?: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  startTime: string;
  endTime: string;
  creditCost: number;
  status: BookingStatus;
  rating: number | null;
  ratingComment?: string;
  refundAmount?: number;
  createdAt: string;
  completedAt?: string;
  cancelledAt?: string;
}

export interface Transaction {
  id: string;
  txCode?: string;
  memberId: string;
  bookingId: string;
  bookingCode?: string;
  type: TransactionType;
  amount: number; // Negative for Booking, Positive for Refund/Earning
  description: string;
  createdAt: string;
}

export interface AppState {
  version: number;
  workspaceId?: string;
  currentMemberId: string;
  darkMode: boolean;
  members: Member[];
  offers: Offer[];
  slots: TimeSlot[];
  bookings: Booking[];
  transactions: Transaction[];
  walletBalances?: Record<string, number>;
  reconciledByMember?: Record<string, boolean>;
}

export interface ActionResult<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}
