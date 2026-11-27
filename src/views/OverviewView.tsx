import { ArrowRight, ExternalLink, Layers, RefreshCw } from 'lucide-react';
import { SatelliteMap } from '../components/Map/SatelliteMap';
import { StatusText } from '../components/Common/ProvenanceNote';
import type {
  EncroachmentObservation,
  EnvironmentalAlert,
  LakeBoundaryPayload,
  LakeRecord,
  NavSection,
  ProviderStatusItem,
} from '../types/jalraksh';

interface OverviewViewProps {
  lakes: LakeRecord[];
  selectedLake: LakeRecord;
  boundary: LakeBoundaryPayload | null;
  observations: EncroachmentObservation[];
  alerts: EnvironmentalAlert[];
  lastAlertsRefresh: string;
  providers: ProviderStatusItem[];
  onSelectLake: (lakeId: string) => void;
  onNavigate: (section: NavSection) => void;
  onRefreshBoundary: () => void;
}

export function OverviewView({
  lakes,
  selectedLake,
  boundary,
  observations,
  alerts,
  lastAlertsRefresh,
  providers,
  onSelectLake,
  onNavigate,
  onRefreshBoundary,
}: OverviewViewProps) {
  const activePublicProviders = providers.filter((p) => p.configured).length;
  const documentedAreaTotalHa = lakes.reduce(
    (sum, l) => sum + (l.documentedSurfaceAreaHa ?? 0),
    0
  );
  const lakeObservations = observations.filter((o) => o.lakeId === selectedLake.id);

  return (
    <div className="space-y-6">
      {/* Top summary metrics strip (flat hairline grid, tabular numbers) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4">
          <div className="text-xs text-slate-400">Monitored Lakes</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {lakes.length}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Hyderabad Metropolitan Region
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4">
          <div className="text-xs text-slate-400">Documented FTL Extent</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-cyan-300">
            {documentedAreaTotalHa.toLocaleString()}{' '}
            <span className="text-xs font-normal text-slate-400">ha</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Sum of published HMDA / HMWSSB figures
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4">
          <div className="text-xs text-slate-400">Live Data Providers</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
            {activePublicProviders}{' '}
            <span className="text-xs font-normal text-slate-400">/ {providers.length}</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            STAC · Wayback · Overpass active
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4">
          <div className="text-xs text-slate-400">Tracked Alerts & Observations</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-amber-300">
            {alerts.length}{' '}
            <span className="text-xs font-normal text-slate-400">
              · {observations.length} obs
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-400 truncate">
            Updated {lastAlertsRefresh.slice(0, 10)}
          </div>
        </div>
      </div>

      {/* Main Focal Map + Selected Lake Context */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Hyderabad Lakes Geospatial Overview
              </h2>
              <p className="text-xs text-slate-400">
                Click any marker to focus a lake. Active polygon displays live OSM waterbody geometry or imported FTL boundary.
              </p>
            </div>
            <button
              type="button"
              onClick={onRefreshBoundary}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0E1520] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40 hover:text-cyan-200 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Re-query Boundary</span>
            </button>
          </div>

          <SatelliteMap
            lake={selectedLake}
            allLakes={lakes}
            selectedLakeId={selectedLake.id}
            onSelectLake={onSelectLake}
            boundary={boundary}
            observations={lakeObservations}
            heightClass="h-[480px]"
          />
        </div>

        {/* Selected Lake Quick Briefing */}
        <div className="xl:col-span-4 rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-slate-400">{selectedLake.basinZone}</div>
              <h3 className="font-display text-lg font-semibold text-slate-100 mt-0.5">
                {selectedLake.name}
              </h3>
              <div className="text-xs text-slate-400 mt-0.5">{selectedLake.location}</div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0"
            >
              <span>Full Profile</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/80 text-xs">
            <div>
              <div className="text-slate-400">Coordinates (WGS84)</div>
              <div className="font-mono tabular-nums text-slate-200 mt-0.5">
                {selectedLake.coordinates.lat.toFixed(4)}° N,{' '}
                {selectedLake.coordinates.lng.toFixed(4)}° E
              </div>
            </div>
            <div>
              <div className="text-slate-400">Documented Area</div>
              <div className="font-mono tabular-nums text-slate-200 mt-0.5">
                {selectedLake.documentedSurfaceAreaHa
                  ? `${selectedLake.documentedSurfaceAreaHa} ha`
                  : 'Pending survey'}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <div className="text-xs text-slate-400">Boundary & FTL Status</div>
            <StatusText
              tone={
                boundary?.isOfficialFtl
                  ? 'verified'
                  : boundary?.sourceType === 'osm_verified'
                  ? 'satellite'
                  : 'caution'
              }
              label={
                boundary?.isOfficialFtl
                  ? 'Official FTL GeoJSON Loaded'
                  : boundary?.sourceType === 'osm_verified'
                  ? 'OSM Waterbody Polygon Active'
                  : 'Bounding Box Fallback (FTL Pending)'
              }
            />
            <p className="text-xs text-slate-400 leading-relaxed">
              {selectedLake.ftlStatus.notes}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <div className="text-xs text-slate-400">Conservation Designation</div>
            <div className="text-xs text-slate-200 font-medium">
              {selectedLake.conservationInfo.designation}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {selectedLake.environmentalStatus.knownPollutionIssues}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('satellite')}
              className="flex items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-[#131C2B] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40 hover:text-cyan-200 transition-colors"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Satellite Scenes</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="flex items-center justify-center gap-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 transition-colors"
            >
              <span>Compare Dates</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom 2-column split: Recent Documented Alerts + Data Provider Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-slate-800 bg-[#0E1520] p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Recent Documented Environmental Alerts
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="text-xs text-cyan-300 hover:text-cyan-200"
            >
              View all alerts
            </button>
          </div>
          <div className="divide-y divide-slate-800/70">
            {alerts.slice(0, 4).map((alert) => (
              <div key={alert.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-slate-200">{alert.lakeName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{alert.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{alert.detectionDate}</span>
                  </div>
                  <div className="text-sm text-slate-200 mt-0.5 truncate">{alert.title}</div>
                </div>
                <div className="shrink-0">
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
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-lg border border-slate-800 bg-[#0E1520] p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              External Data Provider Architecture
            </h3>
            <span className="text-xs text-slate-400">Server-side</span>
          </div>
          <div className="divide-y divide-slate-800/70">
            {providers.map((p) => (
              <div key={p.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-200">{p.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{p.role}</div>
                </div>
                <div className="shrink-0 pt-0.5">
                  <StatusText
                    tone={p.configured ? 'verified' : 'unavailable'}
                    label={p.mode}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Public STAC & Wayback catalogs run without credentials.</span>
            <button
              type="button"
              onClick={() => onNavigate('satellite')}
              className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 shrink-0"
            >
              <span>Inspect feeds</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
