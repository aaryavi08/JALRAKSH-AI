import { LogIn, LogOut } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useLanguage } from '../../context/LanguageContext';

export function AccountControl({ onSignIn }: { onSignIn: () => void }) {
  const { user, loading, signOut } = useAuth();
  const { lang } = useLanguage();
  if (loading) return null;
  const signInText = lang === 'HI' ? 'साइन इन' : lang === 'TE' ? 'సైన్ ఇన్' : 'Sign in';
  const signOutText = lang === 'HI' ? 'साइन आउट' : lang === 'TE' ? 'సైన్ అवुट्' : 'Sign out';
  if (!user) { return (<button type="button" onClick={onSignIn} className="inline-flex items-center gap-2 h-9 px-3 rounded-md border border-slate-700/80 bg-[#0E1520] text-xs font-medium text-slate-200 hover:border-cyan-500/40 transition-colors whitespace-nowrap shrink-0"><LogIn className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">{signInText}</span><span className="sr-only sm:hidden">{signInText}</span></button>); }
  return (<div className="flex items-center gap-2 shrink-0"><span className="hidden xl:inline max-w-[160px] truncate font-mono text-[11px] text-slate-400" title={user.email}>{user.email}</span><button type="button" onClick={() => void signOut().catch(() => {})} aria-label={signOutText} className="inline-flex items-center gap-2 h-9 px-3 rounded-md border border-slate-700/80 bg-[#0E1520] text-xs font-medium text-slate-200 hover:border-cyan-500/40 transition-colors whitespace-nowrap"><LogOut className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">{signOutText}</span></button></div>);
}
