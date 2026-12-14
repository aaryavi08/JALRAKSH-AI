import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, Waves } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AdminAccessPanel } from '../components/Common/AdminAccessPanel';
import { useAuth } from '../components/Auth/AuthProvider';
import { AuthError } from '../services/authService';

interface SignInViewProps {
  /** Called once when the person is authenticated (after sign-in, or if already signed in). */
  onAuthenticated: () => void;
  /** Optional "continue as guest" action (`Demo / Guest Access (Hyderabad Steward)`). */
  onCancel?: () => void;
  /** Show the operator admin-token panel under the form (default false for clean gate). */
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
  `h-11 w-full rounded-lg border bg-[#0A0F18] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-60 ${
    hasError
      ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-400/40'
      : 'border-slate-800 focus:border-cyan-400 focus:ring-cyan-400/40'
  }`;

const primaryButton =
  'inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#06B6D4] px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-[#22D3EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-60';

const guestButton =
  'inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/35 bg-[#0B1622] px-4 text-sm font-medium text-cyan-300 transition-colors hover:border-cyan-400/60 hover:bg-cyan-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-60';

function Field(props: {
  id: string;
  label: string;
  rightSlot?: ReactNode;
  error?: string;
  children: (describedBy: string | undefined) => ReactNode;
}) {
  const errId = `${props.id}-error`;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={props.id} className="block text-xs font-medium text-slate-200">
          {props.label}
        </label>
        {props.rightSlot}
      </div>
      {props.children(props.error ? errId : undefined)}
      {props.error && (
        <p id={errId} className="text-xs text-rose-400">
          {props.error}
        </p>
      )}
    </div>
  );
}

