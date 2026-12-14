import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, Waves } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AdminAccessPanel } from '../components/Common/AdminAccessPanel';
import { useAuth } from '../components/Auth/AuthProvider';
import { AuthError } from '../services/authService';
import { useLanguage, type AppLang } from '../context/LanguageContext';

interface SignInViewProps {
  /** Called once when the person is authenticated (after sign-in, or if already signed in). */
  onAuthenticated: () => void;
  /** Optional "continue as guest" action (`Demo / Guest Access (Hyderabad Steward)`). */
  onCancel?: () => void;
  /** Show the operator admin-token panel under the form (default false for clean gate). */
  showOperatorAccess?: boolean;
}

type Mode = 'signin' | 'forgot';
type Lang = AppLang;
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
    titleForgot: string;
    subForgot: string;
    titleRecovery: string;
    subRecovery: string;
    notConfiguredNotice: string;
    emailLabel: string;
    passwordLabel: string;
    rememberSession: string;
    forgotPassword: string;
    signInBtn: string;
    signingInBtn: string;
    googleBtn: string;
    signingGoogleBtn: string;
    guestBtn: string;
    sendResetBtn: string;
    sendingResetBtn: string;
    backToSignIn: string;
    newPassLabel: string;
    newPassPlaceholder: string;
    confirmPassLabel: string;
    updatePassBtn: string;
    updatingPassBtn: string;
    operatorAccessTitle: string;
    footerNotice: string;
  }
