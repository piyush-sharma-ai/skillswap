import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { STORAGE_KEY } from '../config/appConfig';
import { createSeedState } from '../data/seedState';
import { useAuth } from '../hooks/useAuth';
import { loadAppState, saveAppState } from '../hooks/useLocalStorage';
import { isSupabaseConfigured } from '../lib/supabase';
import { bookSessionRpc, createBooking } from '../services/bookingService';
import { addOfferSlotRpc, addSlotToOffer, createOffer, createOfferRpc } from '../services/offerService';
import { submitRating, submitRatingRpc } from '../services/ratingService';
import { cancelSession, cancelSessionRpc, completeSession, completeSessionRpc } from '../services/sessionService';
import { getWalletSummary, type WalletSummary } from '../services/walletService';
import {
  bootstrapAndLoadWorkspace,
  fetchWorkspaceState,
  loadDarkModePref,
  resetDemoWorkspaceRpc,
  saveDarkModePref,
  setActiveMemberRpc,
} from '../services/workspaceService';
import type {
  ActionResult,
  AppState,
  Booking,
  Member,
  Offer,
  OfferRating,
  TimeSlot,
  ToastType,
} from '../types';
import type { MaybePromise } from '../utils/asyncAction';
import type { CreateOfferInput } from '../utils/validators';

interface AppContextValue {
  state: AppState;
  currentMember: Member;
  walletSummary: WalletSummary;
  isMutating: boolean;
  pushToast: (type: ToastType, title: string, message?: string) => void;
  switchMember: (memberId: string) => void;
  toggleDarkMode: () => void;
  bookSession: (offerId: string, slotId: string) => MaybePromise<ActionResult<Booking>>;
  cancelBooking: (
    bookingId: string
  ) => MaybePromise<ActionResult<{ booking: Booking; refundAmount: number }>>;
  completeBooking: (bookingId: string) => MaybePromise<ActionResult<Booking>>;
  rateSession: (
    bookingId: string,
    score: number,
    comment?: string
  ) => MaybePromise<ActionResult<OfferRating>>;
  publishOffer: (input: CreateOfferInput) => MaybePromise<ActionResult<Offer>>;
  addOfferSlot: (offerId: string, startIso: string) => MaybePromise<ActionResult<TimeSlot>>;
  resetDemoData: () => MaybePromise<ActionResult>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const useRemoteBackend = isSupabaseConfigured && !auth.isTestMode;

  const [state, setState] = useState<AppState>(() => {
    if (auth.isTestMode) {
      return loadAppState(STORAGE_KEY, () => createSeedState());
    }
    return {
      version: 1,
      currentMemberId: '',
      darkMode: loadDarkModePref(),
      members: [],
      offers: [],
      slots: [],
      bookings: [],
      transactions: [],
    };
  });

  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState<boolean>(useRemoteBackend);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState<boolean>(false);

