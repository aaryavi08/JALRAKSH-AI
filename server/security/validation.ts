export class ValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date in YYYY-MM-DD form (rejects 2025-02-31, 0000-00-00, etc). */
export function isRealDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function requireDate(value: unknown, field: string, opts?: { min?: string; max?: string }): string {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!isRealDate(s)) throw new ValidationError(`${field} must be a real date in YYYY-MM-DD format`);
  if (opts?.min && s < opts.min) throw new ValidationError(`${field} must not be before ${opts.min}`);
  if (opts?.max && s > opts.max) throw new ValidationError(`${field} must not be after ${opts.max}`);
  return s;
}

export function requireText(value: unknown, field: string, min: number, max: number): string {
  if (typeof value !== 'string') throw new ValidationError(`${field} is required`);
  const s = value.replace(/\u0000/g, '').trim();
  if (s.length < min) throw new ValidationError(`${field} must be at least ${min} characters`);
  if (s.length > max) throw new ValidationError(`${field} must be at most ${max} characters`);
  return s;
}

export function optionalText(value: unknown, field: string, max: number): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return requireText(value, field, 1, max);
}

export function requireEnum<T extends string>(value: unknown, allowed: readonly T[], field: string): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw new ValidationError(`${field} must be one of: ${allowed.join(', ')}`);
  }
  return value as T;
}

export function requireNumberInRange(value: unknown, field: string, min: number, max: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) {
    throw new ValidationError(`${field} must be a number between ${min} and ${max}`);
  }
  return n;
}

/** Accepts only absolute https URLs without embedded credentials. Returns the normalised URL. */
export function parseHttpsUrl(value: unknown, field: string): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) throw new ValidationError(`${field} is required`);
  if (raw.length > 500) throw new ValidationError(`${field} must be at most 500 characters`);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ValidationError(`${field} must be a valid https:// URL`);
  }
  if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) {
    throw new ValidationError(`${field} must be a public https:// URL`);
  }
  return url.toString();
}

export function optionalHttpsUrl(value: unknown, field: string): string | null {
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) return null;
  return parseHttpsUrl(value, field);
}

// Hyderabad / Telangana working envelope (WGS84). Rejects obviously wrong coordinates.
export const GEO_BOUNDS = { minLng: 77, maxLng: 80.5, minLat: 16, maxLat: 19.5 };

export interface GeoJsonLimits {
  maxFeatures: number;
  maxVertices: number;
}

export const FTL_GEOJSON_LIMITS: GeoJsonLimits = { maxFeatures: 25, maxVertices: 100_000 };

function isPosition(p: unknown): p is [number, number] {
  return (
    Array.isArray(p) &&
    p.length >= 2 &&
    typeof p[0] === 'number' &&
    typeof p[1] === 'number' &&
    Number.isFinite(p[0]) &&
    Number.isFinite(p[1])
  );
}

function validateRing(ring: unknown, counter: { vertices: number }, limits: GeoJsonLimits): void {
  if (!Array.isArray(ring) || ring.length < 4) {
    throw new ValidationError('Each polygon ring needs at least 4 positions');
  }
  const first = ring[0] as unknown;
  const last = ring[ring.length - 1] as unknown;
  if (!isPosition(first) || !isPosition(last) || first[0] !== last[0] || first[1] !== last[1]) {
    throw new ValidationError('Polygon rings must be closed (first and last position identical)');
  }
  for (const pos of ring) {
    if (!isPosition(pos)) throw new ValidationError('Polygon positions must be [longitude, latitude] numbers');
    counter.vertices += 1;
    if (counter.vertices > limits.maxVertices) {
      throw new ValidationError(`GeoJSON exceeds the ${limits.maxVertices.toLocaleString()} vertex limit`);
    }
    const [lng, lat] = pos;
    if (lng < GEO_BOUNDS.minLng || lng > GEO_BOUNDS.maxLng || lat < GEO_BOUNDS.minLat || lat > GEO_BOUNDS.maxLat) {
      throw new ValidationError(
        'Coordinates fall outside the Hyderabad/Telangana envelope. GeoJSON must be WGS84 [longitude, latitude] (EPSG:4326).'
      );
    }
  }
}

/**
 * Validates an uploaded official-boundary GeoJSON. Only Polygon / MultiPolygon features in
 * WGS84 within the Hyderabad envelope are accepted; properties are reduced to a safe subset.
 */
export function validateBoundaryGeoJson(input: unknown, limits: GeoJsonLimits = FTL_GEOJSON_LIMITS): GeoJSON.FeatureCollection {
  const fc = input as { type?: unknown; features?: unknown };
  if (!fc || typeof fc !== 'object' || fc.type !== 'FeatureCollection' || !Array.isArray(fc.features)) {
    throw new ValidationError('geojson must be a GeoJSON FeatureCollection');
  }
  if (fc.features.length === 0) throw new ValidationError('FeatureCollection must contain at least one feature');
  if (fc.features.length > limits.maxFeatures) {
    throw new ValidationError(`FeatureCollection may contain at most ${limits.maxFeatures} features`);
  }

  const counter = { vertices: 0 };
  const features: GeoJSON.Feature[] = fc.features.map((raw, idx) => {
    const f = raw as { type?: unknown; geometry?: { type?: unknown; coordinates?: unknown }; properties?: unknown };
    if (!f || f.type !== 'Feature' || !f.geometry) throw new ValidationError(`Feature ${idx + 1} is not a valid GeoJSON Feature`);
    const g = f.geometry;
    if (g.type === 'Polygon') {
      if (!Array.isArray(g.coordinates) || g.coordinates.length === 0) throw new ValidationError(`Feature ${idx + 1} has no rings`);
      for (const ring of g.coordinates) validateRing(ring, counter, limits);
    } else if (g.type === 'MultiPolygon') {
      if (!Array.isArray(g.coordinates) || g.coordinates.length === 0) throw new ValidationError(`Feature ${idx + 1} has no polygons`);
      for (const poly of g.coordinates) {
        if (!Array.isArray(poly) || poly.length === 0) throw new ValidationError(`Feature ${idx + 1} has an empty polygon`);
        for (const ring of poly) validateRing(ring, counter, limits);
      }
    } else {
      throw new ValidationError(`Feature ${idx + 1} must be a Polygon or MultiPolygon (found ${String(g.type)})`);
    }

    const props = (f.properties && typeof f.properties === 'object' ? f.properties : {}) as Record<string, unknown>;
    const safeProps: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(props).slice(0, 20)) {
      if (/^[A-Za-z0-9_ .-]{1,40}$/.test(k) && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) {
        safeProps[k] = typeof v === 'string' ? v.slice(0, 200) : v;
      }
    }
    return {
      type: 'Feature',
      properties: safeProps,
      geometry: g as unknown as GeoJSON.Geometry,
    };
  });

  return { type: 'FeatureCollection', features };
}
