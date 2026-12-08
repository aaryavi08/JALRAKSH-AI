import fs from 'fs';
import path from 'path';
import type { LakeBoundaryPayload, LakeRecord } from '../../src/types/jalraksh';
import { config } from '../config.js';
import type { RecordStore } from '../storage/types.js';

const BOUNDARIES_DIR = path.resolve(process.cwd(), 'data', 'boundaries');
const BOUNDARY_TTL_MS = 60 * 1000; // official uploads can change on another serverless instance
const FALLBACK_TTL_MS = 60 * 1000; // never pin a transient bbox fallback for long
const memoryCache = new Map<string, { payload: LakeBoundaryPayload; expiresAt: number }>();

function cacheGet(lakeId: string): LakeBoundaryPayload | null {
  const hit = memoryCache.get(lakeId);
  if (hit && hit.expiresAt > Date.now()) return hit.payload;
  if (hit) memoryCache.delete(lakeId);
  return null;
}

function cacheSet(payload: LakeBoundaryPayload, ttlMs = Number.POSITIVE_INFINITY): void {
  memoryCache.set(payload.lakeId, {
    payload,
    expiresAt: ttlMs === Number.POSITIVE_INFINITY ? Number.MAX_SAFE_INTEGER : Date.now() + ttlMs,
  });
}

/** Disk caching is only meaningful off Vercel (the deployed filesystem is read-only). */
function writeDiskCache(payload: LakeBoundaryPayload): void {
  if (config.isVercel) return;
  try {
    if (!fs.existsSync(BOUNDARIES_DIR)) fs.mkdirSync(BOUNDARIES_DIR, { recursive: true });
    fs.writeFileSync(safeBoundaryFilePath(payload.lakeId), JSON.stringify(payload, null, 2), 'utf-8');
  } catch {
    // Cache write optional
  }
}

function safeBoundaryFilePath(lakeId: string): string {
  const sanitized = lakeId.replace(/[^a-z0-9-]/gi, '');
  if (!sanitized || sanitized !== lakeId) {
    throw new Error('Invalid lake ID for boundary path');
  }
  const resolved = path.resolve(BOUNDARIES_DIR, `${sanitized}.json`);
  if (!resolved.startsWith(BOUNDARIES_DIR + path.sep)) {
    throw new Error('Boundary path escaped target directory');
  }
  return resolved;
}

function buildBboxFallback(lake: LakeRecord): LakeBoundaryPayload {
  const [minLng, minLat, maxLng, maxLat] = lake.bbox;
  return {
    lakeId: lake.id,
    sourceType: 'bbox_fallback',
    sourceLabel: 'Lake Extent Bounding Box (OSM polygon query unavailable or pending; official HMDA FTL shapefile not yet imported)',
    fetchedAt: new Date().toISOString(),
    isOfficialFtl: false,
    geojson: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            lakeId: lake.id,
            name: lake.name,
            boundaryType: 'bounding_box_fallback',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [minLng, minLat],
                [maxLng, minLat],
                [maxLng, maxLat],
                [minLng, maxLat],
                [minLng, minLat],
              ],
            ],
          },
        },
      ],
    },
  };
}

interface OverpassGeomPoint {
  lat: number;
  lon: number;
}

interface OverpassElement {
  type: 'way' | 'relation';
  id: number;
  tags?: Record<string, string>;
  geometry?: OverpassGeomPoint[];
  members?: Array<{
    type: string;
    role: string;
    geometry?: OverpassGeomPoint[];
  }>;
}

function closeRing(points: OverpassGeomPoint[]): number[][] {
  const coords = points.map((p) => [p.lon, p.lat]);
  if (coords.length > 0) {
    const first = coords[0];
    const last = coords[coords.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      coords.push([first[0], first[1]]);
    }
  }
  return coords;
}

