import path from 'path';
import { config } from '../config.js';
import { MemoryStore } from './memoryStore.js';
import { SupabaseStore } from './supabaseStore.js';
import type { RecordStore } from './types.js';

let cached: RecordStore | null = null;

/**
 * Store selection:
 *  1. SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set  -> Supabase (production).
 *  2. Not on Vercel, no Supabase                    -> local JSON file (development only).
 *  3. On Vercel, no Supabase                        -> read-only seed data; every write returns HTTP 503.
 */
export function getStore(): RecordStore {
  if (cached) return cached;
  if (config.supabaseUrl && config.supabaseServiceKey) {
    cached = new SupabaseStore(config.supabaseUrl, config.supabaseServiceKey);
  } else if (!config.isVercel) {
    cached = new MemoryStore({ filePath: path.resolve(process.cwd(), 'data', 'local-store.json') });
  } else {
    cached = new MemoryStore({ writable: false, kind: 'seed-readonly' });
  }
  return cached;
}
