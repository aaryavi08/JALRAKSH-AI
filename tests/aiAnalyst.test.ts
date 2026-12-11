import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, it } from 'node:test';

process.env.ADMIN_TOKEN = 'test-admin-token-0123456789abcdef';
delete process.env.VERCEL;
delete process.env.GEMINI_API_KEY;

const { createApp } = await import('../server/app.js');
const { MemoryStore } = await import('../server/storage/memoryStore.js');
const { getLakeById } = await import('../server/data/hyderabadLakes.js');
const { analyzeLakeHealth, clearAnalysisCache, sanitizeApiKey, resolveModelList, AiNotConfiguredError, AiUpstreamError } = await import(
  '../server/services/aiAnalystService.js'
);

const lake = getLakeById('hussain-sagar')!;
const store = new MemoryStore();

const row = (date: string, area: number, index = 'MNDWI') => ({
  scene_id: `S2_${date}`, satellite_source: 'Sentinel-2 L2A', acquisition_date: date,
  cloud_cover_pct: 5, valid_pixel_pct: 99, index_type: index, threshold_value: 0, estimated_water_area_ha: area,
});

const geminiOk = (payload: unknown): Response =>
  new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 });

const modelPayload = (over: Record<string, unknown> = {}) => ({
  summary: 'Stored rows show water area varying between observations (see 2099-01-01).',
  waterSpreadTrend: { direction: 'decreasing', description: 'Area fell.', seasonalContext: 'Mixed seasons.' },
  riskIndicators: [{ indicator: 'Possible shrinkage', severity: 'high', evidence: 'Lower latest area.' }],
  recommendedChecks: ['Add monsoon scene'],
  dataConfidence: { level: 'high', reason: 'Looks good.' },
  dataLimitations: [],
  ...over,
});

function mockFetch(opts: { rows?: unknown[]; gemini: Array<() => Response | Promise<Response>>; calls?: string[]; bodies?: Array<{ model: string; cfg: any }> }) {
  let g = 0;
  return (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    opts.calls?.push(u);
    if (u.includes('/rest/v1/water_spread_observations')) return new Response(JSON.stringify(opts.rows ?? []), { status: 200 });
    assert.ok(u.includes('generativelanguage.googleapis.com'));
    assert.ok(!u.includes('key='), 'API key must not be in the URL');
    assert.equal((init?.headers as Record<string, string>)['x-goog-api-key'], 'test-key');
    const body = JSON.parse(String(init?.body));
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
    opts.bodies?.push({ model: u, cfg: body.generationConfig });
    return opts.gemini[Math.min(g++, opts.gemini.length - 1)]();
  }) as typeof fetch;
}

const noSleep = async () => {};
const deps = (fetchImpl: typeof fetch) => ({ sleep: noSleep, fetchImpl, geminiApiKey: 'test-key', supabase: { url: 'https://x.supabase.co', serviceKey: 'svc' } });

