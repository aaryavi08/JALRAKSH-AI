import {
  AlertTriangle,
  ArrowLeftRight,
  Calendar,
  Columns2,
  Layers,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SectionHeader, StatusText } from '../components/Common/ProvenanceNote';
import {
  HistoricalSwipeMap,
  type ComparisonLayerSpec,
} from '../components/Map/HistoricalSwipeMap';
import { api } from '../services/api';
import type {
  LakeBoundaryPayload,
  LakeRecord,
  ProviderStatusItem,
  SatelliteScene,
  WaybackRelease,
} from '../types/jalraksh';

interface HistoricalComparisonViewProps {
  lake: LakeRecord;
  boundary: LakeBoundaryPayload | null;
  providers: ProviderStatusItem[];
}

function getHydrologicalSeason(dateStr: string): string {
  const month = Number(dateStr.slice(5, 7));
  if (month >= 3 && month <= 5) return 'Pre-Monsoon Dry Season (Mar–May)';
  if (month >= 6 && month <= 9) return 'South-West Monsoon (Jun–Sep)';
  if (month >= 10 && month <= 11) return 'Post-Monsoon Peak Storage (Oct–Nov)';
  return 'Winter / Dry Recession (Dec–Feb)';
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function pickBestScene(
  list: SatelliteScene[],
  target: string,
  lake: LakeRecord
): SatelliteScene | null {
  if (list.length === 0) return null;
  const tMs = new Date(`${target}T00:00:00Z`).getTime();
  const [minLng, minLat, maxLng, maxLat] = lake.bbox;

  const scoreScene = (s: SatelliteScene): number => {
    let score = 0;
    // Must strongly prefer scenes with live WebMercator tile rendering
    if (!s.tileUrlTemplate) score += 5000;

    // Check if scene bbox fully encloses lake bbox
    const [sMinLng, sMinLat, sMaxLng, sMaxLat] = s.bbox;
    const coversLake =
      sMinLng <= minLng && sMinLat <= minLat && sMaxLng >= maxLng && sMaxLat >= maxLat;
    if (!coversLake) score += 800;

    // Penalize Landsat-7 after May 31, 2003 (SLC-off scan-line gaps) when Landsat-5/8/9 or Sentinel-2 exist
    const plat = s.platform.toLowerCase();
    if (plat.includes('landsat-7') && s.dateFormatted > '2003-05-31') {
      score += 450;
    }

    const distDays = Math.abs(new Date(s.datetime).getTime() - tMs) / 86400000;
    score += distDays + (s.cloudCover ?? 25) * 1.5;
    return score;
  };

  return [...list].sort((x, y) => scoreScene(x) - scoreScene(y))[0];
}

export function HistoricalComparisonView({
  lake,
  boundary,
  providers,
}: HistoricalComparisonViewProps) {
  const [dateA, setDateA] = useState('2005-03-15');
  const [dateB, setDateB] = useState('2025-02-15');
  const [imageryMode, setImageryMode] = useState<'stac' | 'wayback'>('stac');
  // Default to side-by-side so both Older and Recent satellite images are shown together
  const [viewMode, setViewMode] = useState<'side-by-side' | 'swipe'>('side-by-side');

  const [scenesA, setScenesA] = useState<SatelliteScene[]>([]);
  const [scenesB, setScenesB] = useState<SatelliteScene[]>([]);
  const [selectedSceneA, setSelectedSceneA] = useState<SatelliteScene | null>(null);
  const [selectedSceneB, setSelectedSceneB] = useState<SatelliteScene | null>(null);
  const [loadingA, setLoadingA] = useState(false);
  const [loadingB, setLoadingB] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Monotonic request ids: a slow, older STAC response must never overwrite a newer one.
  const requestIdRef = useRef({ A: 0, B: 0 });
  const [waybackStatus, setWaybackStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  const [waybacks, setWaybacks] = useState<WaybackRelease[]>([]);
  const [waybackA, setWaybackA] = useState<WaybackRelease | null>(null);
  const [waybackB, setWaybackB] = useState<WaybackRelease | null>(null);

  useEffect(() => {
    api
      .getWaybackReleases()
      .then((res) => {
        if (res.releases.length === 0) setWaybackStatus('unavailable');
        if (res.releases.length > 0) {
          setWaybackStatus('ready');
          setWaybacks(res.releases);
          // Oldest Wayback release on left, newest Wayback release on right
          setWaybackA(res.releases[res.releases.length - 1]);
          setWaybackB(res.releases[0]);
        }
      })
      .catch(() => setWaybackStatus('unavailable'));
  }, []);

  const querySide = async (side: 'A' | 'B', targetDate: string) => {
    const reqId = ++requestIdRef.current[side];
    if (side === 'A') setLoadingA(true);
    else setLoadingB(true);
    setErrorMsg(null);

    try {
      const res = await api.searchSatelliteScenes({
        lakeId: lake.id,
        startDate: addDays(targetDate, -75),
        endDate: addDays(targetDate, 75),
        maxCloud: 45,
        collections: ['landsat-c2-l2', 'sentinel-2-l2a'],
        limit: 20,
      });

      if (reqId !== requestIdRef.current[side]) return; // superseded by a newer request
      const best = pickBestScene(res.scenes, targetDate, lake);
      if (side === 'A') {
        setScenesA(res.scenes);
        setSelectedSceneA(best);
      } else {
        setScenesB(res.scenes);
        setSelectedSceneB(best);
      }
    } catch (err) {
      if (reqId !== requestIdRef.current[side]) return;
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load satellite imagery');
    } finally {
      if (reqId === requestIdRef.current[side]) {
        if (side === 'A') setLoadingA(false);
        else setLoadingB(false);
      }
    }
  };

  const queryBothDates = async (overrideA = dateA, overrideB = dateB) => {
    await Promise.all([querySide('A', overrideA), querySide('B', overrideB)]);
  };

  useEffect(() => {
    // Clear the previous lake's scenes so stale imagery never shows under the new lake's name.
    setScenesA([]);
    setScenesB([]);
    setSelectedSceneA(null);
    setSelectedSceneB(null);
    queryBothDates(dateA, dateB);
  }, [lake.id]);

  const handleSwapDates = () => {
    const prevA = dateA;
    const prevB = dateB;
    setDateA(prevB);
    setDateB(prevA);
    queryBothDates(prevB, prevA);
  };

  const seasonA = getHydrologicalSeason(selectedSceneA?.dateFormatted || dateA);
  const seasonB = getHydrologicalSeason(selectedSceneB?.dateFormatted || dateB);
  const seasonMismatch = seasonA !== seasonB;

  // Pixel-level water-area analysis is not implemented yet; it is never reported as ready.
  const pixelAnalysisReady = false;

  const leftBase: ComparisonLayerSpec =
    imageryMode === 'wayback' && waybackA
      ? {
          label: 'Older Satellite Image (Wayback)',
          dateLabel: waybackA.date,
          sourceLabel: `Esri World Imagery Wayback · Release #${waybackA.releaseNum}`,
          tileUrl: waybackA.tileUrl,
          attribution: 'Esri Wayback',
          maxNativeZoom: 18,
        }
      : {
          label: 'Older Satellite Image (Baseline)',
          dateLabel: selectedSceneA ? selectedSceneA.dateFormatted : `${dateA} (No match)`,
          sourceLabel: selectedSceneA
            ? `${selectedSceneA.platform} (${selectedSceneA.collection}) · Cloud ${selectedSceneA.cloudCover ?? 'N/A'}% · ID ${selectedSceneA.id}`
            : 'No cloud-filtered STAC scene in ±75 day window',
          tileUrl: selectedSceneA?.tileUrlTemplate || null,
          attribution: selectedSceneA?.attribution || 'Planetary Computer STAC',
          maxNativeZoom: selectedSceneA?.collection === 'landsat-c2-l2' ? 13 : 14,
          fallbackImageUrl: selectedSceneA?.previewUrl || null,
        };

  const rightBase: ComparisonLayerSpec =
    imageryMode === 'wayback' && waybackB
      ? {
          label: 'Recent Satellite Image (Wayback)',
          dateLabel: waybackB.date,
          sourceLabel: `Esri World Imagery Wayback · Release #${waybackB.releaseNum}`,
          tileUrl: waybackB.tileUrl,
          attribution: 'Esri Wayback',
          maxNativeZoom: 18,
        }
      : {
          label: 'Recent Satellite Image (Comparison)',
          dateLabel: selectedSceneB ? selectedSceneB.dateFormatted : `${dateB} (No match)`,
          sourceLabel: selectedSceneB
            ? `${selectedSceneB.platform} (${selectedSceneB.collection}) · Cloud ${selectedSceneB.cloudCover ?? 'N/A'}% · ID ${selectedSceneB.id}`
            : 'No cloud-filtered STAC scene in ±75 day window',
          tileUrl: selectedSceneB?.tileUrlTemplate || null,
          attribution: selectedSceneB?.attribution || 'Planetary Computer STAC',
          maxNativeZoom: selectedSceneB?.collection === 'landsat-c2-l2' ? 13 : 14,
          fallbackImageUrl: selectedSceneB?.previewUrl || null,
        };

  // Wayback mode with no usable catalog must show an empty state, not silently fall back to STAC imagery.
  const waybackMissing = (label: string): ComparisonLayerSpec => ({
    label,
    dateLabel: waybackStatus === 'loading' ? 'Loading…' : 'Unavailable',
    sourceLabel:
      waybackStatus === 'loading'
        ? 'Fetching Esri Wayback release catalog'
        : 'Esri Wayback catalog could not be loaded. Try again later or use Landsat / Sentinel-2.',
    tileUrl: null,
    attribution: 'Esri Wayback',
  });
  const waybackNotReady = imageryMode === 'wayback' && (!waybackA || !waybackB);
  const leftSpec = waybackNotReady ? waybackMissing('Older Satellite Image (Wayback)') : leftBase;
  const rightSpec = waybackNotReady ? waybackMissing('Recent Satellite Image (Wayback)') : rightBase;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={`Historical Satellite Comparison · ${lake.name}`}
        subtitle="Compare two distinct satellite captures side by side (10–25+ years back via Landsat 5/7/8/9 and Sentinel-2) or via interactive swipe slider."
        action={
          <div className="flex items-center gap-1 p-1 rounded-md border border-slate-800 bg-[#0E1520]">
            <button
              type="button"
              onClick={() => setViewMode('side-by-side')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                viewMode === 'side-by-side'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>Side-by-Side</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('swipe')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                viewMode === 'swipe'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Swipe Slider</span>
            </button>
          </div>
        }
      />

      {/* Independent Left (Older) & Right (Recent) Selectors */}
      <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <Layers className="h-4 w-4 text-cyan-400" />
            <span className="font-medium">Imagery Archive:</span>
            <button
              type="button"
              onClick={() => setImageryMode('stac')}
              className={`px-2.5 py-1 rounded border text-xs ${
                imageryMode === 'stac'
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              Landsat (1990s–2026) + Sentinel-2 (2015–2026)
            </button>
            <button
              type="button"
              onClick={() => setImageryMode('wayback')}
              className={`px-2.5 py-1 rounded border text-xs ${
                imageryMode === 'wayback'
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              Esri Wayback Archive (2014–2026)
            </button>
          </div>

          {imageryMode === 'stac' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">Presets:</span>
              {[
                { label: '2001 vs 2025', a: '2001-03-15', b: '2025-02-15' },
                { label: '2005 vs 2025', a: '2005-03-15', b: '2025-02-15' },
                { label: '2008 vs 2018', a: '2008-03-01', b: '2018-03-01' },
                { label: '2012 vs 2024', a: '2012-03-01', b: '2024-03-01' },
                { label: '2016 vs 2026', a: '2016-02-15', b: '2026-02-15' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setDateA(preset.a);
                    setDateB(preset.b);
                    queryBothDates(preset.a, preset.b);
                  }}
                  className="px-2 py-1 rounded border border-slate-700 bg-[#090E17] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 font-mono text-[11px]"
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleSwapDates}
                title="Swap older and recent dates"
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-[#090E17] text-slate-300 hover:border-cyan-500/40"
              >
                <ArrowLeftRight className="h-3 w-3" />
                <span>Swap</span>
              </button>
            </div>
          )}
        </div>

        {imageryMode === 'stac' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left Selector: Older Image */}
            <div className="rounded-md border border-slate-800/90 bg-[#090E17] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-cyan-300">
                  Left Image · Older / Baseline Date
                </span>
                {loadingA && <span className="text-slate-400">Searching...</span>}
              </div>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={dateA}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDateA(next);
                    if (/^\d{4}-\d{2}-\d{2}$/.test(next)) {
                      querySide('A', next);
                    }
                  }}
                  aria-label="Older baseline target date"
                  min="1982-01-01"
                  max={today}
                  className="flex-1 h-9 rounded border border-slate-700 bg-[#0E1520] px-3 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => querySide('A', dateA)}
                  disabled={loadingA}
                  className="h-9 px-3 rounded border border-slate-700 bg-[#0E1520] text-xs text-slate-200 hover:border-cyan-500/40 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingA ? 'animate-spin' : ''}`} />
                  <span>Find</span>
                </button>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Available Acquisitions near {dateA} ({scenesA.length})
                </label>
                <select
                  value={selectedSceneA?.id || ''}
                  onChange={(e) =>
                    setSelectedSceneA(scenesA.find((s) => s.id === e.target.value) || null)
                  }
                  aria-label="Select older satellite scene"
                  className="w-full h-9 rounded border border-slate-700 bg-[#0E1520] px-2.5 font-mono text-xs text-slate-200"
                >
                  {scenesA.length === 0 ? (
                    <option value="">No scenes found in ±75 day window</option>
                  ) : (
                    scenesA.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.dateFormatted} · {s.platform} · Cloud {s.cloudCover ?? '?'}%
                        {s.tileUrlTemplate ? '' : ' (Preview only)'}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Right Selector: Recent Image */}
            <div className="rounded-md border border-slate-800/90 bg-[#090E17] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-teal-300">
                  Right Image · Recent / Comparison Date
                </span>
                {loadingB && <span className="text-slate-400">Searching...</span>}
              </div>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={dateB}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDateB(next);
                    if (/^\d{4}-\d{2}-\d{2}$/.test(next)) {
                      querySide('B', next);
                    }
                  }}
                  aria-label="Recent comparison target date"
                  min="1982-01-01"
                  max={today}
                  className="flex-1 h-9 rounded border border-slate-700 bg-[#0E1520] px-3 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => querySide('B', dateB)}
                  disabled={loadingB}
                  className="h-9 px-3 rounded border border-slate-700 bg-[#0E1520] text-xs text-slate-200 hover:border-cyan-500/40 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingB ? 'animate-spin' : ''}`} />
                  <span>Find</span>
                </button>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Available Acquisitions near {dateB} ({scenesB.length})
                </label>
                <select
                  value={selectedSceneB?.id || ''}
                  onChange={(e) =>
                    setSelectedSceneB(scenesB.find((s) => s.id === e.target.value) || null)
                  }
                  aria-label="Select recent satellite scene"
                  className="w-full h-9 rounded border border-slate-700 bg-[#0E1520] px-2.5 font-mono text-xs text-slate-200"
                >
                  {scenesB.length === 0 ? (
                    <option value="">No scenes found in ±75 day window</option>
                  ) : (
                    scenesB.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.dateFormatted} · {s.platform} · Cloud {s.cloudCover ?? '?'}%
                        {s.tileUrlTemplate ? '' : ' (Preview only)'}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-cyan-300 font-medium mb-1.5">
                Left Image · Older Wayback Release
              </label>
              <select
                value={waybackA?.releaseNum ?? ''}
                onChange={(e) => {
                  const found = waybacks.find((w) => w.releaseNum === Number(e.target.value));
                  if (found) setWaybackA(found);
                }}
                className="w-full h-9 rounded-md border border-slate-700 bg-[#090E17] px-3 font-mono text-xs text-slate-200"
              >
                {waybacks.map((w) => (
                  <option key={w.releaseNum} value={w.releaseNum}>
                    {w.date} · Release #{w.releaseNum}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-teal-300 font-medium mb-1.5">
                Right Image · Recent Wayback Release
              </label>
              <select
                value={waybackB?.releaseNum ?? ''}
                onChange={(e) => {
                  const found = waybacks.find((w) => w.releaseNum === Number(e.target.value));
                  if (found) setWaybackB(found);
                }}
                className="w-full h-9 rounded-md border border-slate-700 bg-[#090E17] px-3 font-mono text-xs text-slate-200"
              >
                {waybacks.map((w) => (
                  <option key={w.releaseNum} value={w.releaseNum}>
                    {w.date} · Release #{w.releaseNum}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Synchronized Two-Date Map Comparison Viewport (Side-by-Side or Swipe) */}
      <HistoricalSwipeMap
        lake={lake}
        boundary={boundary}
        leftSpec={leftSpec}
        rightSpec={rightSpec}
        viewMode={viewMode}
        loadingLeft={(imageryMode === 'stac' && loadingA) || (waybackNotReady && waybackStatus === 'loading')}
        loadingRight={(imageryMode === 'stac' && loadingB) || (waybackNotReady && waybackStatus === 'loading')}
      />

      {/* Side-by-Side Direct Satellite Image Previews & Metadata */}
      {imageryMode === 'stac' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: 'Older Satellite Image Preview', scene: selectedSceneA, fallbackDate: dateA },
            { label: 'Recent Satellite Image Preview', scene: selectedSceneB, fallbackDate: dateB },
          ].map((slot) => (
            <div
              key={slot.label}
              className="rounded-lg border border-slate-800 bg-[#0E1520] p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">{slot.label}</span>
                <span className="font-mono tabular-nums text-cyan-300 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {slot.scene ? slot.scene.dateFormatted : `${slot.fallbackDate} (No STAC match)`}
                </span>
              </div>

              {slot.scene?.previewUrl ? (
                <img
                  src={`/api/satellite/preview?url=${encodeURIComponent(slot.scene.previewUrl)}`}
                  alt={`${slot.label} capture on ${slot.scene.dateFormatted}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-48 object-cover rounded border border-slate-800 bg-[#060910]"
                />
              ) : (
                <div className="h-48 rounded border border-slate-800 bg-[#090E17] flex items-center justify-center text-xs text-slate-400 px-4 text-center">
                  {slot.scene
                    ? 'STAC item indexed; rendered thumbnail unavailable from upstream archive.'
                    : 'No cloud-filtered scene found within ±75 days of this date. Try adjusting the date.'}
                </div>
              )}

              {slot.scene && (
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div>
                    Platform: <span className="text-slate-200">{slot.scene.platform}</span> ·
                    Resolution:{' '}
                    <span className="font-mono text-slate-200">{slot.scene.resolutionMeters}m</span>{' '}
                    · Cloud:{' '}
                    <span className="font-mono text-slate-200">
                      {slot.scene.cloudCover !== null ? `${slot.scene.cloudCover}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="truncate font-mono text-slate-500">ID: {slot.scene.id}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Seasonal & Cloud Comparability Warning */}
      {seasonMismatch && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Seasonal Comparability Advisory:</span> Older date
            falls in <span className="font-medium">{seasonA}</span> while recent date falls in{' '}
            <span className="font-medium">{seasonB}</span>. Hyderabad tanks exhibit large natural
            monsoon-vs-summer water spread oscillations; match calendar seasons before inferring
            permanent shrinkage.
          </div>
        </div>
      )}

      {/* Quantitative Land-Cover & Water-Spread Delta Report */}
      <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Historical Change Metrics & Analytical Status
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Numerical area changes are shown strictly when backed by calibrated NDWI/MNDWI/NDVI pixel classification.
            </p>
          </div>
          <StatusText
            tone={pixelAnalysisReady ? 'verified' : 'unavailable'}
            label={
              pixelAnalysisReady
                ? 'Spectral Raster Engine Configured'
                : 'Pixel analysis: Not implemented yet'
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          {[
            { metric: 'Water Spread Area (NDWI / MNDWI)', unit: 'ha / % delta' },
            { metric: 'Shoreline Boundary Shift', unit: 'meters' },
            { metric: 'Riparian & Aquatic Vegetation (NDVI)', unit: 'ha / index' },
            { metric: 'Built-Up Area Expansion (NDBI)', unit: 'ha / % delta' },
            { metric: 'Surrounding Land-Use Conversion', unit: 'class matrix' },
          ].map((item) => (
            <div
              key={item.metric}
              className="rounded-md border border-slate-800/90 bg-[#090E17] p-3.5 space-y-1.5"
            >
              <div className="text-slate-300 font-medium">{item.metric}</div>
              <div className="font-mono text-sm text-slate-400">
                Not computed
              </div>
              <div className="text-[11px] text-slate-500">Unit: {item.unit}</div>
            </div>
          ))}
        </div>

        <ul className="space-y-1 list-disc pl-4 text-xs text-slate-400 leading-relaxed">
          <li>Visual side-by-side and swipe comparison across real satellite imagery is active above.</li>
          <li>Water-area, shoreline and vegetation metrics are <span className="text-slate-200">not computed</span> in this version, so no numbers are shown rather than estimated ones.</li>
          <li>Public-data NDWI/MNDWI analysis (no credentials needed) is planned for a later release.</li>
        </ul>
      </div>
    </div>
  );
}
