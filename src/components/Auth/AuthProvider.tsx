import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { authService, type AuthService, type AuthUser } from '../../services/authService';

interface AuthContextValue {
  user: AuthUser | null;
  /** True until the first session check completes. */
  loading: boolean;
  /** True after a password-recovery link was opened; the person must set a new password. */
  recovery: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signInWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ service = authService, children }: { service?: AuthService; children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  const eventSeenRef = useRef(false);

  useEffect(() => {
    let active = true;
    eventSeenRef.current = false;

    // The listener is the source of truth; the initial read only fills in if no event has arrived yet.
    const unsubscribe = service.onAuthStateChange(({ user: next, event }) => {
      if (!active) return;
      eventSeenRef.current = true;
      setUser(next);
      if (event === 'password_recovery') setRecovery(true);
      if (event === 'signed_out') setRecovery(false);
      setLoading(false);
    });

    service
      .getUser()
      .then((initial) => {
        if (!active) return;
        if (!eventSeenRef.current) setUser(initial);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      unsubscribe(); // always release the Supabase subscription
    };
  }, [service]);

  const signIn = useCallback((email: string, password: string) => service.signIn(email, password), [service]);
  const signInWithGoogle = useCallback(() => service.signInWithGoogle(), [service]);
  const sendPasswordReset = useCallback((email: string) => service.sendPasswordReset(email), [service]);
  const updatePassword = useCallback(
    async (newPassword: string) => {
      await service.updatePassword(newPassword);
      setRecovery(false);
    },
    [service]
  );
  const signOut = useCallback(async () => {
    await service.signOut();
    setUser(null);
    setRecovery(false);
  }, [service]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, recovery, isConfigured: service.isConfigured, signIn, signInWithGoogle, sendPasswordReset, updatePassword, signOut }),
    [user, loading, recovery, service.isConfigured, signIn, signInWithGoogle, sendPasswordReset, updatePassword, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
