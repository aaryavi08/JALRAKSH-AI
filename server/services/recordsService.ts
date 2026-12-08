import { randomUUID } from 'crypto';
import type {
  EncroachmentClassification,
  EncroachmentObservation,
  VerificationStatus,
} from '../../src/types/jalraksh';
import { getLakeById } from '../data/hyderabadLakes.js';
import {
  ValidationError,
  optionalHttpsUrl,
  optionalText,
  requireDate,
  requireEnum,
  requireNumberInRange,
  requireText,
  GEO_BOUNDS,
} from '../security/validation.js';
import type { RecordStore } from '../storage/types.js';

export const CLASSIFICATIONS: readonly EncroachmentClassification[] = [
  'Detected land-use change',
  'Potential encroachment',
  'Officially documented encroachment',
  'Verified encroachment',
];
export const VERIFICATIONS: readonly VerificationStatus[] = [
  'Unverified Observation',
  'Under Technical Review',
  'Officially Documented',
  'Verified',
];
export const CHANGE_CATEGORIES = [
  'New construction',
  'Built-up expansion',
  'Vegetation loss',
  'Water spread reduction',
  'FTL buffer change',
  'Land-use conversion',
] as const;
export const CONFIDENCE_LEVELS = ['High', 'Moderate', 'Low'] as const;

/** Classifications and statuses that make a legal / official claim and therefore need a public source link. */
const OFFICIAL_CLASSIFICATIONS = new Set<EncroachmentClassification>([
  'Officially documented encroachment',
  'Verified encroachment',
]);
const OFFICIAL_STATUSES = new Set<VerificationStatus>(['Officially Documented', 'Verified']);

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function createObservation(store: RecordStore, body: Record<string, unknown>): Promise<EncroachmentObservation> {
  const lakeId = requireText(body.lakeId, 'lakeId', 1, 80);
  const lake = getLakeById(lakeId);
  if (!lake) throw new ValidationError('Valid lakeId is required');

  const classification = requireEnum(body.classification, CLASSIFICATIONS, 'classification');
  const sourceUrl = optionalHttpsUrl(body.sourceUrl, 'sourceUrl');

  // Evidence discipline: a legal/official claim must link to a public source.
  if (OFFICIAL_CLASSIFICATIONS.has(classification) && !sourceUrl) {
    throw new ValidationError(
      `Classification "${classification}" requires a public https:// source URL (official notice, order, or record).`
    );
  }

  const record: EncroachmentObservation = {
    id: `obs-${randomUUID()}`,
    lakeId: lake.id,
    lakeName: lake.name,
    locationDescription: requireText(body.locationDescription, 'locationDescription', 3, 300),
    coordinates: {
      lat: requireNumberInRange(body.lat, 'lat', GEO_BOUNDS.minLat, GEO_BOUNDS.maxLat),
      lng: requireNumberInRange(body.lng, 'lng', GEO_BOUNDS.minLng, GEO_BOUNDS.maxLng),
    },
    observationDate: requireDate(body.observationDate, 'observationDate', { min: '1984-01-01', max: todayUtc() }),
    changeCategory: requireEnum(body.changeCategory, CHANGE_CATEGORIES, 'changeCategory'),
    classification,
    confidenceLevel: requireEnum(body.confidenceLevel, CONFIDENCE_LEVELS, 'confidenceLevel'),
    supportingSource: requireText(body.supportingSource, 'supportingSource', 3, 300),
    evidenceSummary: requireText(body.evidenceSummary, 'evidenceSummary', 10, 2000),
    satelliteReference: optionalText(body.satelliteReference, 'satelliteReference', 200),
    sourceUrl,
    citationStatus: sourceUrl ? 'cited' : 'needs_citation',
    // Never auto-verify. "Verified" is only reachable through an explicit, evidence-checked PATCH.
    verificationStatus: OFFICIAL_CLASSIFICATIONS.has(classification)
      ? classification === 'Verified encroachment'
        ? 'Under Technical Review'
        : 'Officially Documented'
      : 'Unverified Observation',
    createdAt: new Date().toISOString(),
  };

  return store.insertObservation(record);
}

export async function updateVerification(
  store: RecordStore,
  id: string,
  body: Record<string, unknown>
): Promise<EncroachmentObservation | null> {
  const verificationStatus = requireEnum(body.verificationStatus, VERIFICATIONS, 'verificationStatus');
  const classification =
    body.classification === undefined || body.classification === null
      ? undefined
      : requireEnum(body.classification, CLASSIFICATIONS, 'classification');
  const newSourceUrl = optionalHttpsUrl(body.sourceUrl, 'sourceUrl');

  const existing = await store.getObservation(id);
  if (!existing) return null;

  const effectiveUrl = newSourceUrl ?? existing.sourceUrl;
  const effectiveClassification = classification ?? existing.classification;
  const needsEvidence = OFFICIAL_STATUSES.has(verificationStatus) || OFFICIAL_CLASSIFICATIONS.has(effectiveClassification);

  if (needsEvidence && !effectiveUrl) {
    throw new ValidationError(
      'Setting an official or verified status/classification requires a public https:// source URL on the record.'
    );
  }

  return store.updateObservation(id, {
    verificationStatus,
    ...(classification ? { classification } : {}),
    ...(newSourceUrl ? { sourceUrl: newSourceUrl, citationStatus: 'cited' as const } : {}),
  });
}
