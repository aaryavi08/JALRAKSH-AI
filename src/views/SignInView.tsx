import { AlertTriangle, CheckCircle2, Eye, EyeOff, Layers, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AdminAccessPanel } from '../components/Common/AdminAccessPanel';
import { useAuth } from '../components/Auth/AuthProvider';
import { AuthError } from '../services/authService';

interface SignInViewProps {
  /** Called once when the person is authenticated (after sign-in, or if already signed in). */
  onAuthenticated: () => void;
  /** Optional "continue as guest" action. The dashboard is public and read-only without signing in. */
  onCancel?: () => void;
  /** Show the operator admin-token panel under the form (default true). */
  showOperatorAccess?: boolean;
}

type Mode = 'signin' | 'forgot';
type Banner = { kind: 'error' | 'success'; text: string };
interface FieldErrors {
  email?: string;
  password?: string;
  newPassword?: string;
  confirmPassword?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_NEW_PASSWORD = 8;

const inputClass = (hasError: boolean) =>
  `h-10 w-full rounded-md border bg-[#090E17] px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-60 ${
    hasError
      ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-400/40'
      : 'border-slate-700 focus:border-cyan-500 focus:ring-cyan-500/40'
  }`;

const primaryButton =
  'inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-4 text-sm font-medium text-cyan-200 transition-colors hover:bg-cyan-500/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-60';

const linkButton =
  'rounded text-xs text-cyan-300 underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-60';

function Field(props: {
  id: string;
  label: string;
  error?: string;
  children: (describedBy: string | undefined) => ReactNode;
}) {
  const errId = `${props.id}-error`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={props.id} className="block text-xs font-medium text-slate-300">
        {props.label}
      </label>
      {props.children(props.error ? errId : undefined)}
      {props.error && (
        <p id={errId} className="text-xs text-rose-400">
          {props.error}
        </p>
      )}
    </div>
  );
}

