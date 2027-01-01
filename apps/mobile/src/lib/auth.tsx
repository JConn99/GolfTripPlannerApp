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
  /** Create an account. Resolves needsConfirmation when email confirmation is on (no session yet). */
  signUp: (name: string, email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  /** Email a reset link (it opens the web app's reset page, see apps/web/app/auth/confirm). */
  resetPassword: (email: string) => Promise<void>;
  /**
   * Guest → full account, keeping the same user (trips and roster spots carry over). Step 1 makes the user
   * permanent at once (email confirmation off); step 2 sets the password and refreshes the token.
   */
  linkGuestEmail: (email: string) => Promise<void>;
  setAccountPassword: (password: string) => Promise<void>;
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

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // The database copies full_name into the new profile's display name.
      options: { data: { full_name: name.trim() } },
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) throw error;
  }, []);

  const linkGuestEmail = useCallback(async (email: string) => {
    // updateUser (not signUp) keeps the same user id.
    const { error } = await supabase.auth.updateUser({ email: email.trim() });
    if (error) throw error;
  }, []);

  const setAccountPassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    // The old token still says is_anonymous: true until it's refreshed (this also updates isGuest).
    const { error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError) throw refreshError;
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
      signUp,
      signIn,
      resetPassword,
      linkGuestEmail,
      setAccountPassword,
      joinAsGuest,
      signOut,
    }),
    [session, isLoading, isBusy, signUp, signIn, resetPassword, linkGuestEmail, setAccountPassword, joinAsGuest, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { errorMessage } from '@repo/shared';
