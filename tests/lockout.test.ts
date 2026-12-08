import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { it } from 'node:test';

process.env.ADMIN_TOKEN = 'test-admin-token-0123456789abcdef';
const { createApp } = await import('../server/app.js');
const { MemoryStore } = await import('../server/storage/memoryStore.js');

it('locks out an address after 10 wrong admin tokens, even if the next one is correct', async () => {
  const server = createApp({ store: new MemoryStore() }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    for (let i = 0; i < 10; i += 1) {
      const r = await fetch(`${base}/api/admin/session`, { headers: { Authorization: `Bearer wrong-${i}` } });
      assert.equal(r.status, 401);
    }
    const blocked = await fetch(`${base}/api/admin/session`, { headers: { Authorization: `Bearer ${process.env.ADMIN_TOKEN}` } });
    assert.equal(blocked.status, 429);
  } finally {
    server.close();
  }
});