export function SignInView({ onAuthenticated, onCancel, showOperatorAccess = true }: SignInViewProps) {
  const { user, loading, recovery, isConfigured, signIn, sendPasswordReset, updatePassword } = useAuth();
  const uid = useId();
  const ids = {
    email: `${uid}-email`,
    password: `${uid}-password`,
    newPassword: `${uid}-new-password`,
    confirmPassword: `${uid}-confirm-password`,
  };

  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const [busy, setBusy] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false); // synchronous guard: blocks double submits before state flushes
  const mountedRef = useRef(true);
  const redirectedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const finish = useCallback(() => {
    if (redirectedRef.current) return;
    redirectedRef.current = true;
    onAuthenticated();
  }, [onAuthenticated]);

  // Already signed in (or just signed in): leave this screen. A recovery session must still set a new password.
  useEffect(() => {
    if (!user) {
      redirectedRef.current = false;
      return;
    }
    if (!recovery && !loading) finish();
  }, [user, recovery, loading, finish]);

  const clearFieldError = (key: keyof FieldErrors) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const validateEmail = (value: string): string | undefined => {
    if (!value.trim()) return 'Enter your email address.';
    if (!EMAIL_RE.test(value.trim())) return 'Enter a valid email address.';
    return undefined;
  };

  /** Runs `task` with duplicate-submit protection and unmount-safe state updates. */
  const run = async (task: () => Promise<void>, onError?: () => void) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setBusy(true);
    setBanner(null);
    try {
      await task();
    } catch (err) {
      if (mountedRef.current) {
        setBanner({ kind: 'error', text: err instanceof AuthError ? err.message : 'Something went wrong. Please try again.' });
        onError?.();
      }
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  };

  const handleSignIn = (e: FormEvent) => {
    e.preventDefault();
    const next: FieldErrors = {
      email: validateEmail(email),
      password: password ? undefined : 'Enter your password.',
    };
    setErrors(next);
    if (next.email || next.password) {
      (next.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    void run(
      async () => {
        await signIn(email.trim(), password);
        if (mountedRef.current) setPassword('');
        finish();
      },
      () => passwordRef.current?.focus()
    );
  };

  const handleForgot = (e: FormEvent) => {
    e.preventDefault();
    const emailError = validateEmail(email);
    setErrors({ email: emailError });
    if (emailError) {
      emailRef.current?.focus();
      return;
    }
    void run(async () => {
      await sendPasswordReset(email.trim());
      // Neutral wording: never reveal whether an account exists for this address.
      if (mountedRef.current) {
        setBanner({
          kind: 'success',
          text: 'If an account exists for that address, a password reset link is on its way. Check your inbox and spam folder.',
        });
      }
    });
  };

  const handleRecovery = (e: FormEvent) => {
    e.preventDefault();
    const next: FieldErrors = {
      newPassword: newPassword.length >= MIN_NEW_PASSWORD ? undefined : `Use at least ${MIN_NEW_PASSWORD} characters.`,
      confirmPassword: confirmPassword === newPassword ? undefined : 'Passwords do not match.',
    };
    setErrors(next);
    if (next.newPassword || next.confirmPassword) {
      (next.newPassword ? newPasswordRef : confirmRef).current?.focus();
      return;
    }
    void run(async () => {
      await updatePassword(newPassword);
      if (mountedRef.current) {
        setNewPassword('');
        setConfirmPassword('');
      }
    });
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors({});
    setBanner(null);
  };

  const heading = recovery ? 'Set a new password' : mode === 'forgot' ? 'Reset your password' : 'Sign in';
  const helper = recovery
    ? 'Choose a new password for your JALRAKSH AI account.'
    : mode === 'forgot'
    ? 'Enter your account email and we will send a reset link.'
    : 'Sign in to access the Hyderabad Lake Observatory dashboard.';

  const spinner = <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />;

  return (
    <div className="mx-auto w-full max-w-md space-y-5 py-4 sm:py-8">
      <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <div className="font-display text-sm font-semibold tracking-tight text-slate-100">JALRAKSH AI</div>
            <div className="text-[11px] text-slate-400">Hyderabad Lake Observatory</div>
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-slate-100">{heading}</h2>
          <p className="text-xs leading-relaxed text-slate-400">{helper}</p>
        </div>

        {!isConfigured && (
          <div role="status" className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Account sign-in is not configured on this deployment, so the dashboard is open. Operators can unlock admin
              actions with the admin token below.
            </span>
          </div>
        )}

        {banner && (
          <div
            role={banner.kind === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-2 rounded-md border px-3.5 py-3 text-xs ${
              banner.kind === 'error'
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            {banner.kind === 'error' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{banner.text}</span>
          </div>
        )}

        {loading ? (
          <div role="status" className="flex items-center gap-2 text-xs text-slate-300">
            {spinner}
            <span>Checking your session…</span>
          </div>
        ) : recovery ? (
          <form onSubmit={handleRecovery} noValidate className="space-y-4" aria-busy={busy}>
            <Field id={ids.newPassword} label="New password" error={errors.newPassword}>
              {(describedBy) => (
                <input
                  ref={newPasswordRef}
                  id={ids.newPassword}
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  disabled={busy}
                  aria-invalid={Boolean(errors.newPassword)}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearFieldError('newPassword');
                  }}
                  className={inputClass(Boolean(errors.newPassword))}
                />
              )}
            </Field>
            <Field id={ids.confirmPassword} label="Confirm new password" error={errors.confirmPassword}>
              {(describedBy) => (
                <input
                  ref={confirmRef}
                  id={ids.confirmPassword}
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  disabled={busy}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  className={inputClass(Boolean(errors.confirmPassword))}
                />
              )}
            </Field>
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy && spinner}
              <span>{busy ? 'Updating…' : 'Update password'}</span>
            </button>
          </form>
        ) : mode === 'forgot' ? (
          <form onSubmit={handleForgot} noValidate className="space-y-4" aria-busy={busy}>
            <Field id={ids.email} label="Email address" error={errors.email}>
              {(describedBy) => (
                <input
                  ref={emailRef}
                  id={ids.email}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  disabled={busy || !isConfigured}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  className={inputClass(Boolean(errors.email))}
                />
              )}
            </Field>
            <button type="submit" disabled={busy || !isConfigured} className={primaryButton}>
              {busy && spinner}
              <span>{busy ? 'Sending…' : 'Send reset link'}</span>
            </button>
            <button type="button" onClick={() => switchMode('signin')} disabled={busy} className={linkButton}>
              Back to sign in
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignIn} noValidate className="space-y-4" aria-busy={busy}>
            <Field id={ids.email} label="Email address" error={errors.email}>
              {(describedBy) => (
                <input
                  ref={emailRef}
                  id={ids.email}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  disabled={busy || !isConfigured}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  className={inputClass(Boolean(errors.email))}
                />
              )}
            </Field>

            <Field id={ids.password} label="Password" error={errors.password}>
              {(describedBy) => (
                <div className="relative">
                  <input
                    ref={passwordRef}
                    id={ids.password}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    disabled={busy || !isConfigured}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={describedBy}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    className={`${inputClass(Boolean(errors.password))} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    aria-controls={ids.password}
                    disabled={busy || !isConfigured}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-slate-400 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-60"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              )}
            </Field>

            <button type="submit" disabled={busy || !isConfigured} className={primaryButton}>
              {busy && spinner}
              <span>{busy ? 'Signing in…' : 'Sign in'}</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={() => switchMode('forgot')} disabled={busy || !isConfigured} className={linkButton}>
                Forgot password?
              </button>
              {onCancel && (
                <button type="button" onClick={onCancel} disabled={busy} className={linkButton}>
                  Continue without signing in
                </button>
              )}
            </div>
          </form>
        )}

        {!recovery && (
          <p className="border-t border-slate-800/80 pt-3 text-[11px] leading-relaxed text-slate-500">
            Accounts are issued by the JALRAKSH team; there is no public sign-up. Signing in identifies you. Editing records still
            requires the operator admin token.
          </p>
        )}
      </div>

      {showOperatorAccess && (
        <div className="space-y-2">
          <h3 className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Operator access</h3>
          <AdminAccessPanel />
        </div>
      )}
    </div>
  );
}
