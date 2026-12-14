import {
  CATEGORIES,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  SESSION_DURATIONS,
  SKILL_LEVELS,
} from '../config/appConfig';
import type { SessionDuration, SkillCategory, SkillLevel } from '../types';
import { isFuture } from './dateUtils';

export interface CreateOfferInput {
  title: string;
  description: string;
  category: string;
  level: string;
  duration: number;
  creditCost: number;
  slotStartTimes: string[];
}

export function validateCreateOfferInput(
  input: CreateOfferInput,
  nowMs: number = Date.now()
): { valid: boolean; error?: string } {
  if (!input.title || input.title.trim().length < 3) {
    return {
      valid: false,
      error: 'Skill title must be at least 3 characters long.',
    };
  }

  if (!input.description || input.description.trim().length < 10) {
    return {
      valid: false,
      error: 'Description must be at least 10 characters long.',
    };
  }

  if (!CATEGORIES.includes(input.category as SkillCategory)) {
    return {
      valid: false,
      error: 'Please select a valid skill category.',
    };
  }

  if (!SKILL_LEVELS.includes(input.level as SkillLevel)) {
    return {
      valid: false,
      error: 'Please select a valid skill level.',
    };
  }

  if (!SESSION_DURATIONS.includes(input.duration as SessionDuration)) {
    return {
      valid: false,
      error: 'Session duration must be either 30 or 60 minutes.',
    };
  }

  if (
    !Number.isInteger(input.creditCost) ||
    input.creditCost < MIN_CREDIT_COST ||
    input.creditCost > MAX_CREDIT_COST
  ) {
    return {
      valid: false,
      error: `Credit cost must be a whole number between ${MIN_CREDIT_COST} and ${MAX_CREDIT_COST}.`,
    };
  }

  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return {
      valid: false,
      error: 'At least one valid future time slot is required.',
    };
  }

  const seenTimestamps = new Set<number>();
  for (const iso of input.slotStartTimes) {
    const ms = new Date(iso).getTime();
    if (Number.isNaN(ms)) {
      return { valid: false, error: 'One or more time slots have an invalid date.' };
    }
    if (!isFuture(iso, nowMs)) {
      return {
        valid: false,
        error: 'All time slots must be scheduled in the future.',
      };
    }
    if (seenTimestamps.has(ms)) {
      return {
        valid: false,
        error: 'Duplicate time slots are not allowed in the same offer.',
      };
    }
    seenTimestamps.add(ms);
  }

  return { valid: true };
}

export function validateRatingScore(score: number): boolean {
  return Number.isInteger(score) && score >= 1 && score <= 5;
}
