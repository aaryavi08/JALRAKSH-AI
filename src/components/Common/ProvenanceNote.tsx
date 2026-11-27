import { CheckCircle2, Info, Satellite, AlertCircle } from 'lucide-react';

export function StatusText({
  tone,
  label,
}: {
  tone: 'verified' | 'satellite' | 'caution' | 'critical' | 'unavailable';
  label: string;
}) {
  const styles = {
    verified: 'text-emerald-400',
    satellite: 'text-cyan-300',
    caution: 'text-amber-300',
    critical: 'text-rose-400',
    unavailable: 'text-slate-400',
  }[tone];

  const Icon =
    tone === 'verified'
      ? CheckCircle2
      : tone === 'satellite'
      ? Satellite
      : tone === 'caution' || tone === 'critical'
      ? AlertCircle
      : Info;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${styles}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-800/80">
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-100">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-400 max-w-3xl">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
