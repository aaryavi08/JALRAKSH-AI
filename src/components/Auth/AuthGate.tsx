import type { ReactNode } from 'react';
import { SignInView } from '../../views/SignInView';
import { useAuth } from './AuthProvider';

const noop = () => {};

/**
 * Shows the sign-in screen until the person is authenticated, then renders the dashboard.
 *
 * This is a UX gate only: the data API itself is not protected by it.
 *
 * Fail-open: if Supabase sign-in is not configured for this build (missing VITE_SUPABASE_* variables) the
 * gate steps aside, so a misconfigured deployment shows the dashboard instead of an unusable login form.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, recovery, isConfigured } = useAuth();

  if (!isConfigured) return <>{children}</>;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070B12] flex items-center justify-center p-6">
        <div role="status" className="rounded-lg border border-slate-800 bg-[#0E1520] px-6 py-5 text-sm text-slate-300">
          Checking your session…
        </div>
      </div>
    );
  }

  // A password-recovery session counts as signed in, but must finish setting a new password first.
  if (!user || recovery) {
    return (
      <div className="min-h-screen bg-[#070B12] text-slate-100 flex items-center justify-center p-4">
        <SignInView onAuthenticated={noop} showOperatorAccess={false} />
      </div>
    );
  }

  return <>{children}</>;
}