export function SignInView({ onAuthenticated, onCancel, showOperatorAccess = false }: SignInViewProps) {
  const { user, loading, recovery, isConfigured, signIn, sendPasswordReset, updatePassword } = useAuth();
  const uid = useId();
  const ids = {
    email: `${uid}-email`,
    password: `${uid}-password`,
    newPassword: `${uid}-new-password`,
    confirmPassword: `${uid}-confirm-password`,
  };

  const [mode, setMode] = useState<Mode>('signin');
  const [lang, setLang] = useState<'EN' | 'HI' | 'TE'>('EN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const busyRef = useRef(false);
  const doneRef = useRef(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const notifyOnce = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onAuthenticated();
  }, [onAuthenticated]);

  useEffect(() => {
    if (!loading && user && !recovery) notifyOnce();
  }, [loading, user, recovery, notifyOnce]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors({});
    setBanner(null);
    setPassword('');
    setShowPassword(false);
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    if (busyRef.current || submitting) return;

    const trimmedEmail = email.trim();
    const nextErrors: FieldErrors = {};
    if (!trimmedEmail) nextErrors.email = 'Enter your email address.';
    else if (!EMAIL_RE.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setBanner(null);
      return;
    }

    setErrors({});
    setBanner(null);
    busyRef.current = true;
    setSubmitting(true);
    try {
      await signIn(trimmedEmail, password);
      if (mountedRef.current) {
        setPassword('');
        notifyOnce();
      }
    } catch (err) {
      if (mountedRef.current) {
        setBanner({
          kind: 'error',
          text: err instanceof AuthError ? err.message : 'Sign-in failed. Please try again.',
        });
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  };

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    if (busyRef.current || submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrors({ email: 'Enter your email address.' });
      setBanner(null);
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setErrors({ email: 'Enter a valid email address.' });
      setBanner(null);
      return;
    }

    setErrors({});
    setBanner(null);
    busyRef.current = true;
    setSubmitting(true);
    try {
      await sendPasswordReset(trimmedEmail);
      if (mountedRef.current) {
        setBanner({
          kind: 'success',
          text: 'If an account exists for that email, a password reset link has been sent.',
        });
      }
    } catch (err) {
      if (mountedRef.current) {
        setBanner({
          kind: 'error',
          text: err instanceof AuthError ? err.message : 'Could not send reset link. Try again.',
        });
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (busyRef.current || submitting) return;

    const nextErrors: FieldErrors = {};
    if (newPassword.length < MIN_NEW_PASSWORD) {
      nextErrors.newPassword = `Choose a stronger password (at least ${MIN_NEW_PASSWORD} characters).`;
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setBanner(null);
      return;
    }

    setErrors({});
    setBanner(null);
    busyRef.current = true;
    setSubmitting(true);
    try {
      await updatePassword(newPassword);
      if (mountedRef.current) {
        setNewPassword('');
        setConfirmPassword('');
        notifyOnce();
      }
    } catch (err) {
      if (mountedRef.current) {
        setBanner({
          kind: 'error',
          text: err instanceof AuthError ? err.message : 'Could not update password. Try again.',
        });
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  };

  const disabled = submitting || !isConfigured;
  const spinner = <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />;

  return (
    <div className="min-h-screen w-full bg-[#06090F] text-slate-100 flex flex-col justify-between">
      {/* Top observatory header */}
      <header className="w-full border-b border-slate-800/70 bg-[#070B12]/95 px-4 sm:px-6 py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#06B6D4] text-slate-950 shadow-sm">
              <Waves className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="truncate text-xs sm:text-sm text-slate-400">
              Safeguarding Hyderabad&apos;s urban lakes with satellite intelligence and real-time water monitoring.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5" role="group" aria-label="Language selector">
            {[
              { code: 'EN' as const, label: 'EN' },
              { code: 'HI' as const, label: 'हिन्दी' },
              { code: 'TE' as const, label: 'తెలుగు' },
            ].map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLang(item.code)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  lang === item.code
                    ? 'bg-[#06B6D4] text-slate-950 font-semibold'
                    : 'border border-slate-800 bg-[#0D131F] text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Centered Steward Access Sign-In Card */}
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[440px] space-y-5">
          <div className="rounded-2xl border border-slate-800/90 bg-[#0D131F] p-7 sm:p-8 shadow-2xl shadow-black/60 space-y-6">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                SIGNINVIEW · STEWARD ACCESS
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {recovery
                  ? 'Set a new password'
                  : mode === 'forgot'
                  ? 'Reset your password'
                  : 'Sign in to JalRaksh AI'}
              </h1>
              <p className="text-sm leading-relaxed text-slate-400">
                {recovery
                  ? 'Choose a new password for your JalRaksh AI steward account.'
                  : mode === 'forgot'
                  ? 'Enter your account email and we will send a recovery link.'
                  : 'Monitor Hyderabad urban lake spread, encroachment watchlists, and field water quality.'}
              </p>
            </div>

            {!isConfigured && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Account sign-in is not configured on this deployment. Use Demo / Guest Access below to view the dashboard.
                </span>
              </div>
            )}

            {banner && (
              <div
                role={banner.kind === 'error' ? 'alert' : 'status'}
                className={`flex items-start gap-2 rounded-lg border px-3.5 py-3 text-xs ${
                  banner.kind === 'error'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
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

            {recovery ? (
              <form onSubmit={handleUpdatePassword} noValidate className="space-y-4">
                <Field id={ids.newPassword} label="New password" error={errors.newPassword}>
                  {(describedBy) => (
                    <input
                      id={ids.newPassword}
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      disabled={submitting}
                      aria-invalid={Boolean(errors.newPassword)}
                      aria-describedby={describedBy}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className={inputClass(Boolean(errors.newPassword))}
                    />
                  )}
                </Field>
                <Field id={ids.confirmPassword} label="Confirm new password" error={errors.confirmPassword}>
                  {(describedBy) => (
                    <input
                      id={ids.confirmPassword}
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      disabled={submitting}
                      aria-invalid={Boolean(errors.confirmPassword)}
                      aria-describedby={describedBy}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={inputClass(Boolean(errors.confirmPassword))}
                    />
                  )}
                </Field>
                <button type="submit" disabled={submitting} className={primaryButton}>
                  {submitting ? (
                    <>
                      {spinner}
                      <span>Updating password…</span>
                    </>
                  ) : (
                    'Update password'
                  )}
                </button>
              </form>
            ) : mode === 'forgot' ? (
              <form onSubmit={handleForgot} noValidate className="space-y-4">
                <Field id={ids.email} label="Email Address" error={errors.email}>
                  {(describedBy) => (
                    <input
                      id={ids.email}
                      type="email"
                      autoComplete="email"
                      value={email}
                      disabled={disabled}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={describedBy}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="steward@jalraksh.org"
                      className={inputClass(Boolean(errors.email))}
                    />
                  )}
                </Field>
                <button type="submit" disabled={disabled} className={primaryButton}>
                  {submitting ? (
                    <>
                      {spinner}
                      <span>Sending reset link…</span>
                    </>
                  ) : (
                    'Send reset link'
                  )}
                </button>
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => switchMode('signin')}
                    className="text-xs font-medium text-[#22D3EE] hover:underline focus:outline-none"
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignIn} noValidate className="space-y-4">
                <Field id={ids.email} label="Email Address" error={errors.email}>
                  {(describedBy) => (
                    <input
                      id={ids.email}
                      type="email"
                      autoComplete="email"
                      value={email}
                      disabled={disabled}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={describedBy}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="steward@jalraksh.org"
                      className={inputClass(Boolean(errors.email))}
                    />
                  )}
                </Field>

                <Field
                  id={ids.password}
                  label="Password"
                  error={errors.password}
                  rightSlot={
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-[#22D3EE] hover:underline focus:outline-none disabled:opacity-60"
                    >
                      Forgot password?
                    </button>
                  }
                >
                  {(describedBy) => (
                    <div className="relative">
                      <input
                        id={ids.password}
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        disabled={disabled}
                        aria-invalid={Boolean(errors.password)}
                        aria-describedby={describedBy}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="•••••••••"
                        className={`${inputClass(Boolean(errors.password))} pr-10`}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        disabled={submitting}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-200 focus:outline-none disabled:opacity-60"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  )}
                </Field>

                <button type="submit" disabled={disabled} className={primaryButton}>
                  {submitting ? (
                    <>
                      {spinner}
                      <span>Signing in…</span>
                    </>
                  ) : (
                    'Sign In'
                  )}
                </button>

                {onCancel && (
                  <div className="border-t border-slate-800/80 pt-4">
                    <button type="button" disabled={submitting} onClick={onCancel} className={guestButton}>
                      Demo / Guest Access (Hyderabad Steward)
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>

          {showOperatorAccess && (
            <div className="space-y-2">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Operator access</h3>
              <AdminAccessPanel />
            </div>
          )}
        </div>
      </main>

      {/* Bottom dataset notice footer */}
      <footer className="w-full border-t border-slate-800/70 bg-[#070B12]/95 px-4 sm:px-6 py-2.5">
        <p className="mx-auto max-w-7xl truncate text-[11px] text-slate-500">
          Illustrative / Sample Dataset Notice: Lake extents, FTL spread percentages, NDWI, WQI, and telemetry metrics shown in this workspace are illustrative sample values for demonstration unless linked to live official sensors.
        </p>
      </footer>
    </div>
  );
}
