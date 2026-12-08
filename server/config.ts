/**
 * Central, server-only configuration. Nothing in this file is ever bundled into the frontend.
 * Secrets (ADMIN_TOKEN, SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET) must only be set as server
 * environment variables (Vercel project settings or a local, git-ignored .env file).
 */
export const config = {
  get isVercel(): boolean {
    return Boolean(process.env.VERCEL);
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  },
  get adminToken(): string {
    return (process.env.ADMIN_TOKEN || '').trim();
  },
  get supabaseUrl(): string {
    return (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  },
  get supabaseServiceKey(): string {
    return (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  },
  get cronSecret(): string {
    return (process.env.CRON_SECRET || '').trim();
  },
};

/** Minimum length enforced for the shared admin token (fail closed when shorter). */
export const MIN_ADMIN_TOKEN_LENGTH = 24;
