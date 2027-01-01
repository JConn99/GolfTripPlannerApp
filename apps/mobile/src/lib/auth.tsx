import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

type AuthContextValue = {
  session: Session | null;
  /** True until the stored session has been read on launch. */
  isLoading: boolean;
  /** True while a multi-step sign-in (guest join) is in progress; keep the user on the auth screens. */
  isBusy: boolean;
  /** Signed in anonymously (a guest). */
  isGuest: boolean;
  sendEmailCode: (email: string) => Promise<void>;
  verifyEmailCode: (email: string, code: string) => Promise<void>;
  /** Sign in anonymously and join; memberId claims a roster spot the organizer added. */
  joinAsGuest: (joinCode: string, displayName: string, memberId?: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    // Fires INITIAL_SESSION first (from storage), then every sign-in/out/refresh.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setIsLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const sendEmailCode = useCallback(async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    if (error) throw error;
  }, []);

  const verifyEmailCode = useCallback(async (email: string, code: string) => {
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'email',
    });
    if (error) throw error;
  }, []);

  const joinAsGuest = useCallback(async (joinCode: string, displayName: string, memberId?: string) => {
    setIsBusy(true);
    try {
      const { error: signInError } = await supabase.auth.signInAnonymously({
        options: { data: { full_name: displayName.trim() } },
      });
      if (signInError) throw signInError;

      const { error: joinError } = await supabase.rpc('join_tournament', {
        p_join_code: joinCode,
        p_display_name: displayName.trim(),
        ...(memberId ? { p_member_id: memberId } : {}),
      });
      if (joinError) {
        await supabase.auth.signOut();
        throw joinError;
      }
    } finally {
      setIsBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isLoading,
      isBusy,
      isGuest: session?.user.is_anonymous ?? false,
      sendEmailCode,
      verifyEmailCode,
      joinAsGuest,
      signOut,
    }),
    [session, isLoading, isBusy, sendEmailCode, verifyEmailCode, joinAsGuest, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { errorMessage } from '@repo/shared';
