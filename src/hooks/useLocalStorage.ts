import { STATE_VERSION } from '../config/appConfig';
import type { AppState } from '../types';

export function loadAppState(storageKey: string, fallback: () => AppState): AppState {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      const initial = fallback();
      saveAppState(storageKey, initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !parsed ||
      parsed.version !== STATE_VERSION ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.slots) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.transactions) ||
      typeof parsed.currentMemberId !== 'string'
    ) {
      const initial = fallback();
      saveAppState(storageKey, initial);
      return initial;
    }

    const memberExists = parsed.members.some((m) => m.id === parsed.currentMemberId);
    return {
      ...(parsed as AppState),
      currentMemberId: memberExists
        ? parsed.currentMemberId
        : parsed.members[0]?.id ?? 'mem-rahul',
      darkMode: Boolean(parsed.darkMode),
    };
  } catch {
    const initial = fallback();
    saveAppState(storageKey, initial);
    return initial;
  }
}

export function saveAppState(storageKey: string, state: AppState): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
