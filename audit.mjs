import { writeFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const ORIGIN = 'https://plucklive.com';
const PREVIEW_LIMIT = 256 * 1024;

function storefront(input) {
  const url = new URL(input);
  const name = url.hostname.replace(/\.$/, '');
  const labels = name.toLowerCase().split('.');
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      isIP(name.replace(/^\[|\]$/g, '')) || labels.length < 2 ||
      ['internal', 'local', 'localhost'].includes(labels.at(-1))) {
    throw new Error('Provide a public HTTPS storefront URL.');
  }
  url.hash = '';
  return url.href;
}

async function bodyJson(response) {
  if (!response.headers.get('content-type')?.includes('application/json') || !response.body) {
    throw new Error('Pluck returned a response without a JSON body.');
  }
  const stream = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let total = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await stream.read();
      if (done) break;
      total += value.byteLength;
      if (total > PREVIEW_LIMIT) {
        await stream.cancel();
        throw new Error('The preview exceeded the 256 KiB response limit.');
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    stream.releaseLock();
  }
}

async function preview(tool, query, fetcher) {
  const endpoint = new URL(`/api/v1/${tool}`, ORIGIN);
  endpoint.search = new URLSearchParams(query);
  const response = await fetcher(endpoint, {
    headers: { accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
  });
  if (response.status === 429) {
    const after = response.headers.get('retry-after');
    throw new Error(after ? `Pluck preview limit reached. Retry-After: ${after}.` : 'Pluck preview limit reached. Try again later.');
  }
  if (response.status === 402) throw new Error('This request requires payment. The preview stopped.');
  if (!response.ok) throw new Error(`Pluck ${tool} returned HTTP ${response.status}.`);
  const body = await bodyJson(response);
  if (!body || Array.isArray(body) || typeof body !== 'object' || body.error) {
    throw new Error(`Pluck ${tool} did not return valid preview data.`);
  }
  return { endpoint: endpoint.href, body };
}

export async function audit({ store, product, hooks }, fetcher = fetch) {
  if (typeof product !== 'string' || !product.trim() || product.length > 160 ||
      !Array.isArray(hooks) || hooks.length < 1 || hooks.length > 2 ||
      hooks.some(hook => typeof hook !== 'string' || !hook.trim() || hook.length > 400)) {
    throw new Error('Provide a product name and one or two short, original hook drafts.');
  }
  const publicUrl = storefront(store);
  const capturedAt = new Date().toISOString();
  const tech = await preview('store-tech-stack', { url: publicUrl }, fetcher);
  const scores = [];
  for (const text of hooks) {
    const result = await preview('score-hook', { hook: text.trim(), product: product.trim() }, fetcher);
    if (!Number.isFinite(result.body.score) || result.body.score < 0 || result.body.score > 3) {
      throw new Error('The hook scorer returned an invalid score.');
    }
    scores.push({ text: text.trim(), ...result });
  }
  return { capturedAt, store: tech, product: product.trim(), hooks: scores };
}

export function outputLines(result) {
  const { body } = result.store;
  return [
    { date: result.capturedAt.slice(0, 10), check: 'store', url: body.url,
      platform: body.platform, detectedPayments: body.payments, hasLiveShoppingWidget: body.hasLiveShoppingWidget },
    ...result.hooks.map(({ text, body: hook }) => ({ date: result.capturedAt.slice(0, 10), check: 'hook',
      text, score: hook.score, maxScore: 3, verdict: hook.verdict, engine: hook.engine })),
  ];
}

async function main() {
  const { values } = parseArgs({ options: {
    store: { type: 'string' }, product: { type: 'string' }, hook: { type: 'string', multiple: true },
    save: { type: 'string' }, help: { type: 'boolean', short: 'h' },
  } });
  if (values.help) {
    console.log('node audit.mjs --store HTTPS_URL --product NAME --hook DRAFT [--hook DRAFT] [--save NEW_FILE]');
    return;
  }
  const result = await audit({ store: values.store, product: values.product, hooks: values.hook });
  if (values.save) await writeFile(values.save, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  for (const line of outputLines(result)) console.log(JSON.stringify(line));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(`Preview failed: ${error.message}`);
    process.exitCode = 1;
  });
}