> = {
  EN: {
    tagline: "Safeguarding Hyderabad's urban lakes with satellite intelligence and real-time water monitoring.",
    eyebrow: 'SIGNINVIEW · STEWARD ACCESS',
    titleSignIn: 'Sign in to JalRaksh AI',
    subSignIn: 'Monitor Hyderabad urban lake spread, encroachment watchlists, and field water quality.',
    titleForgot: 'Reset your password',
    subForgot: 'Enter your account email and we will send a recovery link.',
    titleRecovery: 'Set a new password',
    subRecovery: 'Choose a new password for your JalRaksh AI steward account.',
    notConfiguredNotice:
      'Account sign-in is not configured on this deployment. Use Demo / Guest Access below to view the dashboard.',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    rememberSession: 'Remember this session',
    forgotPassword: 'Forgot password?',
    signInBtn: 'Sign In',
    signingInBtn: 'Signing in…',
    googleBtn: 'Continue with Google',
    signingGoogleBtn: 'Redirecting to Google…',
    guestBtn: 'Demo / Guest Access (Hyderabad Steward)',
    sendResetBtn: 'Send reset link',
    sendingResetBtn: 'Sending reset link…',
    backToSignIn: 'Back to Sign In',
    newPassLabel: 'New password',
    newPassPlaceholder: 'At least 8 characters',
    confirmPassLabel: 'Confirm new password',
    updatePassBtn: 'Update password',
    updatingPassBtn: 'Updating password…',
    operatorAccessTitle: 'Operator access',
    footerNotice:
      'Hyderabad Lake Observatory Workspace · Lake extents, FTL spread, NDWI, WQI, and boundary telemetry.',
  },
  HI: {
    tagline: 'उपग्रह बुद्धिमत्ता और वास्तविक समय जल निगरानी के साथ हैदराबाद की शहरी झीलों की सुरक्षा।',
    eyebrow: 'स्टीवर्ड एक्सेस · जलरक्ष एआई',
    titleSignIn: 'JalRaksh AI में साइन इन करें',
    subSignIn: 'हैदराबाद की शहरी झीलों के फैलाव, अतिक्रमण निगरानी सूची और जल गुणवत्ता की निगरानी करें।',
    titleForgot: 'अपना पासवर्ड रीसेट करें',
    subForgot: 'अपना खाता ईमेल दर्ज करें और हम आपको रिकवरी लिंक भेजेंगे।',
    titleRecovery: 'नया पासवर्ड सेट करें',
    subRecovery: 'अपने JalRaksh AI स्टीवर्ड खाते के लिए नया पासवर्ड चुनें।',
    notConfiguredNotice:
      'इस डिप्लॉयमेंट पर खाता साइन-इन कॉन्फ़िगर नहीं है। डैशबोर्ड देखने के लिए नीचे डेमो / अतिथि प्रवेश का उपयोग करें।',
    emailLabel: 'ईमेल पता',
    passwordLabel: 'पासवर्ड',
    rememberSession: 'इस सत्र को याद रखें',
    forgotPassword: 'पासवर्ड भूल गए?',
    signInBtn: 'साइन इन करें',
    signingInBtn: 'साइन इन हो रहा है…',
    googleBtn: 'Google से जारी रखें',
    signingGoogleBtn: 'Google पर रीडायरेक्ट किया जा रहा है…',
    guestBtn: 'डेमो / अतिथि प्रवेश (हैदराबाद स्टीवर्ड)',
    sendResetBtn: 'रीसेट लिंक भेजें',
    sendingResetBtn: 'रीसेट लिंक भेजा जा रहा है…',
    backToSignIn: 'साइन इन पर वापस जाएं',
    newPassLabel: 'नया पासवर्ड',
    newPassPlaceholder: 'कम से कम 8 अक्षर',
    confirmPassLabel: 'नए पासवर्ड की पुष्टि करें',
    updatePassBtn: 'पासवर्ड अपडेट करें',
    updatingPassBtn: 'पासवर्ड अपडेट हो रहा है…',
    operatorAccessTitle: 'ऑपरेटर एक्सेस',
    footerNotice:
      'हैदराबाद झील वेधशाला कार्यक्षेत्र · झील क्षेत्र, FTL फैलाव, NDWI, WQI और सीमा टेलीमेट्री।',
  },
  TE: {
    tagline: 'ఉపగ్రహ మేధస్సు మరియు రియల్-టైమ్ నీటి పర్యవేక్షణతో హైదరాబాద్ పట్టణ సరస్సుల సంరక్షణ.',
    eyebrow: 'స్టీవార్డ్ యాక్సెస్ · జల్‌రక్ష్ AI',
    titleSignIn: 'JalRaksh AI లో సైన్ ఇన్ చేయండి',
    subSignIn: 'హైదరాబాద్ పట్టణ సరస్సుల విస్తీర్ణం, ఆక్రమణల జాబితాలు మరియు నీటి నాణ్యతను పర్యవేక్షించండి.',
    titleForgot: 'మీ పాస్‌వర్డ్‌ను రీసెట్ చేయండి',
    subForgot: 'మీ ఖాతా ఇమెయిల్ నమోదు చేయండి, మేము రికవరీ లింక్ పంపుతాము.',
    titleRecovery: 'కొత్త పాస్‌వర్డ్ సెట్ చేయండి',
    subRecovery: 'మీ JalRaksh AI స్టీవార్డ్ ఖాతా కోసం కొత్త పాస్‌వర్డ్‌ను ఎంచుకోండి.',
    notConfiguredNotice:
      'ఈ డిప్లాయ్‌మెంట్‌లో ఖాతా సైన్-ఇన్ కాన్ఫిగర్ చేయబడలేదు. డ్యాష్‌బోర్డ్ చూడటానికి క్రింద డెమో / గెస్ట్ యాక్సెస్ ఉపయోగించండి.',
    emailLabel: 'ఇమెయిల్ చిరునామా',
    passwordLabel: 'పాస్‌వర్డ్',
    rememberSession: 'ఈ సెషన్‌ను గుర్తుంచుకోండి',
    forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    signInBtn: 'సైన్ ఇన్ చేయండి',
    signingInBtn: 'సైన్ ఇన్ అవుతోంది…',
    googleBtn: 'Google తో కొనసాగించండి',
    signingGoogleBtn: 'Google కు దారి మళ్లించబడుతోంది…',
    guestBtn: 'డెమో / గెస్ట్ యాక్సెస్ (హైదరాబాద్ స్టీవార్డ్)',
    sendResetBtn: 'రీసెట్ లింక్ పంపండి',
    sendingResetBtn: 'రీసెట్ లింక్ పంపబడుతోంది…',
    backToSignIn: 'సైన్ ఇన్‌కు తిరిగి వెళ్ళండి',
    newPassLabel: 'కొత్త పాస్‌వర్డ్',
    newPassPlaceholder: 'కనీసం 8 అక్షరాలు',
    confirmPassLabel: 'కొత్త పాస్‌వర్డ్‌ను నిర్ధారించండి',
    updatePassBtn: 'పాస్‌వర్డ్ అప్‌డేట్ చేయండి',
    updatingPassBtn: 'పాస్‌వర్డ్ అప్‌డేట్ అవుతోంది…',
    operatorAccessTitle: 'ఆపరేటర్ యాక్సెస్',
    footerNotice:
      'హైదరాబాద్ సరస్సుల అబ్జర్వేటరీ వర్క్‌స్పేస్ · సరస్సు విస్తీర్ణం, FTL వ్యాప్తి, NDWI, WQI మరియు బౌండరీ టెలిమెట్రీ.',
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

const googleButton =
  'inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-slate-700 bg-[#0A0F18] px-4 text-sm font-medium text-slate-100 transition-colors hover:border-slate-600 hover:bg-slate-800/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-60';

const guestButton =
  'inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/35 bg-[#0B1622] px-4 text-sm font-medium text-cyan-300 transition-colors hover:border-cyan-400/60 hover:bg-cyan-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-60';

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-.11 2.77-.9 3.63l2.95 2.29c1.72-1.59 2.97-3.93 2.97-8.16z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-2.95-2.29c-1.08.72-2.45 1.16-4.98 1.16-3.82 0-7.06-2.58-8.21-6.05l-3.05 2.36C3.71 21.18 7.54 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M3.79 13.91c-.29-.87-.46-1.8-.46-2.76s.17-1.89.46-2.76L.74 6.03C.27 7.67 0 9.39 0 11.15s.27 3.48.74 5.12l3.05-2.36z"
      />
      <path
        fill="#EA4335"
        d="M12 4.46c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.07 15.23 0 12 0 7.54 0 3.71 2.82.74 6.97l3.05 2.36C4.94 7.04 8.18 4.46 12 4.46z"
      />
    </svg>
  );
}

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
  const { user, loading, recovery, isConfigured, signIn, signInWithGoogle, sendPasswordReset, updatePassword } = useAuth();
  const uid = useId();
  const ids = {
    email: `${uid}-email`,
    password: `${uid}-password`,
    newPassword: `${uid}-new-password`,
    confirmPassword: `${uid}-confirm-password`,
    remember: `${uid}-remember`,
  };

  const [mode, setMode] = useState<Mode>('signin');
  const { lang, setLang } = useLanguage();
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

  const handleGoogleSignIn = async () => {
    if (busyRef.current || submitting) return;
    setErrors({});
    setBanner(null);
    busyRef.current = true;
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      if (mountedRef.current) {
        setBanner({
          kind: 'error',
          text: err instanceof AuthError ? err.message : 'Google sign-in failed. Please try again.',
        });
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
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
  const googleDisabled = submitting || !isConfigured;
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
            </div>

            {!isConfigured && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.notConfiguredNotice}</span>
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
                      placeholder={t.newPassPlaceholder}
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

                <button type="button" disabled={googleDisabled} onClick={handleGoogleSignIn} className={googleButton}>
                  {submitting ? (
                    <>
                      {spinner}
                      <span>{t.signingGoogleBtn}</span>
                    </>
                  ) : (
                    <>
                      <GoogleMark />
                      <span>{t.googleBtn}</span>
                    </>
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
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                {t.operatorAccessTitle}
              </h3>
              <AdminAccessPanel />
            </div>
          )}
        </div>
      </main>

      {/* Bottom status footer */}
      <footer className="w-full border-t border-slate-800/70 bg-[#070B12]/95 px-4 sm:px-6 py-2.5">
        <p className="mx-auto max-w-7xl truncate text-[11px] text-slate-500">{t.footerNotice}</p>
      </footer>
    </div>
  );
}
