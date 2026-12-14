import type { SkillCategory, SkillLevel, SessionDuration } from '../types';

export const APP_NAME = 'SkillSwap';
export const APP_TAGLINE = 'Share What You Know. Learn What You Love.';

export const ROLL_NUMBER = '2601070035';
export const MY_NAME = 'Piyush Sharma';

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const CANCELLATION_FULL_REFUND_HOURS = 2;
export const MIN_CREDIT_COST = 1;
export const MAX_CREDIT_COST = 5;

export const STORAGE_KEY = 'skillswap_platform_state_v1';
export const STATE_VERSION = 1;

export const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Web Development',
  'Design',
  'Mathematics',
  'Languages',
  'Music',
  'Business',
  'Communication',
  'Photography',
  'Data Science',
];

export const SKILL_LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const SESSION_DURATIONS: SessionDuration[] = [30, 60];
