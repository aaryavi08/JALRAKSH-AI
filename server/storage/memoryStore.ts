import fs from 'fs';
import path from 'path';
import type {
  EncroachmentObservation,
  EnvironmentalAlert,
  LakeBoundaryPayload,
} from '../../src/types/jalraksh';
import { SEED_ALERTS, SEED_CREATED_AT, SEED_OBSERVATIONS } from '../data/seedRecords.js';
import { StorageUnavailableError, type ObservationPatch, type RecordStore } from './types.js';

interface PersistedState {
  observations: EncroachmentObservation[];
  alerts: EnvironmentalAlert[];
  boundaries: Record<string, LakeBoundaryPayload>;
  lastUpdatedAt: string;
}

export interface MemoryStoreOptions {
  /** When false every write throws StorageUnavailableError (used on Vercel before Supabase is set up). */
  writable?: boolean;
  /** Optional JSON file for local development persistence. Never used on Vercel. */
  filePath?: string;
  kind?: RecordStore['kind'];
}

export class MemoryStore implements RecordStore {
  readonly kind: RecordStore['kind'];
  readonly writable: boolean;
  private state: PersistedState;
  private readonly filePath?: string;

  constructor(opts: MemoryStoreOptions = {}) {
    this.writable = opts.writable ?? true;
    this.filePath = opts.filePath;
    this.kind = opts.kind ?? (opts.filePath ? 'file' : 'memory');
    this.state = this.load();
  }

  private seed(): PersistedState {
    return {
      observations: structuredClone(SEED_OBSERVATIONS),
      alerts: structuredClone(SEED_ALERTS),
      boundaries: {},
      lastUpdatedAt: SEED_CREATED_AT,
    };
  }

  private load(): PersistedState {
    if (this.filePath) {
      try {
        if (fs.existsSync(this.filePath)) {
          const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf-8')) as Partial<PersistedState>;
          if (Array.isArray(parsed.observations) && Array.isArray(parsed.alerts)) {
            return {
              observations: parsed.observations,
              alerts: parsed.alerts,
              boundaries: parsed.boundaries ?? {},
              lastUpdatedAt: parsed.lastUpdatedAt ?? SEED_CREATED_AT,
            };
          }
        }
      } catch {
        // fall through to seed
      }
    }
    return this.seed();
  }

  private persist(): void {
    this.state.lastUpdatedAt = new Date().toISOString();
    if (!this.filePath) return;
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch {
      // Local dev persistence is best-effort.
    }
  }

  private assertWritable(): void {
    if (!this.writable) throw new StorageUnavailableError();
  }

  async listObservations(lakeId?: string) {
    const all = this.state.observations;
    return structuredClone(lakeId ? all.filter((o) => o.lakeId === lakeId) : all);
  }

  async getObservation(id: string) {
    const found = this.state.observations.find((o) => o.id === id);
    return found ? structuredClone(found) : null;
  }

  async insertObservation(record: EncroachmentObservation) {
    this.assertWritable();
    this.state.observations = [structuredClone(record), ...this.state.observations];
    this.persist();
    return structuredClone(record);
  }

  async updateObservation(id: string, patch: ObservationPatch) {
    this.assertWritable();
    const idx = this.state.observations.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    this.state.observations[idx] = { ...this.state.observations[idx], ...patch };
    this.persist();
    return structuredClone(this.state.observations[idx]);
  }

  async listAlerts() {
    return structuredClone(this.state.alerts);
  }

  async getLastUpdatedAt() {
    return this.state.lastUpdatedAt;
  }

  async getBoundary(lakeId: string) {
    const b = this.state.boundaries[lakeId];
    return b ? structuredClone(b) : null;
  }

  async upsertBoundary(payload: LakeBoundaryPayload) {
    this.assertWritable();
    this.state.boundaries[payload.lakeId] = structuredClone(payload);
    this.persist();
    return structuredClone(payload);
  }

  async ping() {
    /* always healthy */
  }
}
