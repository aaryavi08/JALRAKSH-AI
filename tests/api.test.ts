import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';

process.env.ADMIN_TOKEN = 'test-admin-token-0123456789abcdef';
delete process.env.VERCEL;

const { createApp } = await import('../server/app.js');
const { MemoryStore } = await import('../server/storage/memoryStore.js');

const TOKEN = process.env.ADMIN_TOKEN;
const auth = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };

function validObservation(over: Record<string, unknown> = {}) {
  return {
    lakeId: 'fox-sagar',
    locationDescription: 'Test margin',
    lat: 17.5162,
    lng: 78.4648,
    observationDate: '2025-01-10',
    changeCategory: 'New construction',
    classification: 'Detected land-use change',
    confidenceLevel: 'Low',
    supportingSource: 'Sentinel-2 comparison',
    evidenceSummary: 'Observed built-up change at the margin.',
    ...over,
  };
}

function squarePolygon() {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { name: 'test' },
        geometry: {
          type: 'Polygon',
          coordinates: [[[78.46, 17.51], [78.47, 17.51], [78.47, 17.52], [78.46, 17.52], [78.46, 17.51]]],
        },
      },
    ],
  };
}

describe('API security and integrity', () => {
  let base = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  const store = new MemoryStore();

  before(async () => {
    server = createApp({ store }).listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  after(() => server.close());

  it('serves public reads without a token', async () => {
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
    assert.equal((await fetch(`${base}/api/lakes`)).status, 200);
    const alerts = await (await fetch(`${base}/api/alerts`)).json();
    assert.ok(alerts.alerts.length > 0);
  });

  it('labels every seed record as needing citation and none as verified', async () => {
    const { observations } = await (await fetch(`${base}/api/encroachments`)).json();
    const { alerts } = await (await fetch(`${base}/api/alerts`)).json();
    for (const r of [...observations, ...alerts]) {
      assert.equal(r.citationStatus, 'needs_citation');
      assert.equal(r.sourceUrl, null);
      assert.equal(r.verificationStatus, 'Unverified Observation');
    }
  });

  it('rejects all writes without a token (401)', async () => {
    const post = await fetch(`${base}/api/encroachments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(validObservation()) });
    assert.equal(post.status, 401);
    const patch = await fetch(`${base}/api/encroachments/obs-ameenpur-2024-ftl`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(patch.status, 401);
    const boundary = await fetch(`${base}/api/lakes/fox-sagar/boundary`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(boundary.status, 401);
  });

  it('rejects a wrong token and accepts the right one on /api/admin/session', async () => {
    assert.equal((await fetch(`${base}/api/admin/session`, { headers: { Authorization: 'Bearer wrong' } })).status, 401);
    assert.equal((await fetch(`${base}/api/admin/session`, { headers: auth })).status, 200);
  });

  it('creates a valid observation as uncited and unverified', async () => {
    const res = await fetch(`${base}/api/encroachments`, { method: 'POST', headers: auth, body: JSON.stringify(validObservation()) });
    assert.equal(res.status, 201);
    const { observation } = await res.json();
    assert.equal(observation.citationStatus, 'needs_citation');
    assert.equal(observation.verificationStatus, 'Unverified Observation');
  });

  it('refuses official classifications without a source URL', async () => {
    const res = await fetch(`${base}/api/encroachments`, { method: 'POST', headers: auth, body: JSON.stringify(validObservation({ classification: 'Officially documented encroachment' })) });
    assert.equal(res.status, 400);
  });

  it('accepts official classification with an https source and marks it cited', async () => {
    const res = await fetch(`${base}/api/encroachments`, { method: 'POST', headers: auth, body: JSON.stringify(validObservation({ classification: 'Officially documented encroachment', sourceUrl: 'https://example.gov.in/notice.pdf' })) });
    assert.equal(res.status, 201);
    assert.equal((await res.json()).observation.citationStatus, 'cited');
  });

  it('rejects invalid inputs (bad date, coordinates, http URL, unknown lake)', async () => {
    for (const bad of [
      { observationDate: '2025-02-31' },
      { observationDate: '2999-01-01' },
      { lat: 50 },
      { lng: 'abc' },
      { sourceUrl: 'http://insecure.example.com/x' },
      { sourceUrl: 'javascript:alert(1)' },
      { lakeId: 'nope' },
      { evidenceSummary: 'short' },
    ]) {
      const res = await fetch(`${base}/api/encroachments`, { method: 'POST', headers: auth, body: JSON.stringify(validObservation(bad)) });
      assert.equal(res.status, 400, JSON.stringify(bad));
    }
  });

  it('PATCH cannot mark Officially Documented without a source URL, but can with one', async () => {
    const id = 'obs-fox-sagar-tail';
    const no = await fetch(`${base}/api/encroachments/${id}`, { method: 'PATCH', headers: auth, body: JSON.stringify({ verificationStatus: 'Officially Documented' }) });
    assert.equal(no.status, 400);
    const yes = await fetch(`${base}/api/encroachments/${id}`, { method: 'PATCH', headers: auth, body: JSON.stringify({ verificationStatus: 'Officially Documented', classification: 'Officially documented encroachment', sourceUrl: 'https://example.gov.in/order' }) });
    assert.equal(yes.status, 200);
    const { observation } = await yes.json();
    assert.equal(observation.citationStatus, 'cited');
    assert.equal(observation.verificationStatus, 'Officially Documented');
  });

  it('boundary upload requires https source URL and valid polygons', async () => {
    const ok = await fetch(`${base}/api/lakes/fox-sagar/boundary`, { method: 'POST', headers: auth, body: JSON.stringify({ geojson: squarePolygon(), sourceLabel: 'HMDA FTL test file', sourceUrl: 'https://example.gov.in/ftl' }) });
    assert.equal(ok.status, 201);
    assert.equal((await ok.json()).isOfficialFtl, true);

    const noUrl = await fetch(`${base}/api/lakes/fox-sagar/boundary`, { method: 'POST', headers: auth, body: JSON.stringify({ geojson: squarePolygon(), sourceLabel: 'HMDA FTL test file' }) });
    assert.equal(noUrl.status, 400);

    const point = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [78.4, 17.5] } }] };
    const badGeom = await fetch(`${base}/api/lakes/fox-sagar/boundary`, { method: 'POST', headers: auth, body: JSON.stringify({ geojson: point, sourceLabel: 'HMDA FTL test file', sourceUrl: 'https://example.gov.in/ftl' }) });
    assert.equal(badGeom.status, 400);

    const far = squarePolygon();
    (far.features[0].geometry.coordinates as number[][][])[0] = [[10, 10], [11, 10], [11, 11], [10, 11], [10, 10]];
    const outside = await fetch(`${base}/api/lakes/fox-sagar/boundary`, { method: 'POST', headers: auth, body: JSON.stringify({ geojson: far, sourceLabel: 'HMDA FTL test file', sourceUrl: 'https://example.gov.in/ftl' }) });
    assert.equal(outside.status, 400);
  });

  it('serves the uploaded official boundary back on GET', async () => {
    const b = await (await fetch(`${base}/api/lakes/fox-sagar/boundary`)).json();
    assert.equal(b.isOfficialFtl, true);
    assert.equal(b.sourceUrl, 'https://example.gov.in/ftl');
  });

  it('enforces body size limits (413)', async () => {
    const huge = 'x'.repeat(200_000);
    const res = await fetch(`${base}/api/encroachments`, { method: 'POST', headers: auth, body: JSON.stringify(validObservation({ evidenceSummary: huge })) });
    assert.equal(res.status, 413);
  });

  it('ignores ?refresh=1 for non-admins and validates satellite query dates', async () => {
    assert.equal((await fetch(`${base}/api/lakes/hussain-sagar/boundary?refresh=1`)).status, 200);
    assert.equal((await fetch(`${base}/api/satellite/scenes?lakeId=fox-sagar&startDate=2025-02-31`)).status, 400);
    assert.equal((await fetch(`${base}/api/satellite/scenes?lakeId=fox-sagar&startDate=2025-05-01&endDate=2025-01-01`)).status, 400);
    assert.equal((await fetch(`${base}/api/satellite/scenes?lakeId=nope`)).status, 400);
  });

  it('blocks preview proxy for non-allowlisted hosts (SSRF guard)', async () => {
    const res = await fetch(`${base}/api/satellite/preview?url=${encodeURIComponent('https://evil.example.com/a.png')}`);
    assert.equal(res.status, 403);
    const meta = await fetch(`${base}/api/satellite/preview?url=${encodeURIComponent('http://169.254.169.254/latest/meta-data')}`);
    assert.equal(meta.status, 403);
  });

  it('never exposes the admin token or secrets in any response', async () => {
    const text = await (await fetch(`${base}/api/health`)).text();
    assert.ok(!text.includes(TOKEN));
    assert.equal((await fetch(`${base}/api/does-not-exist`)).status, 404);
  });
});

describe('Read-only fallback (Vercel without Supabase)', () => {
  it('returns 503 on writes when storage is not configured', async () => {
    const store = new MemoryStore({ writable: false, kind: 'seed-readonly' });
    const server = createApp({ store }).listen(0);
    await new Promise((r) => server.once('listening', r));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const res = await fetch(`${base}/api/encroachments`, { method: 'POST', headers: auth, body: JSON.stringify(validObservation()) });
      assert.equal(res.status, 503);
      assert.equal((await fetch(`${base}/api/encroachments`)).status, 200);
    } finally {
      server.close();
    }
  });
});

describe('Admin token fails closed', () => {
  it('returns 503 when ADMIN_TOKEN is missing or too short', async () => {
    const saved = process.env.ADMIN_TOKEN;
    process.env.ADMIN_TOKEN = 'short';
    const server = createApp({ store: new MemoryStore() }).listen(0);
    await new Promise((r) => server.once('listening', r));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const res = await fetch(`${base}/api/admin/session`, { headers: { Authorization: 'Bearer short' } });
      assert.equal(res.status, 503);
    } finally {
      process.env.ADMIN_TOKEN = saved;
      server.close();
    }
  });
});
