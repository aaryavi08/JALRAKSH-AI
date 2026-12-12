import type {
  LakeRecord,
  ProviderStatusItem,
  SatelliteScene,
  SatelliteSearchResponse,
  WaybackRelease,
} from '../../src/types/jalraksh';

const STAC_CACHE = new Map<string, { expiresAt: number; data: SatelliteSearchResponse }>();
let WAYBACK_CACHE: { expiresAt: number; releases: WaybackRelease[] } | null = null;

export function getProviderStatuses(storage?: { kind: string; writable: boolean }): ProviderStatusItem[] {
  const providers: ProviderStatusItem[] = [
    {
      id: 'planetary-computer',
      name: 'Microsoft Planetary Computer STAC',
      role: 'Sentinel-2 L2A (2015–present) & Landsat Collection 2 L2 (1984–present) scenes & previews',
      configured: true,
      requiresCredentials: false,
      requiredEnvVars: [],
      mode: 'Live Public API',
      notes: 'Public STAC search, cloud metadata, footprints and rendered previews/tiles; no API key required.',
    },
    {
      id: 'earth-search',
      name: 'Element 84 Earth Search STAC',
      role: 'AWS Public Sentinel-2 L2A & Landsat C2 L2 mirror catalog',
      configured: true,
      requiresCredentials: false,
      requiredEnvVars: [],
      mode: 'Live Public API',
      notes: 'Used as a redundant STAC catalog when Planetary Computer returns few scenes.',
    },
    {
      id: 'esri-wayback',
      name: 'Esri World Imagery Wayback',
      role: 'Historical high-resolution satellite basemap snapshots',
      configured: true,
      requiresCredentials: false,
      requiredEnvVars: [],
      mode: 'Live Public API',
      notes: 'Dated XYZ historical layers. Release dates are publication dates of the basemap, not necessarily capture dates.',
    },
    {
      id: 'osm-overpass',
      name: 'OpenStreetMap (Nominatim / Overpass)',
      role: 'Community-mapped waterbody polygons (unofficial)',
      configured: true,
      requiresCredentials: false,
      requiredEnvVars: [],
      mode: 'Live Public API',
      notes: 'OSM polygons are approximate community data, not official FTL boundaries. Official FTL boundaries must be uploaded by an admin with a source link.',
    },
    {
      id: 'supabase-storage',
      name: 'Supabase (persistent records storage)',
      role: 'Stores observations, alerts and admin-uploaded official FTL boundaries',
      configured: Boolean(storage?.writable && storage.kind === 'supabase'),
      requiresCredentials: true,
      requiredEnvVars: ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'],
      mode: storage?.kind === 'supabase' ? 'Configured' : 'Not configured',
      notes:
        storage?.kind === 'supabase'
          ? 'Connected. Records persist across deployments.'
          : storage?.writable
          ? 'Using a local development file store. Not used on Vercel.'
          : 'Not configured: the deployment is serving read-only seed data and all writes are disabled.',
    },
  ];

  const notImplemented: Array<Omit<ProviderStatusItem, 'configured' | 'requiresCredentials' | 'mode'>> = [
    {
      id: 'copernicus-cdse',
      name: 'Copernicus Data Space Ecosystem (CDSE)',
      role: 'Authenticated Sentinel-2 band downloads & raster processing',
      requiredEnvVars: [],
      notes: 'Not implemented. Public-data NDWI/MNDWI analysis is planned instead and needs no credentials.',
    },
    {
      id: 'usgs-m2m',
      name: 'USGS EarthExplorer / M2M API',
      role: 'Authenticated bulk Landsat band retrieval',
      requiredEnvVars: [],
      notes: 'Not implemented. Landsat scene metadata comes from public STAC catalogs.',
    },
    {
      id: 'google-earth-engine',
      name: 'Google Earth Engine (GEE)',
      role: 'Server-side multi-decade time-series aggregation',
      requiredEnvVars: [],
      notes: 'Not implemented.',
    },
    {
      id: 'isro-bhuvan',
      name: 'ISRO / NRSC Bhuvan Resources',
      role: 'LISS-III / LISS-IV / Cartosat thematic waterbody layers',
      requiredEnvVars: [],
      notes: 'Not implemented.',
    },
  ];
  for (const n of notImplemented) {
    providers.push({ ...n, configured: false, requiresCredentials: false, mode: 'Not implemented' });
  }
  return providers;
}

interface StacFeature {
  id: string;
  collection?: string;
  bbox?: [number, number, number, number];
  properties?: {
    datetime?: string;
    platform?: string;
    'eo:cloud_cover'?: number;
    'view:sun_elevation'?: number;
    'landsat:cloud_cover_land'?: number;
  };
  assets?: Record<string, { href?: string; title?: string }>;
  links?: Array<{ rel?: string; href?: string }>;
}

function formatDateOnly(iso: string): string {
  if (!iso) return 'Unknown date';
  return iso.slice(0, 10);
}

