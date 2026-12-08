import { Calendar, Cloud, ExternalLink, Layers, RefreshCw, Satellite } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SectionHeader, StatusText } from '../components/Common/ProvenanceNote';
import { SatelliteMap } from '../components/Map/SatelliteMap';
import { api } from '../services/api';
import type {
  EncroachmentObservation,
  LakeBoundaryPayload,
  LakeRecord,
  ProviderStatusItem,
  SatelliteScene,
  WaybackRelease,
} from '../types/jalraksh';

interface SatelliteMonitoringViewProps {
  lake: LakeRecord;
  boundary: LakeBoundaryPayload | null;
  observations: EncroachmentObservation[];
  providers: ProviderStatusItem[];
}

export function SatelliteMonitoringView({
  lake,
  boundary,
  observations,
  providers,
}: SatelliteMonitoringViewProps) {
  const [startDate, setStartDate] = useState('2015-01-01');
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [maxCloud, setMaxCloud] = useState(35);
  const [includeSentinel, setIncludeSentinel] = useState(true);
  const [includeLandsat, setIncludeLandsat] = useState(true);

  const [scenes, setScenes] = useState<SatelliteScene[]>([]);
  const [queriedProviders, setQueriedProviders] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loadingScenes, setLoadingScenes] = useState(false);
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [selectedScene, setSelectedScene] = useState<SatelliteScene | null>(null);

  const [waybacks, setWaybacks] = useState<WaybackRelease[]>([]);
  const [selectedWayback, setSelectedWayback] = useState<WaybackRelease | null>(null);
  const [baseLayerMode, setBaseLayerMode] = useState<
    'esri-current' | 'esri-wayback' | 'stac-scene' | 'osm-topo'
  >('esri-current');

  const fetchScenes = async () => {
    const collections: Array<'sentinel-2-l2a' | 'landsat-c2-l2'> = [];
    if (includeSentinel) collections.push('sentinel-2-l2a');
    if (includeLandsat) collections.push('landsat-c2-l2');
    if (collections.length === 0) return;

    setLoadingScenes(true);
    setSceneError(null);
    try {
      const res = await api.searchSatelliteScenes({
        lakeId: lake.id,
        startDate,
        endDate,
        maxCloud,
        collections,
        limit: 24,
      });
      setScenes(res.scenes);
      setQueriedProviders(res.queriedProviders);
      setWarnings(res.warnings);
      if (res.scenes.length > 0) {
        setSelectedScene(res.scenes[0]);
      } else {
        setSelectedScene(null);
      }
    } catch (err) {
      setSceneError(err instanceof Error ? err.message : 'Failed to query satellite catalog');
    } finally {
      setLoadingScenes(false);
    }
  };

  useEffect(() => {
    fetchScenes();
  }, [lake.id]);

  useEffect(() => {
    api.getWaybackReleases().then((res) => {
      if (res.releases.length > 0) {
        setWaybacks(res.releases);
        setSelectedWayback(res.releases[0]);
      }
    }).catch(() => {});
  }, []);

  const lakeObservations = observations.filter((o) => o.lakeId === lake.id);
  const spectralProviders = providers.filter((p) => p.requiresCredentials);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={`Satellite Monitoring · ${lake.name}`}
        subtitle="Live STAC queries against USGS/NASA Landsat Collection 2 (from 1984/2000s) and Copernicus Sentinel-2 L2A (from 2015) plus Esri World Imagery Wayback historical layers."
        action={
          <button
            type="button"
            onClick={fetchScenes}
            disabled={loadingScenes}
            className="inline-flex items-center gap-2 rounded-md bg-cyan-500/15 border border-cyan-500/35 px-3.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingScenes ? 'animate-spin' : ''}`} />
            <span>{loadingScenes ? 'Querying STAC...' : 'Query Live Catalog'}</span>
          </button>
        }
      />

      {/* Query Controls */}
      <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Start Date (1984–present)</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full h-9 rounded-md border border-slate-700 bg-[#090E17] px-3 font-mono text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full h-9 rounded-md border border-slate-700 bg-[#090E17] px-3 font-mono text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">
            Max Cloud Cover ({maxCloud}%)
          </label>
          <input
            type="range"
            min={5}
            max={90}
            step={5}
            value={maxCloud}
            onChange={(e) => setMaxCloud(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </div>

        <div className="flex items-center gap-4 h-9">
          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSentinel}
              onChange={(e) => setIncludeSentinel(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Sentinel-2 (10m)</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={includeLandsat}
              onChange={(e) => setIncludeLandsat(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Landsat C2 (30m)</span>
          </label>
        </div>

        <button
          type="button"
          onClick={fetchScenes}
          disabled={loadingScenes || (!includeSentinel && !includeLandsat)}
          className="h-9 rounded-md border border-slate-700 bg-[#131C2B] px-4 text-xs font-medium text-slate-100 hover:border-cyan-500/50 hover:text-cyan-200 disabled:opacity-50"
        >
          Apply Search Window
        </button>
      </div>

      {/* Interactive Map + Active Scene Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-3">
          {/* Layer Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0E1520] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-1 flex items-center gap-1">
                <Layers className="h-3.5 w-3.5" />
                <span>Imagery Layer:</span>
              </span>
              {(
                [
                  { id: 'esri-current', label: 'Current Satellite' },
                  { id: 'esri-wayback', label: 'Esri Wayback Date' },
                  { id: 'stac-scene', label: 'Selected STAC Scene' },
                  { id: 'osm-topo', label: 'OSM Reference' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  disabled={mode.id === 'stac-scene' && !selectedScene?.tileUrlTemplate}
                  onClick={() => setBaseLayerMode(mode.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors disabled:opacity-40 ${
                    baseLayerMode === mode.id
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/35'
                      : 'text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {baseLayerMode === 'esri-wayback' && waybacks.length > 0 && (
              <select
                value={selectedWayback?.releaseNum ?? ''}
                onChange={(e) => {
                  const found = waybacks.find((w) => w.releaseNum === Number(e.target.value));
                  if (found) setSelectedWayback(found);
                }}
                aria-label="Esri Wayback historical date"
                className="h-8 rounded border border-slate-700 bg-[#090E17] px-2.5 font-mono text-xs text-slate-200"
              >
                {waybacks.slice(0, 60).map((w) => (
                  <option key={w.releaseNum} value={w.releaseNum}>
                    {w.date} · Release #{w.releaseNum}
                  </option>
                ))}
              </select>
            )}
          </div>

          <SatelliteMap
            lake={lake}
            boundary={boundary}
            observations={lakeObservations}
            activeScene={selectedScene}
            activeWayback={selectedWayback}
            baseLayerMode={baseLayerMode}
            heightClass="h-[500px]"
          />
        </div>

        {/* Right Sidebar: Selected Scene Metadata & Preview */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Active Scene Telemetry
              </h3>
              {selectedScene && (
                <StatusText
                  tone="satellite"
                  label={`${selectedScene.resolutionMeters}m ${selectedScene.platform}`}
                />
              )}
            </div>

            {selectedScene ? (
              <div className="space-y-3">
                {selectedScene.previewUrl ? (
                  <div className="rounded-md overflow-hidden border border-slate-800 bg-[#060910]">
                    <img
                      src={`/api/satellite/preview?url=${encodeURIComponent(
                        selectedScene.previewUrl
                      )}`}
                      alt={`${selectedScene.platform} capture on ${selectedScene.dateFormatted}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-44 object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-36 rounded-md border border-slate-800 bg-[#090E17] flex items-center justify-center text-xs text-slate-400">
                    Preview thumbnail unavailable for this STAC item
                  </div>
                )}

                <dl className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <dt className="text-slate-400">Acquisition Date</dt>
                    <dd className="font-mono tabular-nums text-slate-100 mt-0.5">
                      {selectedScene.dateFormatted}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Cloud Cover</dt>
                    <dd className="font-mono tabular-nums text-slate-100 mt-0.5">
                      {selectedScene.cloudCover !== null ? `${selectedScene.cloudCover}%` : 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Collection</dt>
                    <dd className="font-mono text-slate-200 mt-0.5">{selectedScene.collection}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Sun Elevation</dt>
                    <dd className="font-mono tabular-nums text-slate-200 mt-0.5">
                      {selectedScene.sunElevation !== null
                        ? `${selectedScene.sunElevation}°`
                        : 'N/A'}
                    </dd>
                  </div>
                </dl>

                <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                  <div className="truncate font-mono text-slate-300" title={selectedScene.id}>
                    ID: {selectedScene.id}
                  </div>
                  <div className="mt-1">{selectedScene.attribution}</div>
                  <a
                    href={selectedScene.stacItemUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200"
                  >
                    <span>Inspect raw STAC JSON</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                {loadingScenes
                  ? 'Querying Planetary Computer & Earth Search STAC...'
                  : 'No cloud-filtered scenes found for the selected date range.'}
              </div>
            )}
          </div>

          {/* Spectral Processing Credentials Status */}
          <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200">
              On-Demand NDWI / NDVI Pixel Computation
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              STAC scene discovery, true-color previews, and Esri Wayback tiles are active. Automated pixel-level NDWI/MNDWI/NDVI water-area extraction requires configuring server-side credentials:
            </p>
            <div className="space-y-2 pt-1">
              {spectralProviders.map((sp) => (
                <div key={sp.id} className="text-xs border-t border-slate-800/80 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-200">{sp.name}</span>
                    <StatusText
                      tone={sp.configured ? 'verified' : 'unavailable'}
                      label={sp.configured ? 'Ready' : 'Env Required'}
                    />
                  </div>
                  {!sp.configured && sp.requiredEnvVars.length > 0 && (
                    <div className="mt-1 font-mono text-[11px] text-slate-400">
                      {sp.requiredEnvVars.join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Scene Catalog Table */}
      <div className="rounded-lg border border-slate-800 bg-[#0E1520] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <Satellite className="h-4 w-4 text-cyan-400" />
            <span>Available Satellite Acquisitions ({scenes.length})</span>
          </div>
          <div className="text-xs text-slate-400">
            {queriedProviders.length > 0
              ? `Sources: ${queriedProviders.join(' · ')}`
              : 'Awaiting query'}
          </div>
        </div>

        {sceneError && (
          <div className="p-4 text-xs text-rose-300 bg-rose-500/10 border-b border-rose-500/20">
            {sceneError}
          </div>
        )}
        {warnings.length > 0 && (
          <div className="px-4 py-2 text-xs text-amber-300 bg-amber-500/10 border-b border-amber-500/20">
            {warnings.join(' · ')}
          </div>
        )}

        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#090E17] text-slate-400 sticky top-0 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-medium">Acquisition Date</th>
                <th className="py-2.5 px-4 font-medium">Platform</th>
                <th className="py-2.5 px-4 font-medium">Collection</th>
                <th className="py-2.5 px-4 font-medium text-right">Cloud %</th>
                <th className="py-2.5 px-4 font-medium text-right">Resolution</th>
                <th className="py-2.5 px-4 font-medium">Catalog</th>
                <th className="py-2.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {scenes.map((scene) => {
                const isSelected = selectedScene?.id === scene.id;
                return (
                  <tr
                    key={scene.id}
                    className={`hover:bg-slate-800/40 ${isSelected ? 'bg-cyan-500/10' : ''}`}
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-200">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3 w-3 text-slate-500" />
                        {scene.dateFormatted}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-200">{scene.platform}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-400">{scene.collection}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-200">
                      <span className="inline-flex items-center gap-1">
                        <Cloud className="h-3 w-3 text-slate-500" />
                        {scene.cloudCover !== null ? `${scene.cloudCover}%` : '—'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                      {scene.resolutionMeters} m
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">{scene.provider}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedScene(scene);
                          if (scene.tileUrlTemplate) {
                            setBaseLayerMode('stac-scene');
                          }
                        }}
                        className="text-cyan-300 hover:text-cyan-200 font-medium"
                      >
                        {isSelected ? 'Selected' : 'Inspect'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {scenes.length === 0 && !loadingScenes && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No satellite acquisitions matched this date window and cloud filter. Try widening the date range (e.g. 2000–2026) or increasing max cloud %.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
