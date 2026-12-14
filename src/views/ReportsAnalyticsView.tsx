import { Download, FileText, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { SectionHeader } from '../components/Common/ProvenanceNote';
import type {
  EncroachmentObservation,
  EnvironmentalAlert,
  LakeRecord,
  ProviderStatusItem,
} from '../types/jalraksh';

interface ReportsAnalyticsViewProps {
  lakes: LakeRecord[];
  selectedLake: LakeRecord;
  observations: EncroachmentObservation[];
  alerts: EnvironmentalAlert[];
  providers: ProviderStatusItem[];
}

type ReportScope =
  | 'individual-lake'
  | 'encroachment-summary'
  | 'alerts-summary'
  | 'multi-lake-comparison';

export function ReportsAnalyticsView({
  lakes,
  selectedLake,
  observations,
  alerts,
  providers,
}: ReportsAnalyticsViewProps) {
  const { lang } = useLanguage();
  const [comparedIds, setComparedIds] = useState<string[]>([
    'hussain-sagar',
    'durgam-cheruvu',
    'ameenpur-lake',
    'osman-sagar',
  ]);
  const [reportScope, setReportScope] = useState<ReportScope>('individual-lake');
  const [reportLakeId, setReportLakeId] = useState(selectedLake.id);

  const toggleComparedLake = (id: string) => {
    setComparedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 2 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const comparedLakes = useMemo(
    () => lakes.filter((l) => comparedIds.includes(l.id)),
    [lakes, comparedIds]
  );

  const maxAreaHa = Math.max(
    1,
    ...comparedLakes.map((l) => l.documentedSurfaceAreaHa ?? 0)
  );

  const targetReportLake = useMemo(
    () => lakes.find((l) => l.id === reportLakeId) || selectedLake,
    [lakes, reportLakeId, selectedLake]
  );

  const buildMarkdownReport = (): string => {
    const generatedAt = new Date().toISOString();
    const header = `# JALRAKSH AI Environmental Intelligence Report\nGenerated: ${generatedAt}\nScope: ${reportScope}\n\n`;

    if (reportScope === 'individual-lake') {
      const lakeObs = observations.filter((o) => o.lakeId === targetReportLake.id);
      const lakeAlerts = alerts.filter((a) => a.lakeId === targetReportLake.id);
      return (
        header +
        `## Lake Profile: ${targetReportLake.name}\n` +
        `- Location: ${targetReportLake.location} (${targetReportLake.mandalDistrict})\n` +
        `- Basin: ${targetReportLake.basinZone}\n` +
        `- Coordinates: ${targetReportLake.coordinates.lat}, ${targetReportLake.coordinates.lng}\n` +
        `- Documented Surface Area: ${targetReportLake.documentedSurfaceAreaHa ?? 'Pending'} ha (${targetReportLake.documentedAreaSource})\n` +
        `- FTL Status: ${targetReportLake.ftlStatus.notified} — ${targetReportLake.ftlStatus.notes}\n\n` +
        `### Historical & Geographical Context\n${targetReportLake.historicalBackground}\n\n${targetReportLake.geographicalDetails}\n\n` +
        `### Environmental Status & Pollution Issues\n${targetReportLake.environmentalStatus.knownPollutionIssues}\n\n` +
        `### Logged Observations (${lakeObs.length})\n` +
        (lakeObs.length
          ? lakeObs
              .map(
                (o) =>
                  `- [${o.observationDate}] ${o.changeCategory} (${o.classification} · ${o.verificationStatus}): ${o.evidenceSummary} [Source: ${o.supportingSource}]`
              )
              .join('\n')
          : '- None logged.') +
        `\n\n### Environmental Alerts (${lakeAlerts.length})\n` +
        (lakeAlerts.length
          ? lakeAlerts
              .map(
                (a) =>
                  `- [${a.detectionDate}] ${a.title} (${a.verificationStatus}): ${a.evidence} [Source: ${a.source}]`
              )
              .join('\n')
          : '- None active.') +
        `\n\n### Official References\n` +
        targetReportLake.officialReferences
          .map((r) => `- ${r.title} (${r.institution}, ${r.year}): ${r.url}`)
          .join('\n') +
        `\n\n### Methodology & Limitations\n- Satellite metadata queried via public STAC catalogs (Landsat C2 L2 & Sentinel-2 L2A).\n- Automated pixel-level NDWI/MNDWI water-area calculation requires Copernicus CDSE or Google Earth Engine credentials.\n`
      );
    }

    if (reportScope === 'multi-lake-comparison') {
      return (
        header +
        `## Multi-Lake Comparison (${comparedLakes.length} Lakes)\n` +
        comparedLakes
          .map((l) => {
            const obsCount = observations.filter((o) => o.lakeId === l.id).length;
            const alertCount = alerts.filter((a) => a.lakeId === l.id).length;
            return `- **${l.name}** (${l.basinZone}): Documented Area = ${l.documentedSurfaceAreaHa ?? 'N/A'} ha · FTL = ${l.ftlStatus.notified} · Observations = ${obsCount} · Alerts = ${alertCount}`;
          })
          .join('\n') +
        `\n\n### Comparability & Limitations\n- Documented areas reflect published HMDA/HMWSSB FTL benchmarks and may represent different survey vintages.\n`
      );
    }

    if (reportScope === 'encroachment-summary') {
      return (
        header +
        `## Encroachment & Land-Use Change Observations (${observations.length})\n` +
        observations
          .map(
            (o) =>
              `- **${o.lakeName}** [${o.observationDate}] | ${o.classification} | ${o.verificationStatus}\n  Location: ${o.locationDescription} (${o.coordinates.lat}, ${o.coordinates.lng})\n  Evidence: ${o.evidenceSummary}\n  Source: ${o.supportingSource}`
          )
          .join('\n\n')
      );
    }

    return (
      header +
      `## Environmental Alerts Summary (${alerts.length})\n` +
      alerts
        .map(
          (a) =>
            `- **${a.lakeName}** [${a.detectionDate}] | ${a.category} | ${a.verificationStatus}\n  ${a.title}: ${a.evidence}\n  Source: ${a.source}`
        )
        .join('\n\n')
    );
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      scope: reportScope,
      language: lang,
      providers: providers.map((p) => ({ name: p.name, mode: p.mode })),
      lakes:
        reportScope === 'individual-lake'
          ? [targetReportLake]
          : reportScope === 'multi-lake-comparison'
          ? comparedLakes
          : lakes,
      observations,
      alerts,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `jalraksh-report-${reportScope}.json`,
      'application/json'
    );
  };

  const handleDownloadMarkdown = () => {
    downloadFile(
      buildMarkdownReport(),
      `jalraksh-report-${reportScope}.md`,
      'text/markdown;charset=utf-8'
    );
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Multi-Lake Comparison & Report Generation"
        subtitle="Compare verified metrics across multiple Hyderabad lakes and export evidence-based reports in PDF (print layout), Markdown, or JSON."
      />

      {/* Part 1: Multi-Lake Comparison */}
      <section className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Multi-Lake Environmental Comparison
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select two or more lakes to compare documented FTL surface area, logged observations, and active alerts.
            </p>
          </div>
          <span className="font-mono text-xs text-cyan-300 tabular-nums">
            {comparedLakes.length} lakes selected
          </span>
        </div>

        {/* Multi-Select Checkboxes */}
        <div className="flex flex-wrap gap-2">
          {lakes.map((l) => {
            const active = comparedIds.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => toggleComparedLake(l.id)}
                className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                  active
                    ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#090E17] text-slate-400 hover:text-slate-200'
                }`}
              >
                {l.name}
              </button>
            );
          })}
        </div>

        {/* SVG Horizontal Bar Chart of Documented Surface Area */}
        <div className="space-y-3 pt-2">
          <div className="text-xs font-medium text-slate-300">
            Documented Surface Area Comparison (Hectares, Published Records)
          </div>
          <div className="space-y-2.5">
            {comparedLakes.map((l) => {
              const area = l.documentedSurfaceAreaHa ?? 0;
              const widthPct = Math.max(2, (area / maxAreaHa) * 100);
              return (
                <div key={l.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div className="col-span-4 sm:col-span-3 truncate text-slate-200 font-medium">
                    {l.name}
                  </div>
                  <div className="col-span-6 sm:col-span-7 h-5 rounded bg-[#090E17] border border-slate-800/80 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-600/80 to-teal-400/80"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="col-span-2 text-right font-mono tabular-nums text-slate-300">
                    {area > 0 ? `${area} ha` : 'N/A'}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500">
            Note: Osman Sagar (4,600 ha) and Himayat Sagar (3,400 ha) are major drinking-water
            reservoirs; urban tanks range from 14–570 ha. Rankings are omitted where comparable
            pixel-derived NDWI/NDVI time series are not yet configured.
          </p>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto rounded-md border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#090E17] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 font-medium">Lake</th>
                <th className="py-2.5 px-3 font-medium">Basin</th>
                <th className="py-2.5 px-3 font-medium text-right">Doc. Area</th>
                <th className="py-2.5 px-3 font-medium">FTL Notified</th>
                <th className="py-2.5 px-3 font-medium text-right">Observations</th>
                <th className="py-2.5 px-3 font-medium text-right">Alerts</th>
                <th className="py-2.5 px-3 font-medium">Primary Concern</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {comparedLakes.map((l) => {
                const obsCount = observations.filter((o) => o.lakeId === l.id).length;
                const alertCount = alerts.filter((a) => a.lakeId === l.id).length;
                return (
                  <tr key={l.id}>
                    <td className="py-2.5 px-3 font-medium text-slate-100">{l.name}</td>
                    <td className="py-2.5 px-3 text-slate-400">{l.basinZone}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200">
                      {l.documentedSurfaceAreaHa ? `${l.documentedSurfaceAreaHa} ha` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">{l.ftlStatus.notified}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200">
                      {obsCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-300">
                      {alertCount}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 max-w-xs truncate">
                      {l.conservationInfo.concerns[0] || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Part 2: Downloadable Report Generator */}
      <section className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-5 print-surface">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80 no-print">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Downloadable Report Builder
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Includes verified metadata, satellite source references, methodology, and documented limitations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#131C2B] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{lang === 'HI' ? 'Print / Save PDF (HI)' : lang === 'TE' ? 'Print / Save PDF (TE)' : 'Print / Save PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#131C2B] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{lang === 'HI' ? 'Export Markdown (HI)' : lang === 'TE' ? 'Export Markdown (TE)' : 'Export Markdown'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 px-3.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{lang === 'HI' ? 'Export JSON (HI)' : lang === 'TE' ? 'Export JSON (TE)' : 'Export JSON'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 no-print">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Report Type</label>
            <select
              value={reportScope}
              onChange={(e) => setReportScope(e.target.value as ReportScope)}
              className="w-full h-9 rounded-md border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
            >
              <option value="individual-lake">Individual Lake Profile Report</option>
              <option value="multi-lake-comparison">Multi-Lake Comparison Report</option>
              <option value="encroachment-summary">Encroachment Observations Report</option>
              <option value="alerts-summary">Environmental Alerts Report</option>
            </select>
          </div>

          {reportScope === 'individual-lake' && (
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Target Lake</label>
              <select
                value={reportLakeId}
                onChange={(e) => setReportLakeId(e.target.value)}
                className="w-full h-9 rounded-md border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              >
                {lakes.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Live Report Preview Sheet */}
        <pre className="rounded-md border border-slate-800 bg-[#090E17] p-4 text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed max-h-[420px] overflow-y-auto print-surface">
          {buildMarkdownReport()}
        </pre>
      </section>
    </div>
  );
}