function normalizePlanetaryScene(feature: StacFeature): SatelliteScene | null {
  const dt = feature.properties?.datetime;
  if (!dt) return null;
  const collection =
    feature.collection === 'landsat-c2-l2' ? 'landsat-c2-l2' : 'sentinel-2-l2a';
  const renderedPreview =
    feature.assets?.rendered_preview?.href ||
    feature.assets?.thumbnail?.href ||
    null;

  const tilejsonHref = feature.assets?.tilejson?.href || null;
  let tileUrlTemplate: string | null = null;
  if (tilejsonHref) {
    // Planetary Computer Data API supports direct WebMercatorQuad item tiles
    const encodedCollection = encodeURIComponent(collection);
    const encodedId = encodeURIComponent(feature.id);
    const assetsQuery =
      collection === 'sentinel-2-l2a'
        ? 'assets=visual&asset_bidx=visual%7C1%2C2%2C3&nodata=0'
        : 'assets=red&assets=green&assets=blue&color_formula=gamma+RGB+2.7%2C+saturation+1.5%2C+sigmoidal+RGB+15+0.55&nodata=0';
    tileUrlTemplate = `https://planetarycomputer.microsoft.com/api/data/v1/item/tiles/WebMercatorQuad/{z}/{x}/{y}@1x?collection=${encodedCollection}&item=${encodedId}&${assetsQuery}`;
  }

  return {
    id: feature.id,
    provider: 'planetary-computer',
    collection,
    platform: feature.properties?.platform || (collection === 'landsat-c2-l2' ? 'Landsat' : 'Sentinel-2'),
    datetime: dt,
    dateFormatted: formatDateOnly(dt),
    cloudCover:
      typeof feature.properties?.['eo:cloud_cover'] === 'number'
        ? Number(feature.properties['eo:cloud_cover'].toFixed(1))
        : null,
    sunElevation:
      typeof feature.properties?.['view:sun_elevation'] === 'number'
        ? Number(feature.properties['view:sun_elevation'].toFixed(1))
        : null,
    bbox: feature.bbox || [78.2, 17.2, 78.6, 17.6],
    previewUrl: renderedPreview,
    tileUrlTemplate,
    stacItemUrl: `https://planetarycomputer.microsoft.com/api/stac/v1/collections/${collection}/items/${encodeURIComponent(feature.id)}`,
    resolutionMeters: collection === 'sentinel-2-l2a' ? 10 : 30,
    availableBands: Object.keys(feature.assets || {}).slice(0, 12),
    attribution:
      collection === 'sentinel-2-l2a'
        ? 'Copernicus Sentinel-2 L2A via Microsoft Planetary Computer'
        : 'USGS/NASA Landsat Collection 2 L2 via Microsoft Planetary Computer',
  };
}

function normalizeEarthSearchScene(feature: StacFeature): SatelliteScene | null {
  const dt = feature.properties?.datetime;
  if (!dt) return null;
  const collection =
    feature.collection === 'landsat-c2-l2' ? 'landsat-c2-l2' : 'sentinel-2-l2a';
  const previewUrl =
    feature.assets?.thumbnail?.href ||
    feature.assets?.overview?.href ||
    null;

  return {
    id: feature.id,
    provider: 'earth-search',
    collection,
    platform: feature.properties?.platform || (collection === 'landsat-c2-l2' ? 'Landsat' : 'Sentinel-2'),
    datetime: dt,
    dateFormatted: formatDateOnly(dt),
    cloudCover:
      typeof feature.properties?.['eo:cloud_cover'] === 'number'
        ? Number(feature.properties['eo:cloud_cover'].toFixed(1))
        : null,
    sunElevation:
      typeof feature.properties?.['view:sun_elevation'] === 'number'
        ? Number(feature.properties['view:sun_elevation'].toFixed(1))
        : null,
    bbox: feature.bbox || [78.2, 17.2, 78.6, 17.6],
    previewUrl,
    tileUrlTemplate: null,
    stacItemUrl: `https://earth-search.aws.element84.com/v1/collections/${collection}/items/${encodeURIComponent(feature.id)}`,
    resolutionMeters: collection === 'sentinel-2-l2a' ? 10 : 30,
    availableBands: Object.keys(feature.assets || {}).slice(0, 12),
    attribution:
      collection === 'sentinel-2-l2a'
        ? 'Copernicus Sentinel-2 L2A via Element 84 Earth Search'
        : 'USGS/NASA Landsat Collection 2 L2 via Element 84 Earth Search',
  };
}

