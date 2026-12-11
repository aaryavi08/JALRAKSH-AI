import L from 'leaflet';
import { Crosshair, Maximize2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  EncroachmentObservation,
  LakeBoundaryPayload,
  LakeRecord,
  SatelliteScene,
  WaybackRelease,
} from '../../types/jalraksh';

const esc = (v: unknown): string =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

interface SatelliteMapProps {
  lake?: LakeRecord;
  allLakes?: LakeRecord[];
  selectedLakeId?: string;
  onSelectLake?: (lakeId: string) => void;
  boundary?: LakeBoundaryPayload | null;
  observations?: EncroachmentObservation[];
  activeScene?: SatelliteScene | null;
  activeWayback?: WaybackRelease | null;
  baseLayerMode?: 'esri-current' | 'esri-wayback' | 'stac-scene' | 'osm-topo';
  heightClass?: string;
}

export function SatelliteMap({
  lake,
  allLakes,
  selectedLakeId,
  onSelectLake,
  boundary,
  observations = [],
  activeScene = null,
  activeWayback = null,
  baseLayerMode = 'esri-current',
  heightClass = 'h-[460px]',
}: SatelliteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const sceneLayerRef = useRef<L.TileLayer | null>(null);
  const boundaryLayerRef = useRef<L.GeoJSON | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = lake
      ? [lake.coordinates.lat, lake.coordinates.lng]
      : [17.425, 78.445];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: lake ? 14 : 11,
      zoomControl: true,
      attributionControl: true,
    });

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
    });
    map.on('mouseout', () => setCursorCoords(null));

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Keep tiles correct when the container resizes (sidebars, tab switches, responsive layouts).
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.invalidateSize()) : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);

    return () => {
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update base satellite imagery tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }
    if (sceneLayerRef.current) {
      map.removeLayer(sceneLayerRef.current);
      sceneLayerRef.current = null;
    }

    let url =
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    let attribution = 'Imagery: Esri, Maxar, Earthstar Geographics';

    if (baseLayerMode === 'esri-wayback' && activeWayback) {
      url = activeWayback.tileUrl;
      attribution = `Historical Imagery: Esri Wayback (${activeWayback.date})`;
    } else if (baseLayerMode === 'osm-topo') {
      url = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      attribution = 'Map data: OpenStreetMap contributors';
    }

    baseLayerRef.current = L.tileLayer(url, {
      maxZoom: 19,
      attribution,
    }).addTo(map);

    if (baseLayerMode === 'stac-scene' && activeScene?.tileUrlTemplate) {
      sceneLayerRef.current = L.tileLayer(activeScene.tileUrlTemplate, {
        maxZoom: 18,
        opacity: 0.92,
        attribution: activeScene.attribution,
      }).addTo(map);
    }
  }, [baseLayerMode, activeWayback, activeScene]);

  // Fit bounds or center when active lake changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (lake) {
      const [minLng, minLat, maxLng, maxLat] = lake.bbox;
      map.fitBounds(
        [
          [minLat, minLng],
          [maxLat, maxLng],
        ],
        { padding: [28, 28], maxZoom: 15 }
      );
    } else if (allLakes && allLakes.length > 0) {
      const bounds = L.latLngBounds(
        allLakes.map((l) => [l.coordinates.lat, l.coordinates.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    }
  }, [lake?.id, allLakes?.length]);

  // Render GeoJSON boundary overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (boundaryLayerRef.current) {
      map.removeLayer(boundaryLayerRef.current);
      boundaryLayerRef.current = null;
    }

    if (boundary?.geojson) {
      const isFallback = boundary.sourceType === 'bbox_fallback';
      const isOfficial = boundary.isOfficialFtl;

      boundaryLayerRef.current = L.geoJSON(boundary.geojson, {
        style: {
          color: isOfficial ? '#2DD4BF' : isFallback ? '#F59E0B' : '#06B6D4',
          weight: isOfficial ? 2.5 : 2,
          dashArray: isFallback ? '6 5' : undefined,
          fillColor: isOfficial ? '#2DD4BF' : isFallback ? '#F59E0B' : '#06B6D4',
          fillOpacity: isFallback ? 0.05 : 0.14,
        },
      }).addTo(map);
    }
  }, [boundary]);

  // Render lake markers and encroachment markers
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (allLakes) {
      for (const l of allLakes) {
        const isSelected = l.id === selectedLakeId;
        const marker = L.circleMarker([l.coordinates.lat, l.coordinates.lng], {
          radius: isSelected ? 8 : 5.5,
          color: isSelected ? '#2DD4BF' : '#38BDF8',
          weight: isSelected ? 2.5 : 1.5,
          fillColor: isSelected ? '#06B6D4' : '#0EA5E9',
          fillOpacity: isSelected ? 0.9 : 0.65,
        });

        marker.bindTooltip(`${l.name} (${l.basinZone})`, {
          direction: 'top',
          offset: [0, -6],
        });

        marker.bindPopup(
          `<div style="min-width:190px;font-size:12px;line-height:1.45;"><div style="font-weight:600;margin-bottom:3px;">${esc(l.name)}</div><div style="font-size:11px;opacity:.8;">${esc(l.basinZone)}</div><div style="font-size:11px;opacity:.8;margin-top:3px;">${esc(l.location)}</div><div style="font-size:11px;opacity:.8;margin-top:3px;">Documented area: ${l.documentedSurfaceAreaHa ? esc(l.documentedSurfaceAreaHa) + ' ha' : 'not published'}</div></div>`
        );

        if (onSelectLake) {
          marker.on('click', () => onSelectLake(l.id));
        }

        marker.addTo(group);
      }
    }

    for (const obs of observations) {
      const color =
        obs.classification === 'Verified encroachment' ||
        obs.classification === 'Officially documented encroachment'
          ? '#EF4444'
          : obs.classification === 'Potential encroachment'
          ? '#F59E0B'
          : '#38BDF8';

      const marker = L.circleMarker([obs.coordinates.lat, obs.coordinates.lng], {
        radius: 6,
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.7,
      });

      marker.bindPopup(
        `<div style="min-width:200px;font-size:12px;line-height:1.45;">
          <div style="font-weight:600;color:#F8FAFC;margin-bottom:4px;">${esc(obs.changeCategory)}</div>
          <div style="color:${color};font-size:11px;margin-bottom:6px;">${esc(obs.classification)}</div>
          <div style="color:#CBD5E1;margin-bottom:4px;">${esc(obs.locationDescription)}</div>
          <div style="color:#94A3B8;font-size:11px;">Observed: ${esc(obs.observationDate)} · ${esc(obs.verificationStatus)}</div>
        </div>`
      );
      marker.addTo(group);
    }
  }, [allLakes, selectedLakeId, observations, onSelectLake]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (lake) {
      const [minLng, minLat, maxLng, maxLat] = lake.bbox;
      map.fitBounds(
        [
          [minLat, minLng],
          [maxLat, maxLng],
        ],
        { padding: [28, 28], maxZoom: 15 }
      );
    } else if (allLakes && allLakes.length > 0) {
      const bounds = L.latLngBounds(
        allLakes.map((l) => [l.coordinates.lat, l.coordinates.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    }
  };

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-slate-800 bg-[#060910]">
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />

      <div className="pointer-events-none absolute top-3 right-3 z-[400] flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={handleRecenter}
          title="Fit map to lake boundary"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#090E17]/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span>Fit Extent</span>
        </button>

        {cursorCoords && (
          <div className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#090E17]/90 px-2.5 py-1 font-mono text-[11px] tabular-nums text-slate-300">
            <Crosshair className="h-3 w-3 text-cyan-400" />
            <span>
              {cursorCoords.lat.toFixed(5)}° N, {cursorCoords.lng.toFixed(5)}° E
            </span>
          </div>
        )}
      </div>

      {boundary && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-md border border-slate-800 bg-[#090E17]/92 px-3 py-1.5 text-[11px] text-slate-300 max-w-[85%]">
          <span className="font-medium text-slate-200">Boundary Overlay:</span>{' '}
          <span
            className={
              boundary.isOfficialFtl
                ? 'text-teal-300'
                : boundary.sourceType === 'osm_verified'
                ? 'text-cyan-300'
                : 'text-amber-300'
            }
          >
            {boundary.sourceLabel}
          </span>
        </div>
      )}
    </div>
  );
}
