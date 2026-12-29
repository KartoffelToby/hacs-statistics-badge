const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createApp } = require('./app');

const analytics = { better_thermostat: { total: 42 } };
const answer = (body) => ({ ok: true, json: async () => body, text: async () => body });

async function statuses(fetchBadge, addresses, contact) {
  const app = createApp({ fetchBadge, contact });
  const server = await new Promise((ready) => {
    const started = app.listen(0, '127.0.0.1', () => ready(started));
  });
  try {
    const found = [];
    for (const [address, init] of addresses) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}${address}`, init);
      found.push(response.status);
      await response.arrayBuffer();
    }
    return found;
  } finally {
    server.close();
  }
}

const upstream = async (address) =>
  answer(address.includes('analytics') ? analytics : '<svg>42</svg>');

test('a known integration has a badge, an unknown one has none, and the server goes on', async () => {
  assert.deepEqual(
    await statuses(upstream, [['/badge/better_thermostat'], ['/badge/unknown'], ['/badge/toString'], ['/']]),
    [200, 404, 404, 200],
  );
});

test('the server survives an analytics service that does not answer', async (t) => {
  t.mock.method(console, 'error', () => {});
  const down = async () => {
    throw new TypeError('fetch failed');
  };
  assert.deepEqual(await statuses(down, [['/badge/better_thermostat'], ['/']]), [502, 200]);
});

test('without a mailbox there is no contact form', async () => {
  assert.deepEqual(await statuses(upstream, [['/contact', { method: 'POST' }]]), [404]);
});