describe('AI analyst service', () => {
  beforeEach(() => clearAnalysisCache());

  it('throws AiNotConfiguredError without a key', async () => {
    await assert.rejects(() => analyzeLakeHealth(lake, store, { geminiApiKey: '' }), AiNotConfiguredError);
  });

  it('caps confidence/trend with sparse data and redacts dates not in evidence', async () => {
    const f = mockFetch({ rows: [row('2025-02-10', 480)], gemini: [() => geminiOk(modelPayload())] });
    const out = await analyzeLakeHealth(lake, store, deps(f));
    assert.equal(out.dataConfidence.level, 'low');
    assert.equal(out.waterSpreadTrend.direction, 'insufficient_data');
    assert.ok(!out.summary.includes('2099-01-01'));
    assert.ok(out.dataLimitations.some((l) => l.includes('not present in the stored evidence')));
    assert.equal(out.evidenceCounts.waterSpreadRows, 1);
    assert.equal(out.lakeId, 'hussain-sagar');
  });

  it('does not report a one-season decline as a trend', async () => {
    const rows = ['2025-01-10', '2025-02-10', '2025-03-10', '2025-04-10', '2025-05-10', '2025-05-20', '2025-05-25'].map((d, i) => row(d, 500 - i * 10));
    const out = await analyzeLakeHealth(lake, store, deps(mockFetch({ rows, gemini: [() => geminiOk(modelPayload({ summary: 'ok' }))] })));
    assert.equal(out.waterSpreadTrend.direction, 'seasonal_fluctuation');
    assert.notEqual(out.dataConfidence.level, 'high');
  });

  it('retries a transient 503 on the same model, then succeeds', async () => {
    const calls: string[] = [];
    const f = mockFetch({ calls, gemini: [() => new Response('{}', { status: 503 }), () => geminiOk(modelPayload({ summary: 'ok' }))] });
    const out = await analyzeLakeHealth(lake, store, { ...deps(f), models: ['m-a', 'm-b'] });
    assert.equal(out.model, 'm-a');
    assert.equal(calls.filter((c) => c.includes('generativelanguage')).length, 2);
  });

  it('falls back to the next model when one stays congested (503 x2)', async () => {
    const f = mockFetch({ gemini: [() => new Response('{}', { status: 503 }), () => new Response('{}', { status: 503 }), () => geminiOk(modelPayload({ summary: 'ok' }))] });
    const out = await analyzeLakeHealth(lake, store, { ...deps(f), models: ['m-a', 'm-b'] });
    assert.equal(out.model, 'm-b');
  });

  it('falls back on 401 / 403 / 404 without retrying the same model', async () => {
    for (const status of [401, 403, 404]) {
      clearAnalysisCache();
      const calls: string[] = [];
      const f = mockFetch({ calls, gemini: [() => new Response('{}', { status }), () => geminiOk(modelPayload({ summary: 'ok' }))] });
      const out = await analyzeLakeHealth(lake, store, { ...deps(f), models: ['m-a', 'm-b'] });
      assert.equal(out.model, 'm-b', `status ${status}`);
      assert.equal(calls.filter((c) => c.includes('generativelanguage')).length, 2, `status ${status}`);
    }
  });

  it('throws AiUpstreamError when every model fails', async () => {
    const f = mockFetch({ gemini: [() => new Response('{}', { status: 401 })] });
    await assert.rejects(() => analyzeLakeHealth(lake, store, { ...deps(f), models: ['m-a', 'm-b'] }), AiUpstreamError);
  });

  it('on 400 steps down: drops thinkingConfig, then temperature', async () => {
    const bodies: Array<{ model: string; cfg: any }> = [];
    const f = mockFetch({ bodies, gemini: [() => new Response('{}', { status: 400 }), () => new Response('{}', { status: 400 }), () => geminiOk(modelPayload({ summary: 'ok' }))] });
    const out = await analyzeLakeHealth(lake, store, { ...deps(f), models: ['gemini-3.8-flash'] });
    assert.equal(out.model, 'gemini-3.8-flash');
    assert.deepEqual(bodies[0].cfg.thinkingConfig, { thinkingLevel: 'minimal' });
    assert.equal(bodies[0].cfg.temperature, 0.2);
    assert.equal(bodies[1].cfg.thinkingConfig, undefined);
    assert.equal(bodies[1].cfg.temperature, 0.2);
    assert.equal(bodies[2].cfg.temperature, undefined);
  });

  it('uses thinkingBudget for 2.5 models and thinkingLevel for 3.x models', async () => {
    const bodies: Array<{ model: string; cfg: any }> = [];
    await analyzeLakeHealth(lake, store, { ...deps(mockFetch({ bodies, gemini: [() => geminiOk(modelPayload({ summary: 'ok' }))] })), models: ['gemini-2.5-flash'] });
    assert.deepEqual(bodies[0].cfg.thinkingConfig, { thinkingBudget: 0 });
  });

  it('enforces the total wall-clock budget when Gemini hangs', async () => {
    const hang = (async (url: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
      })) as typeof fetch;
    const t0 = Date.now();
    await assert.rejects(
      () => analyzeLakeHealth(lake, store, { fetchImpl: hang, geminiApiKey: 'test-key', supabase: null, models: ['m-a', 'm-b', 'm-c'], budgetMs: 5_000, attemptTimeoutMs: 600, sleep: noSleep }),
      AiUpstreamError
    );
    assert.ok(Date.now() - t0 < 5_500, 'must stop within the budget');
  });

  it('sanitizes pasted keys and parses model overrides', async () => {
    assert.equal(sanitizeApiKey('  "AQ.abc-123"\r\n'), 'AQ.abc-123');
    assert.equal(sanitizeApiKey('GEMINI_API_KEY=AQ.xyz '), 'AQ.xyz');
    process.env.GEMINI_MODEL = '"gemini-3.8-flash", custom-model';
    try {
      const list = resolveModelList();
      assert.deepEqual(list.slice(0, 2), ['gemini-3.8-flash', 'custom-model']);
      assert.equal(list.filter((m) => m === 'gemini-3.8-flash').length, 1);
    } finally {
      delete process.env.GEMINI_MODEL;
    }
  });

  it('survives a Supabase failure and says so', async () => {
    const f = (async (url: string | URL | Request) =>
      String(url).includes('/rest/v1/') ? new Response('boom', { status: 500 }) : geminiOk(modelPayload({ summary: 'ok' }))) as typeof fetch;
    const out = await analyzeLakeHealth(lake, store, deps(f));
    assert.ok(out.dataLimitations[0].includes('could not be read'));
    assert.equal(out.dataConfidence.level, 'low');
  });
});

describe('POST /api/lakes/:id/ai-analysis', () => {
  let base = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  before(async () => {
    server = createApp({ store: new MemoryStore() }).listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  after(() => server.close());

  it('404 for an unknown lake', async () => {
    assert.equal((await fetch(`${base}/api/lakes/nope/ai-analysis`, { method: 'POST' })).status, 404);
  });
  it('503 when GEMINI_API_KEY is missing', async () => {
    const res = await fetch(`${base}/api/lakes/hussain-sagar/ai-analysis`, { method: 'POST' });
    assert.equal(res.status, 503);
    assert.ok(!JSON.stringify(await res.json()).includes('AIza'));
  });
});
