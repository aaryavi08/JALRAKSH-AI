import { Lock, Unlock } from 'lucide-react';
import { useState } from 'react';
import { clearAdminToken, setAdminToken, useHasAdminToken } from '../../services/adminAuth';
import { api } from '../../services/api';

/**
 * Lets the operator unlock admin actions (log evidence, change verification, upload official FTL
 * boundaries). The token is checked by the server; it is not stored in the app code.
 */
export function AdminAccessPanel() {
  const unlocked = useHasAdminToken();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.verifyAdminToken(value.trim());
      setAdminToken(value.trim());
      setValue('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify the admin token');
    } finally {
      setBusy(false);
    }
  };

  if (unlocked) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-2 text-emerald-300">
          <Unlock className="h-3.5 w-3.5" /> Admin mode unlocked for this browser tab
        </span>
        <button
          type="button"
          onClick={clearAdminToken}
          className="rounded border border-slate-700 px-2.5 py-1 text-slate-200 hover:border-cyan-500/40"
        >
          Lock
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={unlock}
      className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-[#0E1520] px-4 py-3 text-xs sm:flex-row sm:items-center"
    >
      <span className="inline-flex shrink-0 items-center gap-2 text-slate-300">
        <Lock className="h-3.5 w-3.5 text-slate-400" /> Read-only. Enter the admin token to log evidence, verify records or upload official FTL boundaries.
      </span>
      <div className="flex flex-1 items-center gap-2 sm:justify-end">
        <input
          type="password"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Admin token"
          aria-label="Admin token"
          className="h-8 w-full max-w-[16rem] rounded border border-slate-700 bg-[#090E17] px-2.5 text-xs text-slate-200"
        />
        <button
          type="submit"
          disabled={busy || value.trim().length === 0}
          className="h-8 rounded border border-cyan-500/40 bg-cyan-500/15 px-3 font-medium text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
        >
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </div>
      {error && <span className="text-rose-400 sm:basis-full">{error}</span>}
    </form>
  );
}
