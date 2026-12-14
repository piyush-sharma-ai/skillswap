import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

export interface AuthState {
  user: User | null;
  session: Session | null;
  isInitializing: boolean;
  error: string | null;
  isTestMode: boolean;
  retryAuth: () => Promise<void>;
}

const isVitestMode = import.meta.env.MODE === 'test';
const shouldUseRemoteAuth = isSupabaseConfigured && !isVitestMode;

export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(shouldUseRemoteAuth);
  const [error, setError] = useState<string | null>(() =>
    !isSupabaseConfigured && !isVitestMode
      ? 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.'
      : null
  );

  const initializeAuth = useCallback(async () => {
    if (!shouldUseRemoteAuth) {
      setIsInitializing(false);
      if (!isSupabaseConfigured && !isVitestMode) {
        setError(
          'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.'
        );
      }
      return;
    }

    setIsInitializing(true);
    setError(null);

    try {
      const supabase = getSupabaseClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (sessionData.session) {
        setSession(sessionData.session);
        setIsInitializing(false);
        return;
      }

      const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
      if (anonError) {
        throw anonError;
      }

      setSession(anonData.session);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to initialize anonymous Supabase session.';
      setError(msg);
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    if (!shouldUseRemoteAuth) {
      return;
    }

    let active = true;
    const supabase = getSupabaseClient();

    void initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [initializeAuth]);

  return {
    user: session?.user ?? null,
    session,
    isInitializing,
    error,
    isTestMode: isVitestMode,
    retryAuth: initializeAuth,
  };
}
