import assert from 'node:assert/strict';
import test from 'node:test';
import { audit, outputLines } from '../audit.mjs';

const example = {
  store: 'https://example.com/products/packing-cube#details',
  product: 'Packing cube',
  hooks: ['How much fits?', 'See what fits for a weekend away?'],
};

test('requests only the free store and hook previews and summarizes the real fields', async () => {
  const paths = [];
  const result = await audit(example, async (url, options) => {
    assert.equal(url.origin, 'https://plucklive.com');
    assert.deepEqual(options.headers, { accept: 'application/json' });
    assert.equal(options.redirect, 'error');
    paths.push(url.pathname);
    if (url.pathname.endsWith('store-tech-stack')) {
      assert.equal(url.searchParams.get('url'), 'https://example.com/products/packing-cube');
      return Response.json({ url: url.searchParams.get('url'), platform: 'example platform', payments: [] });
    }
    assert.equal(url.searchParams.get('product'), example.product);
    assert.equal(url.searchParams.get('hook'), example.hooks[paths.length - 2]);
    return Response.json({ score: 1.5, verdict: 'average', engine: 'test fixture' });
  });
  assert.deepEqual(paths, ['/api/v1/store-tech-stack', '/api/v1/score-hook', '/api/v1/score-hook']);
  const lines = outputLines(result);
  assert.deepEqual(lines.map(line => line.check), ['store', 'hook', 'hook']);
  assert.equal(lines[1].score, 1.5);
});

test('rejects credentials and non-public addresses before making a request', async () => {
  for (const store of ['http://example.com', 'https://a:b@example.com', 'https://127.0.0.1', 'https://host.internal']) {
    await assert.rejects(audit({ ...example, store }, () => assert.fail('unexpected network request')), /public HTTPS/);
  }
});

test('never retries or pays a failure', async () => {
  for (const [status, message] of [[402, /requires payment/], [429, /Retry-After: 60/]]) {
    let requests = 0;
    await assert.rejects(audit(example, async () => {
      requests += 1;
      return Response.json({}, { status, headers: { 'retry-after': '60' } });
    }), message);
    assert.equal(requests, 1);
  }
});

test('rejects excessive response sizes', async () => {
  await assert.rejects(audit(example, async () => Response.json({ html: 'a'.repeat(270_000) })), /response limit/);
});
