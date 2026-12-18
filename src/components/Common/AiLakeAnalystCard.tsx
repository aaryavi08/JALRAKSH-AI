import { BulletText } from './BulletText';
import { AlertTriangle, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';
import type { ConfidenceLevel, LakeHealthAnalysis, Severity, TrendDirection } from '../../types/jalraksh';

interface AiLakeAnalystCardProps {
  lakeId: string;
  lakeName: string;
}

const TREND_LABEL: Record<TrendDirection, string> = {
  increasing: 'Increasing',
  decreasing: 'Decreasing',
  stable: 'Stable',
  seasonal_fluctuation: 'Seasonal fluctuation',
  insufficient_data: 'Insufficient data',
};

const CONFIDENCE_STYLE: Record<ConfidenceLevel, string> = {
  low: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
  moderate: 'border-sky-500/40 bg-sky-500/10 text-sky-200',
  high: 'border-teal-500/40 bg-teal-500/10 text-teal-200',
};

const SEVERITY_STYLE: Record<Severity, string> = {
  low: 'text-teal-300',
  moderate: 'text-amber-300',
  high: 'text-rose-300',
  unknown: 'text-slate-400',
};

export function AiLakeAnalystCard({ lakeId, lakeName }: AiLakeAnalystCardProps) {
  const [analysis, setAnalysis] = useState<LakeHealthAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  // Reset when the lake changes; ignore responses that arrive for a previous lake.
  useEffect(() => {
    requestRef.current += 1;
    setAnalysis(null);
    setError(null);
    setLoading(false);
  }, [lakeId]);

  const run = async () => {
    const id = ++requestRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await api.analyzeLakeHealth(lakeId);
      if (id !== requestRef.current) return;
      setAnalysis(result);
    } catch (err) {
      if (id !== requestRef.current) return;
      setAnalysis(null);
      setError(err instanceof Error ? err.message : 'AI analysis failed. Please try again.');
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  };

  return (
    <section
      className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-4"
      aria-labelledby="ai-analyst-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h3 id="ai-analyst-heading" className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <span>AI Lake Health &amp; Change Analyst</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Gemini summarises the stored NDWI/MNDWI water-spread observations, logged observations and alerts for this
            lake. It is a synthesis of stored records, not computer-vision change detection or a legal finding.
          </p>
        </div>
        {analysis && !loading && (
          <button
            type="button"
            onClick={run}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#090E17] px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-500/40"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Re-run</span>
          </button>
        )}
      </div>

      {!analysis && !loading && (
        <button
          type="button"
          onClick={run}
          className="inline-flex items-center gap-2 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Analyze {lakeName}</span>
        </button>
      )}

      {loading && (
        <div role="status" className="flex items-center gap-2 text-xs text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
          <span>Reading stored evidence and generating the brief for {lakeName}…</span>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <div>{error}</div>
            <button type="button" onClick={run} className="underline underline-offset-2 hover:text-rose-200">
              Try again
            </button>
          </div>
        </div>
      )}

      {analysis && !loading && (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 font-medium ${CONFIDENCE_STYLE[analysis.dataConfidence.level]}`}
            >
              Data confidence: {analysis.dataConfidence.level}
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {analysis.model} · {analysis.groundedMetricsCount} grounded record
              {analysis.groundedMetricsCount === 1 ? '' : 's'} ({analysis.evidenceCounts.waterSpreadRows} water-spread rows
              on {analysis.evidenceCounts.waterSpreadDates} dates · {analysis.evidenceCounts.observations} observations ·{' '}
              {analysis.evidenceCounts.alerts} alerts)
            </span>
          </div>

          <div>
            <div className="text-slate-400 font-medium mb-1">Summary</div>
            <BulletText text={analysis.summary} className="space-y-1 list-disc pl-4 text-slate-200" />
          </div>

          <div>
            <div className="text-slate-400 font-medium mb-1">
              Water-Spread Trend:{' '}
              <span className="text-cyan-300">{TREND_LABEL[analysis.waterSpreadTrend.direction]}</span>
            </div>
            <BulletText text={analysis.waterSpreadTrend.description} className="space-y-1 list-disc pl-4 text-slate-300" />
            {analysis.waterSpreadTrend.seasonalContext && (
              <BulletText text={analysis.waterSpreadTrend.seasonalContext} className="space-y-1 list-disc pl-4 text-slate-400 mt-1" />
            )}
          </div>

          <div>
            <div className="text-slate-400 font-medium mb-1">Risk &amp; Anomaly Indicators</div>
            {analysis.riskIndicators.length === 0 ? (
              <p className="text-slate-500">No indicators could be supported by the stored evidence.</p>
            ) : (
              <ul className="space-y-2">
                {analysis.riskIndicators.map((r, i) => (
                  <li key={i} className="rounded border border-slate-800/90 bg-[#090E17] px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-100 font-medium">{r.indicator}</span>
                      <span className={`uppercase text-[10px] tracking-wide ${SEVERITY_STYLE[r.severity]}`}>
                        {r.severity}
                      </span>
                    </div>
                    <BulletText text={r.evidence} className="space-y-1 list-disc pl-4 text-slate-400 mt-0.5" />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="text-slate-400 font-medium mb-1">Recommended Field Checks</div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300">
              {analysis.recommendedChecks.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-slate-400 font-medium mb-1">Confidence &amp; Data Limits</div>
            <BulletText text={analysis.dataConfidence.reason} className="space-y-1 list-disc pl-4 text-slate-300" />
            {analysis.dataLimitations.length > 0 && (
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-amber-200/90">
                {analysis.dataLimitations.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/80">
            Generated {new Date(analysis.generatedAt).toLocaleString()}
            {analysis.cached ? ' (cached for identical evidence)' : ''}. AI-generated; verify with official records
            before acting.
          </div>
        </div>
      )}
    </section>
  );
}
