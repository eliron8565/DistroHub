import test from 'node:test';
import assert from 'node:assert/strict';

const env = { AI_API_KEY: 'test-ai-key', SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'test-service-key' };
globalThis.Deno = { env: { get: k => env[k] }, serve() {} };
const { handler } = await import('../supabase/functions/os-advisor/index.ts');

let calls, quota = 'ok', ai;
const json = (v, status = 200) => new Response(JSON.stringify(v), { status });
globalThis.fetch = async (url, options) => {
  calls.push({ url: String(url), options });
  if (String(url).includes('/rpc/')) return quota === 'down' ? json({}, 500) : json(quota);
  if (String(url).includes('raw.githubusercontent')) return json([{ name: 'Linux Mint', type: 'Linux' }, { name: 'Bazzite', type: 'Gaming' }]);
  return ai();
};
const answer = o => () => json({ choices: [{ message: { content: JSON.stringify(o) } }] });
const post = (body, origin = 'https://eliron8565.github.io', method = 'POST') => {
  calls = [];
  return handler(new Request('https://f.test', { method, headers: { origin, 'x-forwarded-for': '1.2.3.4' }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }));
};
const hi = { messages: [{ role: 'user', content: 'old laptop' }], lang: 'he' };
const aiCalls = () => calls.filter(c => c.url.includes('chat/completions'));

test('answers and returns only systems that are in the catalog', async () => {
  ai = answer({ reply: 'Try Mint', systems: ['linux mint', 'FakeOS'] });
  const r = await post(hi);
  assert.equal(r.status, 200);
  const text = await r.text();
  assert.deepEqual(JSON.parse(text), { reply: 'Try Mint', systems: ['Linux Mint'] });
  assert.doesNotMatch(text + JSON.stringify([...r.headers]), /test-ai-key|test-service-key/);
  const sent = JSON.parse(aiCalls()[0].options.body);
  assert.match(sent.messages[0].content, /Hebrew/);
  assert.equal(aiCalls()[0].url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.ok(sent.models.length === 3 && sent.models.every(m => m.endsWith(':free') || m === 'openrouter/free'), 'free models only');
  assert.doesNotMatch(calls.find(c => c.url.includes('/rpc/')).options.body, /1\.2\.3\.4/);
});
test('other websites are refused before any AI call', async () => {
  for (const origin of ['https://evil.test', '', 'https://eliron8565.github.io.evil.test']) {
    const r = await post(hi, origin);
    assert.equal(r.status, 403); assert.equal(r.headers.get('access-control-allow-origin'), null); assert.equal(calls.length, 0);
  }
});
test('bad input never reaches the AI', async () => {
  const bad = ['{', 'null', {}, { messages: [] }, { messages: [{ role: 'system', content: 'x' }] }, { messages: [{ role: 'user', content: 'x'.repeat(601) }] }, { messages: [{ role: 'assistant', content: 'x' }] }, { messages: Array(11).fill(hi.messages[0]) }, 'x'.repeat(13000)];
  for (const b of bad) { const r = await post(b); assert.ok([400, 413].includes(r.status)); assert.equal(calls.length, 0); }
});
test('limits stop the AI call, and a broken limiter fails closed', async () => {
  for (const [q, status, error] of [['minute', 429, 'slow_down'], ['site', 429, 'daily_limit'], ['down', 503, 'unavailable']]) {
    quota = q; const r = await post(hi);
    assert.equal(r.status, status); assert.equal((await r.json()).error, error); assert.equal(aiCalls().length, 0);
  }
  quota = 'ok';
});
test('provider errors are hidden from visitors', async () => {
  ai = () => json({ error: 'bad key test-ai-key' }, 401);
  const r = await post(hi);
  assert.equal(r.status, 503); assert.deepEqual(await r.json(), { error: 'unavailable' });
});
test('a missing key gives a clean error', async () => {
  delete env.AI_API_KEY; const r = await post(hi); env.AI_API_KEY = 'test-ai-key';
  assert.equal(r.status, 503); assert.equal(calls.length, 0);
});
