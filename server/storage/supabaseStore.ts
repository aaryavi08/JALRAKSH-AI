import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  EncroachmentObservation,
  EnvironmentalAlert,
  LakeBoundaryPayload,
} from '../../src/types/jalraksh';
import type { ObservationPatch, RecordStore } from './types.js';

type Row = Record<string, unknown>;

const iso = (v: unknown): string => {
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? String(v) : d.toISOString();
};

function rowToObservation(r: Row): EncroachmentObservation {
  return {
    id: String(r.id),
    lakeId: String(r.lake_id),
    lakeName: String(r.lake_name),
    locationDescription: String(r.location_description),
    coordinates: { lat: Number(r.lat), lng: Number(r.lng) },
    observationDate: String(r.observation_date).slice(0, 10),
    changeCategory: r.change_category as EncroachmentObservation['changeCategory'],
    classification: r.classification as EncroachmentObservation['classification'],
    confidenceLevel: r.confidence_level as EncroachmentObservation['confidenceLevel'],
    supportingSource: String(r.supporting_source),
    evidenceSummary: String(r.evidence_summary),
    satelliteReference: r.satellite_reference ? String(r.satellite_reference) : undefined,
    sourceUrl: r.source_url ? String(r.source_url) : null,
    citationStatus: r.citation_status as EncroachmentObservation['citationStatus'],
    verificationStatus: r.verification_status as EncroachmentObservation['verificationStatus'],
    createdAt: iso(r.created_at),
  };
}

function observationToRow(o: EncroachmentObservation): Row {
  return {
    id: o.id,
    lake_id: o.lakeId,
    lake_name: o.lakeName,
    location_description: o.locationDescription,
    lat: o.coordinates.lat,
    lng: o.coordinates.lng,
    observation_date: o.observationDate,
    change_category: o.changeCategory,
    classification: o.classification,
    confidence_level: o.confidenceLevel,
    supporting_source: o.supportingSource,
    evidence_summary: o.evidenceSummary,
    satellite_reference: o.satelliteReference ?? null,
    source_url: o.sourceUrl,
    citation_status: o.citationStatus,
    verification_status: o.verificationStatus,
    created_at: o.createdAt,
  };
}

function rowToAlert(r: Row): EnvironmentalAlert {
  return {
    id: String(r.id),
    lakeId: String(r.lake_id),
    lakeName: String(r.lake_name),
    location: String(r.location),
    detectionDate: String(r.detection_date).slice(0, 10),
    category: r.category as EnvironmentalAlert['category'],
    title: String(r.title),
    evidence: String(r.evidence),
    satelliteImageRef: r.satellite_image_ref ? String(r.satellite_image_ref) : undefined,
    source: String(r.source),
    sourceUrl: r.source_url ? String(r.source_url) : null,
    citationStatus: r.citation_status as EnvironmentalAlert['citationStatus'],
    confidenceLevel: r.confidence_level as EnvironmentalAlert['confidenceLevel'],
    verificationStatus: r.verification_status as EnvironmentalAlert['verificationStatus'],
  };
}

function rowToBoundary(r: Row): LakeBoundaryPayload {
  return {
    lakeId: String(r.lake_id),
    sourceType: r.source_type as LakeBoundaryPayload['sourceType'],
    sourceLabel: String(r.source_label),
    sourceUrl: r.source_url ? String(r.source_url) : null,
    fetchedAt: iso(r.uploaded_at),
    osmId: r.osm_id ? String(r.osm_id) : undefined,
    isOfficialFtl: Boolean(r.is_official_ftl),
    geojson: r.geojson as GeoJSON.FeatureCollection,
  };
}

export class SupabaseStore implements RecordStore {
  readonly kind = 'supabase' as const;
  readonly writable = true;
  private readonly db: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    // Service-role key: server-side only. It bypasses Row Level Security, which is why RLS is enabled
    // with NO policies in supabase/schema.sql — the public anon key can read or write nothing.
    this.db = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  private fail(action: string, error: { message: string }): never {
    // Log full detail server-side only; callers receive a generic message.
    console.error(`[supabase] ${action} failed:`, error.message);
    throw new Error(`Storage error while trying to ${action}`);
  }

