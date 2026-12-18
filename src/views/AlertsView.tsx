import { BulletText } from '../components/Common/BulletText';
import { RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CitationBadge, SectionHeader, StatusText } from '../components/Common/ProvenanceNote';
import type {
  AlertCategory,
  EnvironmentalAlert,
  LakeRecord,
  NavSection,
  VerificationStatus,
} from '../types/jalraksh';

interface AlertsViewProps {
  alerts: EnvironmentalAlert[];
  lastRefreshedAt: string;
  lakes: LakeRecord[];
  onRefresh: () => Promise<void>;
  onSelectLake: (lakeId: string) => void;
  onNavigate: (section: NavSection) => void;
}

const CATEGORIES: AlertCategory[] = [
  'Water spread reduction',
  'Potential encroachment',
  'New construction',
  'Vegetation loss',
  'Significant shoreline changes',
  'Land-use changes',
  'Environmental conservation updates',
];

const VERIFICATION_STATES: VerificationStatus[] = [
  'Unverified Observation',
  'Under Technical Review',
  'Officially Documented',
  'Verified',
];

export function AlertsView({
  alerts,
  lastRefreshedAt,
  lakes,
  onRefresh,
  onSelectLake,
  onNavigate,
}: AlertsViewProps) {
  const [lakeFilter, setLakeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (lakeFilter !== 'all' && a.lakeId !== lakeFilter) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && a.verificationStatus !== statusFilter) return false;
      if (fromDate && a.detectionDate < fromDate) return false;
      return true;
    });
  }, [alerts, lakeFilter, categoryFilter, statusFilter, fromDate]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Environmental Alerts"
        subtitle={`Lake monitoring notices recorded for Hyderabad. Records without a source link are marked "Needs citation" and are not verified. No automated detection runs yet (records last changed: ${new Date(
          lastRefreshedAt
        ).toLocaleString()}).`}
        action={
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#0E1520] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Reload Records</span>
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          value={lakeFilter}
          onChange={(e) => setLakeFilter(e.target.value)}
          aria-label="Filter alerts by lake"
          className="h-9 rounded-md border border-slate-800 bg-[#0E1520] px-3 text-xs text-slate-200"
        >
          <option value="all">All Lakes</option>
          {lakes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter alerts by category"
          className="h-9 rounded-md border border-slate-800 bg-[#0E1520] px-3 text-xs text-slate-200"
        >
          <option value="all">All Alert Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter alerts by verification status"
          className="h-9 rounded-md border border-slate-800 bg-[#0E1520] px-3 text-xs text-slate-200"
        >
          <option value="all">All Verification Statuses</option>
          {VERIFICATION_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          aria-label="Filter alerts detected after date"
          className="h-9 rounded-md border border-slate-800 bg-[#0E1520] px-3 font-mono text-xs text-slate-200"
        />
      </div>

      {/* Alert Cards */}
      <div className="space-y-3">
        {filtered.map((alert) => (
          <div
            key={alert.id}
            className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectLake(alert.lakeId);
                      onNavigate('profile');
                    }}
                    className="font-medium text-cyan-300 hover:underline"
                  >
                    {alert.lakeName}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span>{alert.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{alert.detectionDate}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100 mt-1">
                  {alert.title}
                </h3>
              </div>

              <StatusText
                tone={
                  alert.verificationStatus === 'Verified'
                    ? 'verified'
                    : alert.verificationStatus === 'Officially Documented'
                    ? 'satellite'
                    : 'caution'
                }
                label={alert.verificationStatus}
              />
            </div>

            <BulletText text={alert.evidence} className="space-y-1 list-disc pl-4 text-xs text-slate-300 leading-relaxed" />

            <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <div className="space-y-0.5">
                <div>
                  Category: <span className="text-slate-200">{alert.category}</span> ·
                  Confidence: <span className="text-slate-200">{alert.confidenceLevel}</span>
                </div>
                <div>
                  <CitationBadge status={alert.citationStatus} sourceUrl={alert.sourceUrl} />{' '}
                  Source: <span className="text-slate-300">{alert.source}</span>
                  {alert.satelliteImageRef ? ` · Imagery: ${alert.satelliteImageRef}` : ''}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectLake(alert.lakeId);
                  onNavigate('satellite');
                }}
                className="text-cyan-300 hover:text-cyan-200 font-medium whitespace-nowrap"
              >
                Inspect in Satellite Monitor
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-10 text-center text-xs text-slate-400">
            No environmental alerts match your current filters.
          </div>
        )}
      </div>
    </div>
  );
}
