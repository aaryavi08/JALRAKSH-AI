import { getAdminToken } from './adminAuth';
import type {
  EncroachmentClassification,
  EncroachmentObservation,
  EnvironmentalAlert,
  LakeBoundaryPayload,
  LakeHealthAnalysis,
  LakeRecord,
  ProviderStatusItem,
  SatelliteSearchResponse,
  VerificationStatus,
  WaybackRelease,
} from '../types/jalraksh';

async function fetchJson<T>(url: string, init?: RequestInit & { admin?: boolean }): Promise<T> {
  const { admin, ...rest } = init ?? {};
  const headers = new Headers(rest.headers);
  if (admin) {
    const token = getAdminToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, { ...rest, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Ignore parse error
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getLakes: () => fetchJson<{ lakes: LakeRecord[] }>('/api/lakes'),

  getProvidersStatus: () =>
    fetchJson<{ providers: ProviderStatusItem[]; checkedAt: string }>('/api/providers/status'),

  getLakeBoundary: (lakeId: string, refresh = false) =>
    fetchJson<LakeBoundaryPayload>(
      `/api/lakes/${encodeURIComponent(lakeId)}/boundary${refresh ? '?refresh=1' : ''}`,
      { admin: refresh }
    ),

  /** Validates a candidate admin token against the server without persisting anything. */
  verifyAdminToken: async (token: string): Promise<void> => {
    const res = await fetch('/api/admin/session', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) return;
    let message = `Admin check failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  },

  uploadFtlBoundary: (
    lakeId: string,
    geojson: GeoJSON.FeatureCollection,
    sourceLabel: string,
    sourceUrl: string
  ) =>
    fetchJson<LakeBoundaryPayload>(`/api/lakes/${encodeURIComponent(lakeId)}/boundary`, {
      method: 'POST',
      admin: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ geojson, sourceLabel, sourceUrl }),
    }),

  searchSatelliteScenes: (params: {
    lakeId: string;
    startDate: string;
    endDate: string;
    maxCloud?: number;
    collections?: Array<'sentinel-2-l2a' | 'landsat-c2-l2'>;
    limit?: number;
  }) => {
    const sp = new URLSearchParams({
      lakeId: params.lakeId,
      startDate: params.startDate,
      endDate: params.endDate,
      maxCloud: String(params.maxCloud ?? 40),
      limit: String(params.limit ?? 24),
    });
    if (params.collections && params.collections.length > 0) {
      sp.set('collections', params.collections.join(','));
    }
    return fetchJson<SatelliteSearchResponse>(`/api/satellite/scenes?${sp.toString()}`);
  },

  getWaybackReleases: () =>
    fetchJson<{ releases: WaybackRelease[]; error?: string }>('/api/satellite/wayback'),

  getEncroachments: (lakeId?: string) =>
    fetchJson<{ observations: EncroachmentObservation[] }>(
      lakeId ? `/api/encroachments?lakeId=${encodeURIComponent(lakeId)}` : '/api/encroachments'
    ),

  createEncroachment: (payload: {
    lakeId: string;
    locationDescription: string;
    lat: number;
    lng: number;
    observationDate: string;
    changeCategory: EncroachmentObservation['changeCategory'];
    classification: EncroachmentClassification;
    confidenceLevel: EncroachmentObservation['confidenceLevel'];
    supportingSource: string;
    evidenceSummary: string;
    satelliteReference?: string;
    sourceUrl?: string;
  }) =>
    fetchJson<{ observation: EncroachmentObservation }>('/api/encroachments', {
      method: 'POST',
      admin: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  updateEncroachmentVerification: (
    id: string,
    verificationStatus: VerificationStatus,
    classification?: EncroachmentClassification,
    sourceUrl?: string
  ) =>
    fetchJson<{ observation: EncroachmentObservation }>(
      `/api/encroachments/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        admin: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationStatus, classification, sourceUrl }),
      }
    ),

  getAlerts: () =>
    fetchJson<{ alerts: EnvironmentalAlert[]; lastRefreshedAt: string }>('/api/alerts'),

  /** Evidence-grounded Gemini brief for one lake (server-side key; may take several seconds). */
  analyzeLakeHealth: (lakeId: string) =>
    fetchJson<LakeHealthAnalysis>(`/api/lakes/${encodeURIComponent(lakeId)}/ai-analysis`, {
      method: 'POST',
    }),

  refreshAlerts: () =>
    fetchJson<{ alerts: EnvironmentalAlert[]; lastRefreshedAt: string }>('/api/alerts/refresh', {
      method: 'POST',
    }),
};

export const analyzeLakeHealth = (lakeId: string) => api.analyzeLakeHealth(lakeId);