function elementToFeature(el: OverpassElement, lake: LakeRecord): GeoJSON.Feature | null {
  if (el.type === 'way' && el.geometry && el.geometry.length >= 4) {
    return {
      type: 'Feature',
      properties: {
        lakeId: lake.id,
        name: el.tags?.name || lake.name,
        osmId: `way/${el.id}`,
        boundaryType: 'osm_verified',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [closeRing(el.geometry)],
      },
    };
  }

  if (el.type === 'relation' && Array.isArray(el.members)) {
    const outerRings: number[][][] = [];
    const innerRings: number[][][] = [];

    for (const member of el.members) {
      if (member.geometry && member.geometry.length >= 4) {
        const ring = closeRing(member.geometry);
        if (member.role === 'inner') {
          innerRings.push(ring);
        } else {
          outerRings.push(ring);
        }
      }
    }

    if (outerRings.length === 1) {
      return {
        type: 'Feature',
        properties: {
          lakeId: lake.id,
          name: el.tags?.name || lake.name,
          osmId: `relation/${el.id}`,
          boundaryType: 'osm_verified',
        },
        geometry: {
          type: 'Polygon',
          coordinates: [outerRings[0], ...innerRings],
        },
      };
    }

    if (outerRings.length > 1) {
      return {
        type: 'Feature',
        properties: {
          lakeId: lake.id,
          name: el.tags?.name || lake.name,
          osmId: `relation/${el.id}`,
          boundaryType: 'osm_verified',
        },
        geometry: {
          type: 'MultiPolygon',
          coordinates: outerRings.map((outer, idx) =>
            idx === 0 ? [outer, ...innerRings] : [outer]
          ),
        },
      };
    }
  }

  return null;
}

function ringCentroidDistance(feature: GeoJSON.Feature, lake: LakeRecord): number {
  let coords: number[][] = [];
  if (feature.geometry.type === 'Polygon') {
    coords = feature.geometry.coordinates[0] || [];
  } else if (feature.geometry.type === 'MultiPolygon') {
    coords = feature.geometry.coordinates[0]?.[0] || [];
  }
  if (coords.length === 0) return Infinity;
  const avgLng = coords.reduce((acc, c) => acc + c[0], 0) / coords.length;
  const avgLat = coords.reduce((acc, c) => acc + c[1], 0) / coords.length;
  return Math.hypot(avgLat - lake.coordinates.lat, avgLng - lake.coordinates.lng);
}

