import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { HYDERABAD_LAKES, getLakeById } from './server/data/hyderabadLakes';
import {
  addObservation,
  getAlerts,
  getObservations,
  touchRefreshTimestamp,
  updateObservationVerification,
} from './server/services/observationStore';
import { getLakeBoundary, saveOfficialFtlBoundary } from './server/services/osmBoundaryService';
import {
  getProviderStatuses,
  getWaybackReleases,
  searchSatelliteScenes,
} from './server/services/stacService';
import type { EncroachmentClassification, VerificationStatus } from './src/types/jalraksh';

dotenv.config();

const PORT = 3000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const VALID_CLASSIFICATIONS: EncroachmentClassification[] = [
  'Detected land-use change',
  'Potential encroachment',
  'Officially documented encroachment',
  'Verified encroachment',
];

const VALID_VERIFICATIONS: VerificationStatus[] = [
  'Unverified Observation',
  'Under Technical Review',
  'Officially Documented',
  'Verified',
];

const ALLOWED_PREVIEW_HOSTS = new Set([
  'planetarycomputer.microsoft.com',
  'earth-search.aws.element84.com',
  'landsatlook.usgs.gov',
  'sentinel-cogs.s3.us-west-2.amazonaws.com',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'JALRAKSH AI API', timestamp: new Date().toISOString() });
  });

  app.get('/api/providers/status', (_req, res) => {
    res.json({
      providers: getProviderStatuses(),
      checkedAt: new Date().toISOString(),
    });
  });

  app.get('/api/lakes', (_req, res) => {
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

  app.get('/api/lakes/:id/boundary', async (req, res) => {
    const lake = getLakeById(req.params.id);
    if (!lake) {
      res.status(404).json({ error: 'Lake not found' });
      return;
    }
    const force = req.query.refresh === '1';
    try {
      const boundary = await getLakeBoundary(lake, force);
      res.json(boundary);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to resolve lake boundary',
      });
    }
  });

  app.post('/api/lakes/:id/boundary', (req, res) => {
    const lake = getLakeById(req.params.id);
    if (!lake) {
      res.status(404).json({ error: 'Lake not found' });
      return;
    }
    const { geojson, sourceLabel } = req.body as {
      geojson?: unknown;
      sourceLabel?: unknown;
    };

    if (
      !geojson ||
      typeof geojson !== 'object' ||
      (geojson as { type?: string }).type !== 'FeatureCollection' ||
      !Array.isArray((geojson as { features?: unknown[] }).features) ||
      (geojson as { features: unknown[] }).features.length === 0
    ) {
      res.status(400).json({ error: 'Valid GeoJSON FeatureCollection with at least one feature is required' });
      return;
    }

    const label =
      typeof sourceLabel === 'string' && sourceLabel.trim().length > 0
        ? sourceLabel.trim().slice(0, 160)
        : 'Uploaded Official FTL Boundary (GeoJSON)';

    const saved = saveOfficialFtlBoundary(
      lake,
      geojson as GeoJSON.FeatureCollection,
      label
    );
    res.status(201).json(saved);
  });

  app.get('/api/satellite/scenes', async (req, res) => {
    const lakeId = String(req.query.lakeId || '');
    const lake = getLakeById(lakeId);
    if (!lake) {
      res.status(400).json({ error: 'Valid lakeId query parameter is required' });
      return;
    }

    const startDate = String(req.query.startDate || '2015-01-01');
    const endDate = String(req.query.endDate || new Date().toISOString().slice(0, 10));
    if (!DATE_RE.test(startDate) || !DATE_RE.test(endDate)) {
      res.status(400).json({ error: 'startDate and endDate must be YYYY-MM-DD' });
      return;
    }

    const rawCloud = Number(req.query.maxCloud ?? 40);
    const maxCloudCover = Number.isFinite(rawCloud)
      ? Math.max(0, Math.min(100, rawCloud))
      : 40;

    const rawCollections = String(req.query.collections || 'sentinel-2-l2a,landsat-c2-l2')
      .split(',')
      .map((s) => s.trim())
      .filter(
        (c): c is 'sentinel-2-l2a' | 'landsat-c2-l2' =>
          c === 'sentinel-2-l2a' || c === 'landsat-c2-l2'
      );

    const collections: Array<'sentinel-2-l2a' | 'landsat-c2-l2'> =
      rawCollections.length > 0 ? rawCollections : ['sentinel-2-l2a', 'landsat-c2-l2'];

    const rawLimit = Number(req.query.limit ?? 24);
    const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(40, rawLimit)) : 24;

    try {
      const result = await searchSatelliteScenes({
        lake,
        startDate,
        endDate,
        maxCloudCover,
        collections,
        limit,
      });
      res.json(result);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Satellite catalog query failed',
      });
    }
  });

  app.get('/api/satellite/wayback', async (_req, res) => {
    const data = await getWaybackReleases();
    res.json(data);
  });

  // SSRF-safe allowlisted image proxy for STAC scene preview thumbnails
  app.get('/api/satellite/preview', async (req, res) => {
    const rawUrl = String(req.query.url || '');
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid preview URL' });
      return;
    }

    if (parsed.protocol !== 'https:' || !ALLOWED_PREVIEW_HOSTS.has(parsed.hostname)) {
      res.status(403).json({ error: 'Preview host is not in allowlist' });
      return;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const upstream = await fetch(parsed.toString(), {
        headers: { 'User-Agent': 'JALRAKSH-AI/1.0' },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!upstream.ok) {
        res.status(upstream.status).json({ error: 'Upstream preview unavailable' });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'image/png';
      if (!contentType.startsWith('image/')) {
        res.status(415).json({ error: 'Upstream resource is not an image' });
        return;
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch {
      res.status(504).json({ error: 'Preview fetch timed out' });
    }
  });

  app.get('/api/encroachments', (req, res) => {
    const lakeId = typeof req.query.lakeId === 'string' ? req.query.lakeId : undefined;
    res.json({ observations: getObservations(lakeId) });
  });

  app.post('/api/encroachments', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const lakeId = String(body.lakeId || '');
    const locationDescription = String(body.locationDescription || '');
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const observationDate = String(body.observationDate || '');
    const changeCategory = String(body.changeCategory || '');
    const classification = String(body.classification || '') as EncroachmentClassification;
    const confidenceLevel = String(body.confidenceLevel || '') as 'High' | 'Moderate' | 'Low';
    const supportingSource = String(body.supportingSource || '');
    const evidenceSummary = String(body.evidenceSummary || '');
    const satelliteReference =
      typeof body.satelliteReference === 'string' ? body.satelliteReference : undefined;

    if (!getLakeById(lakeId)) {
      res.status(400).json({ error: 'Valid lakeId is required' });
      return;
    }
    if (!DATE_RE.test(observationDate)) {
      res.status(400).json({ error: 'observationDate must be YYYY-MM-DD' });
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 16 || lat > 19 || lng < 77 || lng > 80) {
      res.status(400).json({ error: 'Coordinates must lie within Telangana/Hyderabad bounds' });
      return;
    }
    if (!VALID_CLASSIFICATIONS.includes(classification)) {
      res.status(400).json({ error: 'Invalid encroachment classification' });
      return;
    }
    if (!locationDescription.trim() || !supportingSource.trim() || !evidenceSummary.trim()) {
      res.status(400).json({ error: 'Location description, supporting source, and evidence summary are required' });
      return;
    }

    const validCategories = [
      'New construction',
      'Built-up expansion',
      'Vegetation loss',
      'Water spread reduction',
      'FTL buffer change',
      'Land-use conversion',
    ];
    if (!validCategories.includes(changeCategory)) {
      res.status(400).json({ error: 'Invalid changeCategory' });
      return;
    }

    const validConfidence = ['High', 'Moderate', 'Low'];
    if (!validConfidence.includes(confidenceLevel)) {
      res.status(400).json({ error: 'Invalid confidenceLevel' });
      return;
    }

    try {
      const created = addObservation({
        lakeId,
        locationDescription,
        lat,
        lng,
        observationDate,
        changeCategory: changeCategory as Parameters<typeof addObservation>[0]['changeCategory'],
        classification,
        confidenceLevel,
        supportingSource,
        evidenceSummary,
        satelliteReference,
      });
      res.status(201).json({ observation: created });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to create observation',
      });
    }
  });

  app.patch('/api/encroachments/:id', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const verificationStatus = String(body.verificationStatus || '') as VerificationStatus;
    const classification =
      typeof body.classification === 'string'
        ? (body.classification as EncroachmentClassification)
        : undefined;

    if (!VALID_VERIFICATIONS.includes(verificationStatus)) {
      res.status(400).json({ error: 'Invalid verificationStatus' });
      return;
    }
    if (classification && !VALID_CLASSIFICATIONS.includes(classification)) {
      res.status(400).json({ error: 'Invalid classification' });
      return;
    }

    const updated = updateObservationVerification(
      req.params.id,
      verificationStatus,
      classification
    );
    if (!updated) {
      res.status(404).json({ error: 'Observation not found' });
      return;
    }
    res.json({ observation: updated });
  });

  app.get('/api/alerts', (_req, res) => {
    res.json(getAlerts());
  });

  app.post('/api/alerts/refresh', (_req, res) => {
    const lastRefreshedAt = touchRefreshTimestamp();
    res.json({ ...getAlerts(), lastRefreshedAt });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JALRAKSH AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
