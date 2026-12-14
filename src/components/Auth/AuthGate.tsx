import { useState, type ReactNode } from 'react';
import { SignInView } from '../../views/SignInView';
import { useAuth } from './AuthProvider';

const noop = () => {};

/**
 * Shows the sign-in screen until the person is authenticated (or chooses Demo / Guest Access),
 * then renders the dashboard.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, recovery, isConfigured } = useAuth();
  const [guestAllowed, setGuestAllowed] = useState(false);

  if (!isConfigured || guestAllowed) return <>{children}</>;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070B12] flex items-center justify-center p-6">
        <div role="status" className="rounded-lg border border-slate-800 bg-[#0E1520] px-6 py-5 text-sm text-slate-300">
          Checking your session…
        </div>
      </div>
    );
  }

  if (!user || recovery) {
    return (
      <SignInView
        onAuthenticated={noop}
        onCancel={recovery ? undefined : () => setGuestAllowed(true)}
        showOperatorAccess={false}
      />
    );
  }

  return <>{children}</>;
}
