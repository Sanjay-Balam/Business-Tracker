import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';
import { api, errorMessage } from './api';
import { queryClient } from './query-client';
import { supabase } from './supabase';

/** Plain-language messages for the Supabase Auth errors users actually hit. */
export function authErrorMessage(error: { code?: string; message: string }) {
  switch (error.code) {
    case 'invalid_credentials':
      return 'Email or password is incorrect.';
    case 'user_already_exists':
    case 'email_exists':
      return 'An account with this email already exists. Sign in instead.';
    case 'otp_expired':
      return 'That code is wrong or has expired. Request a new one.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'weak_password':
      return 'Choose a stronger password.';
    case 'same_password':
      return 'Choose a password different from your old one.';
    default:
      return error.message;
  }
}

/** After sign-up: upload the logo picked during onboarding. A failure must not block entering the app. */
export async function uploadSignUpLogo(logoUri?: string) {
  if (!logoUri) return;
  try {
    await api.uploadLogo(logoUri);
  } catch (error) {
    Alert.alert('Your account is ready', `Your logo didn't upload (${errorMessage(error)}). You can add it from Profile.`);
  }
}

type AuthState = {
  session: Session | null;
  /** The stored session has been read (true once, at start-up). */
  ready: boolean;
  /** Decides which screens are reachable: auth screens when false, the app when true. */
  signedIn: boolean;
  /**
   * Keeps the user on the auth screens after a code is verified, while the logo uploads
   * or a new password is chosen. Release it to enter the app.
   */
  setHold: (hold: boolean) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      // Never show one account's cached data to the next account.
      if (event === 'SIGNED_OUT') queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext value={{ session, ready, signedIn: !!session && !hold, setHold }}>{children}</AuthContext>;
}

export function useAuth() {
  const auth = use(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
