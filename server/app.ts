import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { HYDERABAD_LAKES, getLakeById } from './data/hyderabadLakes.js';
import { createRateLimiter } from './security/rateLimit.js';
import { hasValidAdminToken, isAdminConfigured, requireAdmin } from './security/adminAuth.js';
import {
  ValidationError,
  isRealDate,
  parseHttpsUrl,
  requireText,
  validateBoundaryGeoJson,
} from './security/validation.js';
import { getLakeBoundary, saveOfficialFtlBoundary } from './services/osmBoundaryService.js';
import { createObservation, updateVerification } from './services/recordsService.js';
import { getProviderStatuses, getWaybackReleases, searchSatelliteScenes } from './services/stacService.js';
import { AiNotConfiguredError, AiUpstreamError, analyzeLakeHealth } from './services/aiAnalystService.js';
import { getStore } from './storage/index.js';
import { StorageUnavailableError, type RecordStore } from './storage/types.js';

const ALLOWED_PREVIEW_HOSTS = new Set([
  'planetarycomputer.microsoft.com',
  'earth-search.aws.element84.com',
  'landsatlook.usgs.gov',
  'sentinel-cogs.s3.us-west-2.amazonaws.com',
]);
const MAX_PREVIEW_BYTES = 5 * 1024 * 1024;

/** Wrap async handlers so rejected promises reach the error middleware (Express 4 does not do this). */
const wrap =
  (fn: (req: Request, res: Response) => Promise<void> | void): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res)).catch(next);
  };

export interface CreateAppOptions {
  store?: RecordStore;
}

