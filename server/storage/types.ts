import type {
  EncroachmentObservation,
  EnvironmentalAlert,
  LakeBoundaryPayload,
} from '../../src/types/jalraksh';

export class StorageUnavailableError extends Error {
  readonly status = 503;
  constructor(message = 'Persistent storage is not configured on this deployment. Writes are disabled.') {
    super(message);
    this.name = 'StorageUnavailableError';
  }
}

export type ObservationPatch = Partial<
  Pick<EncroachmentObservation, 'verificationStatus' | 'classification' | 'sourceUrl' | 'citationStatus'>
>;

/** Storage abstraction. Implementations: Supabase (production), in-memory/file (dev + tests). */
export interface RecordStore {
  readonly kind: 'supabase' | 'file' | 'memory' | 'seed-readonly';
  readonly writable: boolean;
  listObservations(lakeId?: string): Promise<EncroachmentObservation[]>;
  getObservation(id: string): Promise<EncroachmentObservation | null>;
  insertObservation(record: EncroachmentObservation): Promise<EncroachmentObservation>;
  updateObservation(id: string, patch: ObservationPatch): Promise<EncroachmentObservation | null>;
  listAlerts(): Promise<EnvironmentalAlert[]>;
  /** ISO timestamp of the most recent change to any record. */
  getLastUpdatedAt(): Promise<string>;
  getBoundary(lakeId: string): Promise<LakeBoundaryPayload | null>;
  upsertBoundary(payload: LakeBoundaryPayload): Promise<LakeBoundaryPayload>;
  /** Cheap round-trip used by health checks and the daily keep-alive cron. */
  ping(): Promise<void>;
}