  async listObservations(lakeId?: string) {
    let q = this.db.from('observations').select('*').order('created_at', { ascending: false });
    if (lakeId) q = q.eq('lake_id', lakeId);
    const { data, error } = await q;
    if (error) this.fail('list observations', error);
    return (data as Row[]).map(rowToObservation);
  }

  async getObservation(id: string) {
    const { data, error } = await this.db.from('observations').select('*').eq('id', id).maybeSingle();
    if (error) this.fail('read observation', error);
    return data ? rowToObservation(data as Row) : null;
  }

  async insertObservation(record: EncroachmentObservation) {
    const { data, error } = await this.db.from('observations').insert(observationToRow(record)).select('*').single();
    if (error) this.fail('save observation', error);
    return rowToObservation(data as Row);
  }

  async updateObservation(id: string, patch: ObservationPatch) {
    const row: Row = { updated_at: new Date().toISOString() };
    if (patch.verificationStatus !== undefined) row.verification_status = patch.verificationStatus;
    if (patch.classification !== undefined) row.classification = patch.classification;
    if (patch.sourceUrl !== undefined) row.source_url = patch.sourceUrl;
    if (patch.citationStatus !== undefined) row.citation_status = patch.citationStatus;
    const { data, error } = await this.db.from('observations').update(row).eq('id', id).select('*').maybeSingle();
    if (error) this.fail('update observation', error);
    return data ? rowToObservation(data as Row) : null;
  }

  async listAlerts() {
    const { data, error } = await this.db.from('alerts').select('*').order('detection_date', { ascending: false });
    if (error) this.fail('list alerts', error);
    return (data as Row[]).map(rowToAlert);
  }

  async getLastUpdatedAt() {
    const [o, a, b] = await Promise.all([
      this.db.from('observations').select('updated_at').order('updated_at', { ascending: false }).limit(1),
      this.db.from('alerts').select('updated_at').order('updated_at', { ascending: false }).limit(1),
      this.db.from('lake_boundaries').select('uploaded_at').order('uploaded_at', { ascending: false }).limit(1),
    ]);
    const stamps = [
      (o.data as Row[] | null)?.[0]?.updated_at,
      (a.data as Row[] | null)?.[0]?.updated_at,
      (b.data as Row[] | null)?.[0]?.uploaded_at,
    ]
      .filter(Boolean)
      .map((v) => new Date(String(v)).getTime())
      .filter((n) => Number.isFinite(n));
    return new Date(stamps.length ? Math.max(...stamps) : 0).toISOString();
  }

  async getBoundary(lakeId: string) {
    const { data, error } = await this.db.from('lake_boundaries').select('*').eq('lake_id', lakeId).maybeSingle();
    if (error) this.fail('read boundary', error);
    return data ? rowToBoundary(data as Row) : null;
  }

  async upsertBoundary(p: LakeBoundaryPayload) {
    const { data, error } = await this.db
      .from('lake_boundaries')
      .upsert(
        {
          lake_id: p.lakeId,
          source_type: p.sourceType,
          source_label: p.sourceLabel,
          source_url: p.sourceUrl ?? null,
          is_official_ftl: p.isOfficialFtl,
          osm_id: p.osmId ?? null,
          geojson: p.geojson,
          uploaded_at: new Date().toISOString(),
        },
        { onConflict: 'lake_id' }
      )
      .select('*')
      .single();
    if (error) this.fail('save boundary', error);
    return rowToBoundary(data as Row);
  }

  async ping() {
    const { error } = await this.db.from('observations').select('id', { head: true, count: 'exact' }).limit(1);
    if (error) this.fail('reach the database', error);
  }
}
