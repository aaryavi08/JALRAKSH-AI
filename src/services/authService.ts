import type { Session, SupabaseClient } from '@supabase/supabase-js';

/**
 * User sign-in (Supabase Auth, email + password).
 *
 * Only the project URL and the *anon* key are used in the browser. The anon key is public by design and
 * grants nothing here because table access is locked by RLS and goes through the server. The service-role
 * key must never be given a VITE_ prefix.
 *
 * NOTE: a signed-in session identifies the person. Admin write actions are still authorised by the
 * server-side admin token (see adminAuth.ts / AdminAccessPanel).
 */

export interface AuthUser {
  id: string;
  email: string;
}
export type AuthEventKind = 'initial' | 'signed_in' | 'signed_out' | 'password_recovery' | 'other';
export interface AuthChange {
  user: AuthUser | null;
  event: AuthEventKind;
}
export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'rate_limited'
  | 'weak_password'
  | 'network'
  | 'not_configured'
  | 'unknown';

/** An error whose message is safe and friendly to show directly to the person. */
export class AuthError extends Error {
  constructor(
    message: string,
    readonly code: AuthErrorCode
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface AuthService {
  readonly isConfigured: boolean;
  getUser(): Promise<AuthUser | null>;
  /** Subscribes to session changes. Returns the unsubscribe function. */
  onAuthStateChange(callback: (change: AuthChange) => void): () => void;
  signIn(email: string, password: string): Promise<AuthUser>;
  signInWithGoogle(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  signOut(): Promise<void>;
}

interface RawAuthError {
  message?: string;
  status?: number;
  code?: string;
  name?: string;
}

/** Maps Supabase / network failures to a friendly AuthError. Raw upstream text is never shown. */
export function mapAuthError(err: unknown): AuthError {
  if (err instanceof AuthError) return err;
  const e = (err ?? {}) as RawAuthError;
  const msg = (e.message ?? '').toLowerCase();
  const code = (e.code ?? '').toLowerCase();

  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) {
    return new AuthError('Incorrect email or password.', 'invalid_credentials');
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return new AuthError('Confirm your email address before signing in.', 'email_not_confirmed');
  }
  if (e.status === 429 || code.includes('rate_limit') || msg.includes('rate limit')) {
    return new AuthError('Too many attempts. Wait a minute and try again.', 'rate_limited');
  }
  if (code === 'weak_password' || msg.includes('password should')) {
    return new AuthError('Choose a stronger password (at least 8 characters).', 'weak_password');
  }
  if (
    err instanceof TypeError ||
    e.name === 'AuthRetryableFetchError' ||
    e.status === 0 ||
    (typeof e.status === 'number' && e.status >= 500) ||
    msg.includes('failed to fetch') ||
    msg.includes('network')
  ) {
    return new AuthError('Could not reach the sign-in service. Check your connection and try again.', 'network');
  }
  return new AuthError('Sign-in failed. Please try again.', 'unknown');
}

const toUser = (session: Session | null): AuthUser | null =>
  session?.user ? { id: session.user.id, email: session.user.email ?? '' } : null;

const EVENT_MAP: Record<string, AuthEventKind> = {
  INITIAL_SESSION: 'initial',
  SIGNED_IN: 'signed_in',
  SIGNED_OUT: 'signed_out',
  PASSWORD_RECOVERY: 'password_recovery',
};

export function createSupabaseAuthService(client: SupabaseClient): AuthService {
  return {
    isConfigured: true,
    async getUser() {
      const { data } = await client.auth.getSession();
      return toUser(data.session);
    },
    onAuthStateChange(callback) {
      const { data } = client.auth.onAuthStateChange((event, session) => {
        // Keep this callback synchronous and cheap (Supabase advises against awaiting client calls inside it).
        callback({ user: toUser(session), event: EVENT_MAP[event] ?? 'other' });
      });
      return () => data.subscription.unsubscribe();
    },
    async signInWithGoogle() {
      try {
        const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
        if (error) throw error;
      } catch (err) {
        throw mapAuthError(err);
      }
    },
    async signIn(email, password) {
      try {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const user = toUser(data.session);
        if (!user) throw new AuthError('Sign-in failed. Please try again.', 'unknown');
        return user;
      } catch (err) {
        throw mapAuthError(err);
      }
    },
    async sendPasswordReset(email) {
      try {
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) throw error;
      } catch (err) {
        throw mapAuthError(err);
      }
    },
    async updatePassword(newPassword) {
      try {
        const { error } = await client.auth.updateUser({ password: newPassword });
        if (error) throw error;
      } catch (err) {
        throw mapAuthError(err);
      }
    },
    async signOut() {
      try {
        const { error } = await client.auth.signOut();
        if (error) throw error;
      } catch (err) {
        throw mapAuthError(err);
      }
    },
  };
}

const notConfigured = (): never => {
  throw new AuthError('Account sign-in is not configured on this deployment.', 'not_configured');
};

/** Used when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are absent: the app still works read-only. */
export const unconfiguredAuthService: AuthService = {
  isConfigured: false,
  getUser: async () => null,
  onAuthStateChange: () => () => {},
  signIn: async () => notConfigured(),
  signInWithGoogle: async () => notConfigured(),
  sendPasswordReset: async () => notConfigured(),
  updatePassword: async () => notConfigured(),
  signOut: async () => {},
};

/**
 * Vite inlines env variables at build time ONLY where it sees the exact expression `import.meta.env.VITE_NAME`.
 * So each variable is read with its full literal expression: no optional chaining on `import.meta.env`, no
 * bracket/dynamic keys and no aliasing of `import.meta.env`, all of which are left unreplaced (undefined) in
 * production. Where `import.meta.env` does not exist (Node / `tsx --test`) the access throws, which is caught
 * and treated as "not configured".
 */
function readEnv(): { url: string; anonKey: string } {
  try {
    return {
      url: String(import.meta.env.VITE_SUPABASE_URL ?? '').trim(),
      anonKey: String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
    };
  } catch {
    return { url: '', anonKey: '' };
  }
}

/**
 * Loads supabase-js on first use so visitors who never sign in do not download it. Every call waits for
 * the client; unsubscribing before the client has loaded cancels the pending subscription.
 */
function createLazyAuthService(url: string, anonKey: string): AuthService {
  let loaded: Promise<AuthService> | null = null;
  const load = (): Promise<AuthService> =>
    (loaded ??= import('@supabase/supabase-js').then(({ createClient }) =>
      createSupabaseAuthService(createClient(url, anonKey))
    ));
  const guard = async <T,>(fn: (svc: AuthService) => Promise<T>): Promise<T> => {
    try {
      return await fn(await load());
    } catch (err) {
      throw mapAuthError(err);
    }
  };
  return {
    isConfigured: true,
    getUser: () => load().then((svc) => svc.getUser()),
    onAuthStateChange(callback) {
      let cancelled = false;
      let unsubscribe: (() => void) | null = null;
      load()
        .then((svc) => {
          if (!cancelled) unsubscribe = svc.onAuthStateChange(callback);
        })
        .catch(() => {});
      return () => {
        cancelled = true;
        unsubscribe?.();
      };
    },
    signIn: (email, password) => guard((svc) => svc.signIn(email, password)),
    signInWithGoogle: () => guard((svc) => svc.signInWithGoogle()),
    sendPasswordReset: (email) => guard((svc) => svc.sendPasswordReset(email)),
    updatePassword: (pw) => guard((svc) => svc.updatePassword(pw)),
    signOut: () => guard((svc) => svc.signOut()),
  };
}

function buildDefaultService(): AuthService {
  const { url, anonKey } = readEnv();
  if (!url || !anonKey) return unconfiguredAuthService;
  return createLazyAuthService(url, anonKey);
}

export const authService: AuthService = buildDefaultService();