export async function getLakeBoundary(
  lake: LakeRecord,
  store: RecordStore,
  forceRefresh = false
): Promise<LakeBoundaryPayload> {
  // 0. Admin-uploaded official FTL boundary (persistent store) always wins.
  const uploaded = cacheGet(`official:${lake.id}`) ?? (await store.getBoundary(lake.id).catch(() => null));
  if (uploaded) {
    memoryCache.set(`official:${lake.id}`, { payload: uploaded, expiresAt: Date.now() + BOUNDARY_TTL_MS });
    return uploaded;
  }

  if (!forceRefresh) {
    const cached = cacheGet(lake.id);
    if (cached) return cached;
  }

  // 1. Boundary files committed to the repository (data/boundaries/<lake-id>.json)
  try {
    const filePath = safeBoundaryFilePath(lake.id);
    if (fs.existsSync(filePath)) {
      const diskData = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as LakeBoundaryPayload;
      if (!forceRefresh || diskData.isOfficialFtl) {
        cacheSet(diskData);
        return diskData;
      }
    }
  } catch {
    // Continue to live OSM lookup
  }

  // 2. Fast Nominatim OSM GeoJSON waterbody lookup
  const searchNames = [lake.name, ...(lake.alternateNames || [])];
  for (const name of searchNames) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        `${name} Hyderabad Telangana`
      )}&format=geojson&polygon_geojson=1&limit=3`;
      const res = await fetch(nomUrl, {
        headers: { 'User-Agent': 'JALRAKSH-AI/1.0 (Hyderabad Urban Lake Monitoring)' },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        const fc = (await res.json()) as GeoJSON.FeatureCollection;
        const polyFeature = (fc.features || []).find((f) => {
          const gType = f.geometry?.type;
          const cat = String(f.properties?.category || f.properties?.class || '');
          const isPoly = gType === 'Polygon' || gType === 'MultiPolygon';
          const isWater = cat === 'water' || cat === 'natural' || cat === 'landuse';
          return isPoly && (isWater || ringCentroidDistance(f, lake) < 0.08);
        });

        if (polyFeature && ringCentroidDistance(polyFeature, lake) < 0.12) {
          const osmType = String(polyFeature.properties?.osm_type || 'osm');
          const osmIdNum = String(polyFeature.properties?.osm_id || '');
          const payload: LakeBoundaryPayload = {
            lakeId: lake.id,
            sourceType: 'osm_verified',
            sourceLabel: 'OpenStreetMap Waterbody Polygon (Verified OSM GIS Geometry)',
            fetchedAt: new Date().toISOString(),
            osmId: osmIdNum ? `${osmType}/${osmIdNum}` : undefined,
            isOfficialFtl: false,
            geojson: {
              type: 'FeatureCollection',
              features: [
                {
                  type: 'Feature',
                  properties: {
                    lakeId: lake.id,
                    name: lake.name,
                    boundaryType: 'osm_verified',
                  },
                  geometry: polyFeature.geometry,
                },
              ],
            },
          };

          cacheSet(payload);
          writeDiskCache(payload);
          return payload;
        }
      }
    } catch {
      // Try next name or Overpass fallback
    }
  }

  // 3. Live Overpass API fallback for waterbody polygons intersecting lake bounding box
  const [minLng, minLat, maxLng, maxLat] = lake.bbox;
  const overpassQuery = `
    [out:json][timeout:12];
    (
      way["natural"="water"](${minLat},${minLng},${maxLat},${maxLng});
      relation["natural"="water"](${minLat},${minLng},${maxLat},${maxLng});
      way["water"="lake"](${minLat},${minLng},${maxLat},${maxLng});
      relation["water"="lake"](${minLat},${minLng},${maxLat},${maxLng});
      way["water"="reservoir"](${minLat},${minLng},${maxLat},${maxLng});
      relation["water"="reservoir"](${minLat},${minLng},${maxLat},${maxLng});
    );
    out geom;
  `.trim();

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 11000);
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'User-Agent': 'JALRAKSH-AI/1.0 (Hyderabad Urban Lake Monitoring)',
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as { elements?: OverpassElement[] };
      const features = (data.elements || [])
        .map((el) => elementToFeature(el, lake))
        .filter((f): f is GeoJSON.Feature => f !== null);

      if (features.length > 0) {
        // Pick the polygon whose centroid is closest to the verified lake coordinates or name match
        const lakeNameLower = lake.name.toLowerCase();
        features.sort((a, b) => {
          const aName = String(a.properties?.name || '').toLowerCase();
          const bName = String(b.properties?.name || '').toLowerCase();
          const aMatch = aName.includes(lakeNameLower.split(' ')[0]) ? 0 : 1;
          const bMatch = bName.includes(lakeNameLower.split(' ')[0]) ? 0 : 1;
          if (aMatch !== bMatch) return aMatch - bMatch;
          return ringCentroidDistance(a, lake) - ringCentroidDistance(b, lake);
        });

        const primary = features[0];
        const payload: LakeBoundaryPayload = {
          lakeId: lake.id,
          sourceType: 'osm_verified',
          sourceLabel: 'OpenStreetMap Waterbody Polygon (Live Overpass GIS Query)',
          fetchedAt: new Date().toISOString(),
          osmId: String(primary.properties?.osmId || ''),
          isOfficialFtl: false,
          geojson: {
            type: 'FeatureCollection',
            features: [primary],
          },
        };

        cacheSet(payload);
        writeDiskCache(payload);
        return payload;
      }
    }
  } catch {
    // Graceful fallback below
  }

  const fallback = buildBboxFallback(lake);
  cacheSet(fallback, FALLBACK_TTL_MS);
  return fallback;
}

export async function saveOfficialFtlBoundary(
  lake: LakeRecord,
  store: RecordStore,
  geojson: GeoJSON.FeatureCollection,
  sourceLabel: string,
  sourceUrl: string
): Promise<LakeBoundaryPayload> {
  const payload: LakeBoundaryPayload = {
    lakeId: lake.id,
    sourceType: 'official_ftl_geojson',
    sourceLabel,
    sourceUrl,
    fetchedAt: new Date().toISOString(),
    isOfficialFtl: true,
    geojson,
  };
  const saved = await store.upsertBoundary(payload);
  memoryCache.set(`official:${lake.id}`, { payload: saved, expiresAt: Date.now() + BOUNDARY_TTL_MS });
  return saved;
}