export async function searchSatelliteScenes(params: {
  lake: LakeRecord;
  startDate: string;
  endDate: string;
  maxCloudCover: number;
  collections: Array<'sentinel-2-l2a' | 'landsat-c2-l2'>;
  limit?: number;
}): Promise<SatelliteSearchResponse> {
  const { lake, startDate, endDate, maxCloudCover, collections, limit = 24 } = params;
  const cacheKey = `${lake.id}|${startDate}|${endDate}|${maxCloudCover}|${collections.join(',')}|${limit}`;
  const cached = STAC_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  // Skip sentinel-2-l2a if entire range predates Sentinel-2 launch (2015-06-23)
  const effectiveCollections = collections.filter(
    (c) => !(c === 'sentinel-2-l2a' && endDate < '2015-06-23')
  );
  const queryCollections =
    effectiveCollections.length > 0 ? effectiveCollections : collections;

  const datetimeRange = `${startDate}T00:00:00Z/${endDate}T23:59:59Z`;
  const searchBody = {
    bbox: lake.bbox,
    datetime: datetimeRange,
    collections: queryCollections,
    limit,
    query: {
      'eo:cloud_cover': { lte: maxCloudCover },
    },
    sortby: [{ field: 'properties.datetime', direction: 'desc' }],
  };

  const scenes: SatelliteScene[] = [];
  const queriedProviders: string[] = [];
  const warnings: string[] = [];

  // 1. Query Microsoft Planetary Computer STAC per collection in parallel
  // (Planetary Computer rejects cross-collection searches across Sentinel-2 and Landsat)
  queriedProviders.push('Microsoft Planetary Computer STAC');
  const pcResults = await Promise.all(
    queryCollections.map(async (col) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        const res = await fetch('https://planetarycomputer.microsoft.com/api/stac/v1/search', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'JALRAKSH-AI/1.0',
          },
          body: JSON.stringify({
            ...searchBody,
            collections: [col],
          }),
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (res.ok) {
          const json = (await res.json()) as { features?: StacFeature[] };
          return (json.features || [])
            .map(normalizePlanetaryScene)
            .filter((s): s is SatelliteScene => s !== null);
        }
        warnings.push(`Planetary Computer (${col}) returned HTTP ${res.status}`);
        return [];
      } catch (err) {
        warnings.push(
          `Planetary Computer (${col}) failed: ${err instanceof Error ? err.message : 'Network error'}`
        );
        return [];
      }
    })
  );

  for (const list of pcResults) {
    scenes.push(...list);
  }

  // 2. Fallback / supplement with Element 84 Earth Search STAC if Planetary Computer returned few scenes
  if (scenes.length < 4) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch('https://earth-search.aws.element84.com/v1/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'JALRAKSH-AI/1.0',
        },
        body: JSON.stringify(searchBody),
        signal: controller.signal,
      });
      clearTimeout(timer);
      queriedProviders.push('Element 84 Earth Search STAC');

      if (res.ok) {
        const json = (await res.json()) as { features?: StacFeature[] };
        const existingIds = new Set(scenes.map((s) => s.id));
        for (const feat of json.features || []) {
          if (!existingIds.has(feat.id)) {
            const normalized = normalizeEarthSearchScene(feat);
            if (normalized) scenes.push(normalized);
          }
        }
      } else {
        warnings.push(`Earth Search STAC returned HTTP ${res.status}`);
      }
    } catch (err) {
      warnings.push(
        `Earth Search STAC request failed: ${err instanceof Error ? err.message : 'Network error'}`
      );
    }
  }

  scenes.sort((a, b) => (a.datetime < b.datetime ? 1 : -1));

  const payload: SatelliteSearchResponse = {
    lakeId: lake.id,
    scenes,
    queriedProviders,
    warnings,
    queriedAt: new Date().toISOString(),
  };

  STAC_CACHE.set(cacheKey, {
    expiresAt: Date.now() + 10 * 60 * 1000,
    data: payload,
  });

  return payload;
}

interface RawWaybackEntry {
  itemTitle?: string;
  itemURL?: string;
}

export async function getWaybackReleases(): Promise<{
  releases: WaybackRelease[];
  error?: string;
}> {
  if (WAYBACK_CACHE && WAYBACK_CACHE.expiresAt > Date.now()) {
    return { releases: WAYBACK_CACHE.releases };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(
      'https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json',
      {
        headers: { 'User-Agent': 'JALRAKSH-AI/1.0' },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      return { releases: [], error: `Esri Wayback config returned HTTP ${res.status}` };
    }

    const raw = (await res.json()) as Record<string, RawWaybackEntry>;
    const releases: WaybackRelease[] = [];

    for (const [releaseNumStr, entry] of Object.entries(raw)) {
      const releaseNum = Number(releaseNumStr);
      if (!Number.isFinite(releaseNum) || !entry?.itemTitle || !entry?.itemURL) continue;
      // Extract YYYY-MM-DD from title like "World Imagery (Wayback 2024-06-27)"
      const match = entry.itemTitle.match(/(\d{4}-\d{2}-\d{2})/);
      if (!match) continue; // undated releases would sort as "newest" and break the default Older/Recent pair
      const date = match[1];
      const tileUrl = entry.itemURL
        .replace('{level}', '{z}')
        .replace('{row}', '{y}')
        .replace('{col}', '{x}');
      releases.push({
        releaseNum,
        date,
        title: entry.itemTitle,
        tileUrl,
      });
    }

    releases.sort((a, b) => (a.date < b.date ? 1 : -1));
    WAYBACK_CACHE = {
      expiresAt: Date.now() + 60 * 60 * 1000,
      releases,
    };
    return { releases };
  } catch (err) {
    return {
      releases: [],
      error: err instanceof Error ? err.message : 'Unable to fetch Esri Wayback catalog',
    };
  }
}
