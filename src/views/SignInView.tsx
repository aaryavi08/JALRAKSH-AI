import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, Waves } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AdminAccessPanel } from '../components/Common/AdminAccessPanel';
import { useAuth } from '../components/Auth/AuthProvider';
import { AuthError } from '../services/authService';

interface SignInViewProps {
  onAuthenticated: () => void;
  onCancel?: () => void;
  showOperatorAccess?: boolean;
}

type Mode = 'signin' | 'forgot';
type Lang = 'EN' | 'HI' | 'TE';
type Banner = { kind: 'error' | 'success'; text: string };
interface FieldErrors {
  email?: string;
  password?: string;
  newPassword?: string;
  confirmPassword?: string;
}

const COPY: Record<
  Lang,
  {
    tagline: string;
    eyebrow: string;
    titleSignIn: string;
    subSignIn: string;
    aiDisclaimer: string;
    titleForgot: string;
    subForgot: string;
    titleRecovery: string;
    subRecovery: string;
    emailLabel: string;
    passwordLabel: string;
    rememberSession: string;
    forgotPassword: string;
    signInBtn: string;
    signingInBtn: string;
    guestBtn: string;
    sendResetBtn: string;
    sendingResetBtn: string;
    backToSignIn: string;
    newPassLabel: string;
    confirmPassLabel: string;
    updatePassBtn: string;
    updatingPassBtn: string;
    footerNotice: string;
  }