  const stateRef = useRef<AppState>(state);
  stateRef.current = state;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode);
  }, [state.darkMode]);

  const loadRemoteWorkspace = useCallback(async () => {
    if (!useRemoteBackend || !auth.user) return;
    setIsWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      const loaded = await bootstrapAndLoadWorkspace();
      stateRef.current = loaded;
      setState(loaded);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to load workspace from PostgreSQL.';
      setWorkspaceError(msg);
    } finally {
      setIsWorkspaceLoading(false);
    }
  }, [auth.user, useRemoteBackend]);

  useEffect(() => {
    if (useRemoteBackend && !auth.isInitializing && auth.user) {
      void loadRemoteWorkspace();
    }
  }, [auth.isInitializing, auth.user, loadRemoteWorkspace, useRemoteBackend]);

  const pushToast = useCallback(
    (type: ToastType, title: string, message?: string) => {
      const opts = message ? { description: message } : undefined;
      switch (type) {
        case 'success':
          toast.success(title, opts);
          break;
        case 'error':
          toast.error(title, opts);
          break;
        case 'warning':
          toast.warning(title, opts);
          break;
        case 'info':
        default:
          toast.info(title, opts);
          break;
      }
    },
    []
  );

  const commitLocalTestState = useCallback((nextState: AppState) => {
    stateRef.current = nextState;
    saveAppState(STORAGE_KEY, nextState);
    setState(nextState);
  }, []);

  const refreshFromDatabase = useCallback(async () => {
    const fresh = await fetchWorkspaceState();
    stateRef.current = fresh;
    setState(fresh);
    return fresh;
  }, []);

  const switchMember = useCallback(
    (memberId: string) => {
      const target = stateRef.current.members.find((m) => m.id === memberId);
      if (!target) return;

      if (auth.isTestMode) {
        commitLocalTestState({ ...stateRef.current, currentMemberId: memberId });
        pushToast('info', `Switched to ${target.name}`, target.role);
        return;
      }

      const prevMemberId = stateRef.current.currentMemberId;
      const optimistic = { ...stateRef.current, currentMemberId: memberId };
      stateRef.current = optimistic;
      setState(optimistic);
      pushToast('info', `Switched to ${target.name}`, target.role);

      void setActiveMemberRpc(memberId).then((res) => {
        if (!res.success) {
          const reverted = { ...stateRef.current, currentMemberId: prevMemberId };
          stateRef.current = reverted;
          setState(reverted);
          pushToast('error', 'Failed to switch member', res.message);
        }
      });
    },
    [auth.isTestMode, commitLocalTestState, pushToast]
  );

  const toggleDarkMode = useCallback(() => {
    const nextDarkMode = !stateRef.current.darkMode;
    if (auth.isTestMode) {
      commitLocalTestState({ ...stateRef.current, darkMode: nextDarkMode });
      return;
    }
    saveDarkModePref(nextDarkMode);
    const nextState = { ...stateRef.current, darkMode: nextDarkMode };
    stateRef.current = nextState;
    setState(nextState);
  }, [auth.isTestMode, commitLocalTestState]);

  const runRemoteMutation = useCallback(
    async <T,>(
      rpcCall: () => Promise<ActionResult<T>>,
      successTitle: string,
      errorTitle: string
    ): Promise<ActionResult<T>> => {
      setIsMutating(true);
      try {
        const res = await rpcCall();
        if (res.success) {
          await refreshFromDatabase();
          pushToast('success', successTitle, res.message);
        } else {
          pushToast('error', errorTitle, res.message);
        }
        return res;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unexpected database request failure.';
        pushToast('error', errorTitle, message);
        return { success: false, message };
      } finally {
        setIsMutating(false);
      }
    },
    [pushToast, refreshFromDatabase]
  );

  const bookSession = useCallback(
    (offerId: string, slotId: string): MaybePromise<ActionResult<Booking>> => {
      const current = stateRef.current;
      if (auth.isTestMode) {
        const { state: nextState, result } = createBooking(
          current,
          current.currentMemberId,
          offerId,
          slotId
        );
        if (result.success) {
          commitLocalTestState(nextState);
          pushToast('success', 'Session Booked', result.message);
        } else {
          pushToast('error', 'Booking Blocked', result.message);
        }
        return result;
      }

      return runRemoteMutation(
        () => bookSessionRpc(current.currentMemberId, offerId, slotId),
        'Session Booked',
        'Booking Blocked'
      );
    },
    [auth.isTestMode, commitLocalTestState, pushToast, runRemoteMutation]
  );

  const cancelBooking = useCallback(
    (
      bookingId: string
    ): MaybePromise<ActionResult<{ booking: Booking; refundAmount: number }>> => {
      const current = stateRef.current;
      if (auth.isTestMode) {
        const { state: nextState, result } = cancelSession(
          current,
          current.currentMemberId,
          bookingId
        );
        if (result.success) {
          commitLocalTestState(nextState);
          pushToast('success', 'Session Cancelled', result.message);
        } else {
          pushToast('error', 'Cancellation Rejected', result.message);
        }
        return result;
      }

      return runRemoteMutation(
        () => cancelSessionRpc(current.currentMemberId, bookingId),
        'Session Cancelled',
        'Cancellation Rejected'
      );
    },
    [auth.isTestMode, commitLocalTestState, pushToast, runRemoteMutation]
  );

  const completeBooking = useCallback(
    (bookingId: string): MaybePromise<ActionResult<Booking>> => {
      const current = stateRef.current;
      if (auth.isTestMode) {
        const { state: nextState, result } = completeSession(
          current,
          current.currentMemberId,
          bookingId
        );
        if (result.success) {
          commitLocalTestState(nextState);
          pushToast('success', 'Session Completed', result.message);
        } else {
          pushToast('error', 'Completion Rejected', result.message);
        }
        return result;
      }

      return runRemoteMutation(
        () => completeSessionRpc(current.currentMemberId, bookingId),
        'Session Completed',
        'Completion Rejected'
      );
    },
    [auth.isTestMode, commitLocalTestState, pushToast, runRemoteMutation]
  );

  const rateSession = useCallback(
    (
      bookingId: string,
      score: number,
      comment?: string
    ): MaybePromise<ActionResult<OfferRating>> => {
      const current = stateRef.current;
      if (auth.isTestMode) {
        const { state: nextState, result } = submitRating(
          current,
          current.currentMemberId,
          bookingId,
          score,
          comment
        );
        if (result.success) {
          commitLocalTestState(nextState);
          pushToast('success', 'Review Submitted', result.message);
        } else {
          pushToast('error', 'Rating Rejected', result.message);
        }
        return result;
      }

      return runRemoteMutation(
        () => submitRatingRpc(current.currentMemberId, bookingId, score, comment),
        'Review Submitted',
        'Rating Rejected'
      );
    },
    [auth.isTestMode, commitLocalTestState, pushToast, runRemoteMutation]
  );

  const publishOffer = useCallback(
    (input: CreateOfferInput): MaybePromise<ActionResult<Offer>> => {
      const current = stateRef.current;
      if (auth.isTestMode) {
        const { state: nextState, result } = createOffer(
          current,
          current.currentMemberId,
          input
        );
        if (result.success) {
          commitLocalTestState(nextState);
          pushToast('success', 'Skill Offer Published', result.message);
        } else {
          pushToast('error', 'Invalid Offer', result.message);
        }
        return result;
      }

      return runRemoteMutation(
        () => createOfferRpc(current.currentMemberId, input),
        'Skill Offer Published',
        'Invalid Offer'
      );
    },
    [auth.isTestMode, commitLocalTestState, pushToast, runRemoteMutation]
  );

  const addOfferSlot = useCallback(
    (offerId: string, startIso: string): MaybePromise<ActionResult<TimeSlot>> => {
      const current = stateRef.current;
      if (auth.isTestMode) {
        const { state: nextState, result } = addSlotToOffer(
          current,
          current.currentMemberId,
          offerId,
          startIso
        );
        if (result.success) {
          commitLocalTestState(nextState);
          pushToast('success', 'Time Slot Added', result.message);
        } else {
          pushToast('error', 'Slot Rejected', result.message);
        }
        return result;
      }

      return runRemoteMutation(
        () => addOfferSlotRpc(current.currentMemberId, offerId, startIso),
        'Time Slot Added',
        'Slot Rejected'
      );
    },
    [auth.isTestMode, commitLocalTestState, pushToast, runRemoteMutation]
  );

  const resetDemoData = useCallback((): MaybePromise<ActionResult> => {
    if (auth.isTestMode) {
      const fresh = createSeedState();
      fresh.darkMode = stateRef.current.darkMode;
      commitLocalTestState(fresh);
      const message =
        'All members, offers, slots, bookings, and credit ledgers have been reset.';
      pushToast('info', 'Demo Data Restored', message);
      return { success: true, message };
    }

    return runRemoteMutation(
      () => resetDemoWorkspaceRpc(),
      'Demo Data Restored',
      'Reset Failed'
    );
  }, [auth.isTestMode, commitLocalTestState, pushToast, runRemoteMutation]);

  const currentMember = useMemo(
    () =>
      state.members.find((m) => m.id === state.currentMemberId) ??
      state.members[0],
    [state.members, state.currentMemberId]
  );

  const walletSummary = useMemo(
    () =>
      currentMember
        ? getWalletSummary(state, currentMember.id)
        : {
            balance: 0,
            startingCredits: 10,
            totalEarned: 0,
            totalSpent: 0,
            totalRefunded: 0,
            refundCount: 0,
            transactionCount: 0,
            ledgerSum: 0,
            isReconciled: true,
          },
    [state, currentMember]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      currentMember,
      walletSummary,
      isMutating,
      pushToast,
      switchMember,
      toggleDarkMode,
      bookSession,
      cancelBooking,
      completeBooking,
      rateSession,
      publishOffer,
      addOfferSlot,
      resetDemoData,
    }),
    [
      state,
      currentMember,
      walletSummary,
      isMutating,
      pushToast,
      switchMember,
      toggleDarkMode,
      bookSession,
      cancelBooking,
      completeBooking,
      rateSession,
      publishOffer,
      addOfferSlot,
      resetDemoData,
    ]
  );

  // Loading state while Supabase Anonymous Auth or initial workspace bootstrap runs
  if (useRemoteBackend && (auth.isInitializing || isWorkspaceLoading)) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-[#F7F8FC] px-4 text-center dark:bg-[#0B0C14]">
        <div className="surface-card flex max-w-sm flex-col items-center gap-3 rounded-2xl p-8">
          <Loader2 className="h-8 w-8 animate-spin text-[#5546E8]" />
          <h1 className="text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
            Preparing Your SkillSwap Workspace
          </h1>
          <p className="text-xs leading-relaxed text-[#74778A] dark:text-[#9498B0]">
            Initializing your private anonymous session and syncing peer offers, slots, and credit ledgers from PostgreSQL...
          </p>
        </div>
      </div>
    );
  }

  // Explicit error state (never silently fall back to fake local data)
  const fatalError = auth.error ?? workspaceError;
  if (fatalError || (!auth.isTestMode && state.members.length === 0)) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-[#F7F8FC] px-4 text-center dark:bg-[#0B0C14]">
        <div className="surface-card flex max-w-md flex-col items-center gap-4 rounded-2xl border-[#FECDD3] p-8 dark:border-[#5E1D2F]">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#E11D48] dark:bg-[#3A1420] dark:text-[#FDA4AF]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
              Unable to Connect to SkillSwap Backend
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#74778A] dark:text-[#9498B0]">
              {fatalError ?? 'Workspace data could not be loaded from Supabase.'}
            </p>
          </div>
          {useRemoteBackend && (
            <button
              type="button"
              onClick={() => {
                if (auth.error) {
                  void auth.retryAuth();
                } else {
                  void loadRemoteWorkspace();
                }
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#5546E8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#4335D6] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Connection
            </button>
          )}
        </div>
      </div>
    );
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
