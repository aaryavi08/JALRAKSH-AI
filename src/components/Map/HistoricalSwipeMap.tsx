import L from 'leaflet';
import { MoveHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LakeBoundaryPayload, LakeRecord } from '../../types/jalraksh';

export interface ComparisonLayerSpec {
  label: string;
  dateLabel: string;
  sourceLabel: string;
  tileUrl: string | null;
  attribution: string;
  maxNativeZoom?: number;
  fallbackImageUrl?: string | null;
}

interface HistoricalSwipeMapProps {
  lake: LakeRecord;
  boundary: LakeBoundaryPayload | null;
  leftSpec: ComparisonLayerSpec;
  rightSpec: ComparisonLayerSpec;
  viewMode: 'swipe' | 'side-by-side';
  loadingLeft?: boolean;
  loadingRight?: boolean;
}

export function HistoricalSwipeMap({
  lake,
  boundary,
  leftSpec,
  rightSpec,
  viewMode,
  loadingLeft = false,
  loadingRight = false,
}: HistoricalSwipeMapProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const leftContainerRef = useRef<HTMLDivElement | null>(null);
  const rightContainerRef = useRef<HTMLDivElement | null>(null);
  const leftMapRef = useRef<L.Map | null>(null);
  const rightMapRef = useRef<L.Map | null>(null);
  const leftTileRef = useRef<L.TileLayer | null>(null);
  const rightTileRef = useRef<L.TileLayer | null>(null);
  const leftOverlayRef = useRef<L.GeoJSON | null>(null);
  const rightOverlayRef = useRef<L.GeoJSON | null>(null);
  const isSyncingRef = useRef(false);
  // Remember the camera so switching Swipe <-> Side-by-side does not throw the user's pan/zoom away.
  const lastViewRef = useRef<{ lakeId: string; center: L.LatLng; zoom: number } | null>(null);

  const [sliderPercent, setSliderPercent] = useState(50);
  const draggingRef = useRef(false);

  // Initialize synchronized dual Leaflet maps
  useEffect(() => {
    if (!leftContainerRef.current || !rightContainerRef.current) return;

    const [minLng, minLat, maxLng, maxLat] = lake.bbox;
    const bounds: L.LatLngBoundsExpression = [
      [minLat, minLng],
      [maxLat, maxLng],
    ];

    const leftMap = L.map(leftContainerRef.current, {
      center: [lake.coordinates.lat, lake.coordinates.lng],
      zoom: 13,
      zoomControl: true,
      attributionControl: false,
    });
    const rightMap = L.map(rightContainerRef.current, {
      center: [lake.coordinates.lat, lake.coordinates.lng],
      zoom: 13,
      zoomControl: viewMode === 'side-by-side',
      attributionControl: false,
    });

    const saved = lastViewRef.current;
    if (saved && saved.lakeId === lake.id) {
      leftMap.setView(saved.center, saved.zoom, { animate: false });
      rightMap.setView(saved.center, saved.zoom, { animate: false });
    } else {
      leftMap.fitBounds(bounds, { padding: [24, 24], maxZoom: 14 });
      rightMap.fitBounds(bounds, { padding: [24, 24], maxZoom: 14 });
    }

    const syncMove = (source: L.Map, target: L.Map) => {
      if (isSyncingRef.current) return;
      isSyncingRef.current = true;
      target.setView(source.getCenter(), source.getZoom(), { animate: false });
      isSyncingRef.current = false;
    };

    leftMap.on('move', () => syncMove(leftMap, rightMap));
    leftMap.on('zoom', () => syncMove(leftMap, rightMap));
    rightMap.on('move', () => syncMove(rightMap, leftMap));
    rightMap.on('zoom', () => syncMove(rightMap, leftMap));

    leftMapRef.current = leftMap;
    rightMapRef.current = rightMap;

    return () => {
      lastViewRef.current = { lakeId: lake.id, center: leftMap.getCenter(), zoom: leftMap.getZoom() };
      leftMap.remove();
      rightMap.remove();
      leftMapRef.current = null;
      rightMapRef.current = null;
    };
  }, [lake.id, viewMode]);

  // Apply genuine distinct tile layers for Left (Older) and Right (Recent)
  useEffect(() => {
    const leftMap = leftMapRef.current;
    const rightMap = rightMapRef.current;
    if (!leftMap || !rightMap) return;

    if (leftTileRef.current) {
      leftMap.removeLayer(leftTileRef.current);
      leftTileRef.current = null;
    }
    if (rightTileRef.current) {
      rightMap.removeLayer(rightTileRef.current);
      rightTileRef.current = null;
    }

    if (leftSpec.tileUrl) {
      leftTileRef.current = L.tileLayer(leftSpec.tileUrl, {
        maxNativeZoom: leftSpec.maxNativeZoom ?? 14,
        maxZoom: 18,
      }).addTo(leftMap);
    }

    if (rightSpec.tileUrl) {
      rightTileRef.current = L.tileLayer(rightSpec.tileUrl, {
        maxNativeZoom: rightSpec.maxNativeZoom ?? 14,
        maxZoom: 18,
      }).addTo(rightMap);
    }
  }, [
    leftSpec.tileUrl,
    rightSpec.tileUrl,
    leftSpec.maxNativeZoom,
    rightSpec.maxNativeZoom,
    lake.id,
    viewMode,
  ]);

  // Apply identical boundary overlay to both maps
  useEffect(() => {
    const leftMap = leftMapRef.current;
    const rightMap = rightMapRef.current;
    if (!leftMap || !rightMap) return;

    if (leftOverlayRef.current) leftMap.removeLayer(leftOverlayRef.current);
    if (rightOverlayRef.current) rightMap.removeLayer(rightOverlayRef.current);

    if (boundary?.geojson) {
      const style: L.PathOptions = {
        color: boundary.isOfficialFtl ? '#2DD4BF' : '#06B6D4',
        weight: 2,
        dashArray: boundary.sourceType === 'bbox_fallback' ? '6 5' : undefined,
        fillOpacity: 0.05,
      };
      leftOverlayRef.current = L.geoJSON(boundary.geojson, { style }).addTo(leftMap);
      rightOverlayRef.current = L.geoJSON(boundary.geojson, { style }).addTo(rightMap);
    }
  }, [boundary, lake.id, viewMode]);

  // Re-measure only when the layout mode changes (not on every slider tick).
  useEffect(() => {
    const t = setTimeout(() => {
      leftMapRef.current?.invalidateSize();
      rightMapRef.current?.invalidateSize();
    }, 60);
    return () => clearTimeout(t);
  }, [viewMode, lake.id]);

  const updateSliderFromClientX = (clientX: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPercent(Math.max(5, Math.min(95, pct)));
  };

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      updateSliderFromClientX(e.clientX);
    };
    const handleUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, []);

  if (viewMode === 'side-by-side') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Older Satellite Map */}
        <div className="rounded-lg border border-slate-800 bg-[#060910] overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-800 bg-[#0E1520]">
            <span className="text-xs font-semibold text-cyan-200">{leftSpec.label}</span>
            <span className="font-mono text-xs tabular-nums text-cyan-300">
              {leftSpec.dateLabel}
            </span>
          </div>
          <div className="relative">
            <div ref={leftContainerRef} className="w-full h-[430px]" />
            {(loadingLeft || !leftSpec.tileUrl) && (
              <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#060910]/90 p-6 text-center text-xs text-slate-300">
                {loadingLeft
                  ? 'Searching the imagery archive…'
                  : 'No map tile layer available for this older date window. Select another acquisition or widen the target date.'}
              </div>
            )}
          </div>
          <div className="px-3.5 py-2 border-t border-slate-800 text-[11px] text-slate-400">
            {leftSpec.sourceLabel} · {leftSpec.attribution}
          </div>
        </div>

        {/* Right: Recent Satellite Map */}
        <div className="rounded-lg border border-slate-800 bg-[#060910] overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-800 bg-[#0E1520]">
            <span className="text-xs font-semibold text-teal-200">{rightSpec.label}</span>
            <span className="font-mono text-xs tabular-nums text-teal-300">
              {rightSpec.dateLabel}
            </span>
          </div>
          <div className="relative">
            <div ref={rightContainerRef} className="w-full h-[430px]" />
            {(loadingRight || !rightSpec.tileUrl) && (
              <div className="absolute inset-0 z-[500] flex items-center justify-center bg-[#060910]/90 p-6 text-center text-xs text-slate-300">
                {loadingRight
                  ? 'Searching the imagery archive…'
                  : 'No map tile layer available for this recent date window. Select another acquisition or widen the target date.'}
              </div>
            )}
          </div>
          <div className="px-3.5 py-2 border-t border-slate-800 text-[11px] text-slate-400">
            {rightSpec.sourceLabel} · {rightSpec.attribution}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        ref={stageRef}
        className="relative w-full h-[460px] rounded-lg border border-slate-800 bg-[#060910] overflow-hidden select-none"
      >
        {/* Base Layer: Older Image (Left) */}
        <div ref={leftContainerRef} className="absolute inset-0 z-0" />

        {/* Clipped Layer: Recent Image (Right) */}
        <div
          ref={rightContainerRef}
          className="absolute inset-0 z-10 pointer-events-none"
          style={{ clipPath: `inset(0 0 0 ${sliderPercent}%)` }}
        />

        {/* Labels */}
        <div className="pointer-events-none absolute top-3 left-14 z-20 rounded-md border border-slate-700/80 bg-[#090E17]/90 px-2.5 py-1 text-xs">
          <span className="text-slate-400">Older:</span>{' '}
          <span className="font-mono tabular-nums text-cyan-300">{leftSpec.dateLabel}</span>
        </div>

        <div className="pointer-events-none absolute top-3 right-3 z-20 rounded-md border border-slate-700/80 bg-[#090E17]/90 px-2.5 py-1 text-xs">
          <span className="text-slate-400">Recent:</span>{' '}
          <span className="font-mono tabular-nums text-teal-300">{rightSpec.dateLabel}</span>
        </div>

        {(loadingLeft || loadingRight || !leftSpec.tileUrl || !rightSpec.tileUrl) && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 w-[92%] max-w-xl -translate-x-1/2 rounded-md border border-amber-500/30 bg-[#090E17]/95 px-3 py-2 text-center text-xs text-amber-200">
            {loadingLeft || loadingRight
              ? 'Searching the imagery archive…'
              : `No map layer for the ${!leftSpec.tileUrl ? 'older' : 'recent'} date${
                  !leftSpec.tileUrl && !rightSpec.tileUrl ? 's' : ''
                }. Pick another acquisition or widen the target date.`}
          </div>
        )}

        {/* Interactive Swipe Divider */}
        <div
          role="slider"
          aria-label="Before and after comparison swipe handle"
          aria-valuemin={5}
          aria-valuemax={95}
          aria-valuenow={Math.round(sliderPercent)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setSliderPercent((p) => Math.max(5, p - 3));
            if (e.key === 'ArrowRight') setSliderPercent((p) => Math.min(95, p + 3));
          }}
          onPointerDown={(e) => {
            draggingRef.current = true;
            updateSliderFromClientX(e.clientX);
          }}
          style={{ left: `${sliderPercent}%`, touchAction: 'none' }}
          className="absolute inset-y-0 z-30 -ml-0.5 w-1 bg-cyan-400 cursor-ew-resize focus:outline-none"
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-cyan-300 bg-[#090E17] text-cyan-300 shadow-lg">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
        <span>
          Left ({leftSpec.dateLabel}): {leftSpec.sourceLabel} · {leftSpec.attribution}
        </span>
        <span>
          Right ({rightSpec.dateLabel}): {rightSpec.sourceLabel} · {rightSpec.attribution}
        </span>
      </div>
    </div>
  );
}