> = {
  EN: {
    tagline: 'AI-powered urban lake observatory simulation for Hyderabad with generated map layers and telemetry.',
    eyebrow: 'SIGNINVIEW · STEWARD ACCESS',
    titleSignIn: 'Sign in to JalRaksh AI',
    subSignIn: 'Explore AI-generated lake spread simulations, encroachment watchlists, map layers, and water telemetry.',
    aiDisclaimer: 'AI-Generated Prototype Notice: All maps, boundaries, water quality metrics, and alerts are AI-generated / simulated for demonstration.',
    titleForgot: 'Reset your password',
    subForgot: 'Enter your account email and we will send a recovery link.',
    titleRecovery: 'Set a new password',
    subRecovery: 'Choose a new password for your JalRaksh AI steward account.',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    rememberSession: 'Remember this session',
    forgotPassword: 'Forgot password?',
    signInBtn: 'Sign In',
    signingInBtn: 'Signing in…',
    guestBtn: 'Demo / Guest Access (Hyderabad Steward)',
    sendResetBtn: 'Send reset link',
    sendingResetBtn: 'Sending reset link…',
    backToSignIn: 'Back to Sign In',
    newPassLabel: 'New password',
    confirmPassLabel: 'Confirm new password',
    updatePassBtn: 'Update password',
    updatingPassBtn: 'Updating password…',
    footerNotice:
      'AI-Generated Data & Maps Notice: All maps, lake boundaries, FTL spread percentages, NDWI, WQI, and telemetry metrics in this workspace are AI-generated / simulated for demonstration purposes.',
  },
  HI: {
    tagline: 'एआई-जनरेटेड मैप लेयर्स और टेलीमेट्री के साथ हैदराबाद शहरी झील वेधशाला सिमुलेशन।',
    eyebrow: 'स्टीवर्ड एक्सेस · जलरक्ष एआई',
    titleSignIn: 'JalRaksh AI में साइन इन करें',
    subSignIn: 'एआई-जनरेटेड झील फैलाव सिमुलेशन, अतिक्रमण निगरानी सूची, मैप लेयर्स और जल टेलीमेट्री देखें।',
    aiDisclaimer: 'एआई-जनरेटेड प्रोटोटाइप सूचना: सभी नक्शे, सीमाएं, जल गुणवत्ता डेटा और अलर्ट प्रदर्शन के लिए एआई-जनरेटेड / सिम्युलेटेड हैं।',
    titleForgot: 'अपना पासवर्ड रीसेट करें',
    subForgot: 'अपना खाता ईमेल दर्ज करें और हम आपको रिकवरी लिंक भेजेंगे।',
    titleRecovery: 'नया पासवर्ड सेट करें',
    subRecovery: 'अपने JalRaksh AI स्टीवर्ड खाते के लिए नया पासवर्ड चुनें।',
    emailLabel: 'ईमेल पता',
    passwordLabel: 'पासवर्ड',
    rememberSession: 'इस सत्र को याद रखें',
    forgotPassword: 'पासवर्ड भूल गए?',
    signInBtn: 'साइन इन करें',
    signingInBtn: 'साइन इन हो रहा है…',
    guestBtn: 'डेमो / अतिथि प्रवेश (हैदराबाद स्टीवर्ड)',
    sendResetBtn: 'रीसेट लिंक भेजें',
    sendingResetBtn: 'रीसेट लिंक भेजा जा रहा है…',
    backToSignIn: 'साइन इन पर वापस जाएं',
    newPassLabel: 'नया पासवर्ड',
    confirmPassLabel: 'नए पासवर्ड की पुष्टि करें',
    updatePassBtn: 'पासवर्ड अपडेट करें',
    updatingPassBtn: 'पासवर्ड अपडेट हो रहा है…',
    footerNotice:
      'एआई-जनरेटेड डेटा और मैप सूचना: इस कार्यक्षेत्र के सभी नक्शे, झील सीमाएं, FTL प्रतिशत, NDWI, WQI और टेलीमेट्री मान प्रदर्शन के लिए एआई-जनरेटेड / सिम्युलेटेड हैं।',
  },
  TE: {
    tagline: 'AI-రూపొందించిన మ్యాప్ లేయర్లు మరియు టెలిమెట్రీతో హైదరాబాద్ పట్టణ సరస్సుల సిమ్యులేషన్.',
    eyebrow: 'స్టీవార్డ్ యాక్సెస్ · జల్‌రక్ష్ AI',
    titleSignIn: 'JalRaksh AI లో సైన్ ఇన్ చేయండి',
    subSignIn: 'AI-రూపొందించిన సరస్సు విస్తీర్ణ సిమ్యులేషన్లు, ఆక్రమణ జాబితాలు, మ్యాప్‌లు మరియు నీటి టెలిమెట్రీని చూడండి.',
    aiDisclaimer: 'AI-రూపొందించిన ప్రోటోటైప్ గమనిక: మ్యాప్‌లు, సరిహద్దులు, నీటి నాణ్యత డేటా మరియు అలర్ట్‌లు ప్రదర్శన కోసం AI ద్వారా రూపొందించబడినవి / సిమ్యులేటెడ్.',
    titleForgot: 'మీ పాస్‌వర్డ్‌ను రీసెట్ చేయండి',
    subForgot: 'మీ ఖాతా ఇమెయిల్ నమోదు చేయండి, మేము రికవరీ లింక్ పంపుతాము.',
    titleRecovery: 'కొత్త పాస్‌వర్డ్ సెట్ చేయండి',
    subRecovery: 'మీ JalRaksh AI స్టీవార్డ్ ఖాతా కోసం కొత్త పాస్‌వర్డ్‌ను ఎంచుకోండి.',
    emailLabel: 'ఇమెయిల్ చిరునామా',
    passwordLabel: 'పాస్‌వర్డ్',
    rememberSession: 'ఈ సెషన్‌ను గుర్తుంచుకోండి',
    forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    signInBtn: 'సైన్ ఇన్ చేయండి',
    signingInBtn: 'సైన్ ఇన్ అవుతోంది…',
    guestBtn: 'డెమో / గెస్ట్ యాక్సెస్ (హైదరాబాద్ స్టీవార్డ్)',
    sendResetBtn: 'రీసెట్ లింక్ పంపండి',
    sendingResetBtn: 'రీసెట్ లింక్ పంపబడుతోంది…',
    backToSignIn: 'సైన్ ఇన్‌కు తిరిగి వెళ్ళండి',
    newPassLabel: 'కొత్త పాస్‌వర్డ్',
    confirmPassLabel: 'కొత్త పాస్‌వర్డ్‌ను నిర్ధారించండి',
    updatePassBtn: 'పాస్‌వర్డ్ అప్‌డేట్ చేయండి',
    updatingPassBtn: 'పాస్‌వర్డ్ అప్‌డేట్ అవుతోంది…',
    footerNotice:
      'AI-రూపొందించిన డేటా & మ్యాప్ గమనిక: ఈ వర్క్‌స్పేస్‌లోని అన్ని మ్యాప్‌లు, సరస్సు సరిహద్దులు, FTL శాతాలు, NDWI, WQI మరియు టెలిమెట్రీ విలువలు ప్రదర్శన కోసం AI ద్వారా రూపొందించబడినవి / సిమ్యులేటెడ్.',
  },
};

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
    remember: `${uid}-remember`,
  };

  const [mode, setMode] = useState<Mode>('signin');
  const [lang, setLang] = useState<Lang>('EN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const t = COPY[lang];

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
            <p className="truncate text-xs sm:text-sm text-slate-400">{t.tagline}</p>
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
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">{t.eyebrow}</p>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {recovery ? t.titleRecovery : mode === 'forgot' ? t.titleForgot : t.titleSignIn}
              </h1>
              <p className="text-sm leading-relaxed text-slate-400">
                {recovery ? t.subRecovery : mode === 'forgot' ? t.subForgot : t.subSignIn}
              </p>
              {mode === 'signin' && !recovery && (
                <p className="rounded-md border border-cyan-500/20 bg-cyan-500/5 px-2.5 py-1.5 text-[11px] text-cyan-200/90">
                  {t.aiDisclaimer}
                </p>
              )}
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
                <Field id={ids.newPassword} label={t.newPassLabel} error={errors.newPassword}>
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
                <Field id={ids.confirmPassword} label={t.confirmPassLabel} error={errors.confirmPassword}>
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
                      <span>{t.updatingPassBtn}</span>
                    </>
                  ) : (
                    t.updatePassBtn
                  )}
                </button>
              </form>
            ) : mode === 'forgot' ? (
              <form onSubmit={handleForgot} noValidate className="space-y-4">
                <Field id={ids.email} label={t.emailLabel} error={errors.email}>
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
                      <span>{t.sendingResetBtn}</span>
                    </>
                  ) : (
                    t.sendResetBtn
                  )}
                </button>
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => switchMode('signin')}
                    className="text-xs font-medium text-[#22D3EE] hover:underline focus:outline-none"
                  >
                    {t.backToSignIn}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignIn} noValidate className="space-y-4">
                <Field id={ids.email} label={t.emailLabel} error={errors.email}>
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

                <Field id={ids.password} label={t.passwordLabel} error={errors.password}>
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

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label htmlFor={ids.remember} className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                    <input
                      id={ids.remember}
                      type="checkbox"
                      checked={rememberSession}
                      onChange={(e) => setRememberSession(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-700 bg-[#0A0F18] accent-[#06B6D4]"
                    />
                    <span>{t.rememberSession}</span>
                  </label>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-medium text-[#22D3EE] hover:underline focus:outline-none disabled:opacity-60"
                  >
                    {t.forgotPassword}
                  </button>
                </div>

                <button type="submit" disabled={disabled} className={primaryButton}>
                  {submitting ? (
                    <>
                      {spinner}
                      <span>{t.signingInBtn}</span>
                    </>
                  ) : (
                    t.signInBtn
                  )}
                </button>

                {onCancel && (
                  <div className="border-t border-slate-800/80 pt-4">
                    <button type="button" disabled={submitting} onClick={onCancel} className={guestButton}>
                      {t.guestBtn}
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
        <p className="mx-auto max-w-7xl truncate text-[11px] text-slate-500">{t.footerNotice}</p>
      </footer>
    </div>
  );
}