export function createApp(opts: CreateAppOptions = {}) {
  const app = express();
  const store = () => opts.store ?? getStore();

  app.disable('x-powered-by');
  // Vercel terminates TLS and appends the real client address as the last X-Forwarded-For hop.
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  const generalLimiter = createRateLimiter({ windowMs: 60_000, max: 240, name: 'general' });
  const heavyLimiter = createRateLimiter({ windowMs: 60_000, max: 40, name: 'heavy' });
  const writeLimiter = createRateLimiter({ windowMs: 60_000, max: 30, name: 'write' });
  // Gemini calls spend a paid quota, so the AI route also gets its own, much stricter limiter.
  const aiLimiter = createRateLimiter({ windowMs: 60_000, max: 6, name: 'ai' });
  app.use('/api', generalLimiter.middleware);

  // The official-boundary upload may carry a large GeoJSON; give that single route a larger limit.
  // (express.json skips already-parsed bodies, so this must be registered before the global parser.)
  app.use('/api/lakes/:id/boundary', express.json({ limit: '3mb' }));
  app.use(express.json({ limit: '100kb' }));

  // ---------------------------------------------------------------- health & admin
  app.get(
    '/api/health',
    wrap(async (req, res) => {
      const body: Record<string, unknown> = {
        ok: true,
        service: 'JALRAKSH AI API',
        timestamp: new Date().toISOString(),
        storage: { kind: store().kind, writable: store().writable },
        adminConfigured: isAdminConfigured(),
      };
      // ?db=1 performs a real database round-trip. The daily Vercel Cron job calls this so that a
      // Supabase Free project is not auto-paused for inactivity.
      if (req.query.db === '1') {
        try {
          await store().ping();
          body.database = 'ok';
        } catch {
          body.ok = false;
          body.database = 'unreachable';
          res.status(503);
        }
      }
      res.json(body);
    })
  );

  app.get('/api/admin/session', requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });

  app.get(
    '/api/providers/status',
    wrap(async (_req, res) => {
      res.json({
        providers: getProviderStatuses({ kind: store().kind, writable: store().writable }),
        checkedAt: new Date().toISOString(),
      });
    })
  );

  // ---------------------------------------------------------------- lakes & boundaries
  app.get('/api/lakes', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json({ lakes: HYDERABAD_LAKES });
  });

  app.get('/api/lakes/:id', (req, res) => {
    const lake = getLakeById(req.params.id);
    if (!lake) {
      res.status(404).json({ error: 'Lake not found' });
      return;
    }
    res.json({ lake });
  });

  app.get(
    '/api/lakes/:id/boundary',
    heavyLimiter.middleware,
    wrap(async (req, res) => {
      const lake = getLakeById(req.params.id);
      if (!lake) {
        res.status(404).json({ error: 'Lake not found' });
        return;
      }
      // ?refresh=1 triggers live upstream (Nominatim/Overpass) lookups, so only admins may force it.
      // For everyone else the parameter is ignored and the normal cached result is returned.
      const force = req.query.refresh === '1' && hasValidAdminToken(req);
      res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60');
      res.json(await getLakeBoundary(lake, store(), force));
    })
  );

  app.post(
    '/api/lakes/:id/boundary',
    requireAdmin,
    writeLimiter.middleware,
    wrap(async (req, res) => {
      const lake = getLakeById(req.params.id);
      if (!lake) {
        res.status(404).json({ error: 'Lake not found' });
        return;
      }
      const body = (req.body ?? {}) as Record<string, unknown>;
      const geojson = validateBoundaryGeoJson(body.geojson);
      const sourceLabel = requireText(body.sourceLabel, 'sourceLabel', 5, 160);
      // An "official FTL" boundary must point to the official publication it came from.
      const sourceUrl = parseHttpsUrl(body.sourceUrl, 'sourceUrl');
      res.status(201).json(await saveOfficialFtlBoundary(lake, store(), geojson, sourceLabel, sourceUrl));
    })
  );

  // ---------------------------------------------------------------- satellite catalogs
  app.get(
    '/api/satellite/scenes',
    heavyLimiter.middleware,
    wrap(async (req, res) => {
      const lake = getLakeById(String(req.query.lakeId || ''));
      if (!lake) {
        res.status(400).json({ error: 'Valid lakeId query parameter is required' });
        return;
      }
      const startDate = String(req.query.startDate || '2015-01-01');
      const endDate = String(req.query.endDate || new Date().toISOString().slice(0, 10));
      if (!isRealDate(startDate) || !isRealDate(endDate)) {
        res.status(400).json({ error: 'startDate and endDate must be real dates in YYYY-MM-DD format' });
        return;
      }
      if (startDate > endDate) {
        res.status(400).json({ error: 'startDate must not be after endDate' });
        return;
      }
      if (startDate < '1982-01-01') {
        res.status(400).json({ error: 'startDate must be 1982-01-01 or later (no Landsat/Sentinel archive earlier)' });
        return;
      }

      const rawCloud = Number(req.query.maxCloud ?? 40);
      const maxCloudCover = Number.isFinite(rawCloud) ? Math.max(0, Math.min(100, rawCloud)) : 40;
      const rawCollections = String(req.query.collections || 'sentinel-2-l2a,landsat-c2-l2')
        .split(',')
        .map((s) => s.trim())
        .filter((c): c is 'sentinel-2-l2a' | 'landsat-c2-l2' => c === 'sentinel-2-l2a' || c === 'landsat-c2-l2');
      const collections: Array<'sentinel-2-l2a' | 'landsat-c2-l2'> =
        rawCollections.length > 0 ? rawCollections : ['sentinel-2-l2a', 'landsat-c2-l2'];
      const rawLimit = Number(req.query.limit ?? 24);
      const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(40, rawLimit)) : 24;

      try {
        res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=600');
        res.json(await searchSatelliteScenes({ lake, startDate, endDate, maxCloudCover, collections, limit }));
      } catch (err) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({ error: err instanceof Error ? err.message : 'Satellite catalog query failed' });
      }
    })
  );

  app.get(
    '/api/satellite/wayback',
    heavyLimiter.middleware,
    wrap(async (_req, res) => {
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
      res.json(await getWaybackReleases());
    })
  );

  // SSRF-safe, allow-listed image proxy for STAC preview thumbnails. Every redirect hop is re-validated.
  app.get(
    '/api/satellite/preview',
    heavyLimiter.middleware,
    wrap(async (req, res) => {
      let current: URL;
      try {
        current = new URL(String(req.query.url || ''));
      } catch {
        res.status(400).json({ error: 'Invalid preview URL' });
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12_000);
      try {
        for (let hop = 0; hop < 4; hop += 1) {
          if (current.protocol !== 'https:' || !ALLOWED_PREVIEW_HOSTS.has(current.hostname)) {
            res.status(403).json({ error: 'Preview host is not in allowlist' });
            return;
          }
          const upstream = await fetch(current.toString(), {
            headers: { 'User-Agent': 'JALRAKSH-AI/1.0' },
            signal: controller.signal,
            redirect: 'manual',
          });

          if (upstream.status >= 300 && upstream.status < 400) {
            const loc = upstream.headers.get('location');
            if (!loc) break;
            current = new URL(loc, current);
            continue;
          }
          if (!upstream.ok) {
            res.status(upstream.status === 404 ? 404 : 502).json({ error: 'Upstream preview unavailable' });
            return;
          }
          const contentType = upstream.headers.get('content-type') || '';
          if (!contentType.startsWith('image/')) {
            res.status(415).json({ error: 'Upstream resource is not an image' });
            return;
          }
          const declared = Number(upstream.headers.get('content-length') || 0);
          if (declared > MAX_PREVIEW_BYTES) {
            res.status(413).json({ error: 'Preview image too large' });
            return;
          }
          const buf = Buffer.from(await upstream.arrayBuffer());
          if (buf.byteLength > MAX_PREVIEW_BYTES) {
            res.status(413).json({ error: 'Preview image too large' });
            return;
          }
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
          res.send(buf);
          return;
        }
        res.status(502).json({ error: 'Too many redirects from upstream preview' });
      } catch {
        res.status(504).json({ error: 'Preview fetch failed or timed out' });
      } finally {
        clearTimeout(timer);
      }
    })
  );

  // ---------------------------------------------------------------- encroachment observations
  app.get(
    '/api/encroachments',
    wrap(async (req, res) => {
      const lakeId = typeof req.query.lakeId === 'string' ? req.query.lakeId.slice(0, 80) : undefined;
      res.json({ observations: await store().listObservations(lakeId) });
    })
  );

  app.post(
    '/api/encroachments',
    requireAdmin,
    writeLimiter.middleware,
    wrap(async (req, res) => {
      const observation = await createObservation(store(), (req.body ?? {}) as Record<string, unknown>);
      res.status(201).json({ observation });
    })
  );

  app.patch(
    '/api/encroachments/:id',
    requireAdmin,
    writeLimiter.middleware,
    wrap(async (req, res) => {
      const id = requireText(req.params.id, 'id', 1, 100);
      const updated = await updateVerification(store(), id, (req.body ?? {}) as Record<string, unknown>);
      if (!updated) {
        res.status(404).json({ error: 'Observation not found' });
        return;
      }
      res.json({ observation: updated });
    })
  );

  // ---------------------------------------------------------------- alerts (read-only)
  const sendAlerts: RequestHandler = wrap(async (_req, res) => {
    res.json({ alerts: await store().listAlerts(), lastRefreshedAt: await store().getLastUpdatedAt() });
  });
  app.get('/api/alerts', sendAlerts);
  // Kept for UI compatibility: "refresh" simply re-reads stored alerts. It no longer writes anything,
  // and it does NOT run automated detection (none exists yet).
  app.post('/api/alerts/refresh', sendAlerts);

  // ---------------------------------------------------------------- AI lake health analyst
  app.post(
    '/api/lakes/:id/ai-analysis',
    heavyLimiter.middleware,
    aiLimiter.middleware,
    wrap(async (req, res) => {
      const lake = getLakeById(req.params.id);
      if (!lake) {
        res.status(404).json({ error: 'Lake not found' });
        return;
      }
      try {
        res.json(await analyzeLakeHealth(lake, store()));
      } catch (err) {
        if (err instanceof AiNotConfiguredError) {
          res.status(503).json({ error: err.message });
          return;
        }
        if (err instanceof AiUpstreamError) {
          res.status(502).json({ error: err.message });
          return;
        }
        throw err;
      }
    })
  );

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // ---------------------------------------------------------------- error handling
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const e = err as { status?: number; type?: string; message?: string };
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof StorageUnavailableError) {
      res.status(503).json({ error: err.message });
      return;
    }
    if (e?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Request body is too large' });
      return;
    }
    if (e?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Request body is not valid JSON' });
      return;
    }
    console.error('[api] unhandled error:', err instanceof Error ? err.stack || err.message : err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
