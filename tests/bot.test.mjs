import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEntry, modelFields, nameKey, officialUrl, parseAnswer, prefilter } from '../scripts/discover-linux.mjs';

const now = Date.parse('2026-12-24');
const repo = { full_name: 'acme/novaos', name: 'novaos', description: 'NovaOS Linux', homepage: 'https://novaos.org', stargazers_count: 200, pushed_at: '2026-12-01', license: { spdx_id: 'GPL-3.0' } };
const readme = 'NovaOS is an installable desktop system. Download the ISO and write it to a USB drive to install NovaOS.';
const good = { is_operating_system: true, confidence: 0.95, evidence: 'Download the ISO and write it to a USB drive', name: 'NovaOS', description: 'Debian-based desktop system with a simple installer for everyday use.', base: 'Debian', architecture: ['x86_64'], difficulty: 'Beginner', category: ['Desktop'] };
const build = (change = {}, r = repo, known = new Set()) => buildEntry({ ...good, ...change }, r, readme, known);

test('accepts a real system and takes the link from GitHub metadata', () => {
  const r = build({ website: 'https://evil.example', download: 'https://evil.example' });
  assert.equal(r.ok, true);
  assert.equal(r.entry.website, 'https://novaos.org/');
  assert.doesNotMatch(JSON.stringify(r.entry), /evil/);
});
test('rejects tools, low confidence, invented evidence, invented names and duplicates', () => {
  assert.equal(build({ is_operating_system: false }).ok, false);
  assert.equal(build({ is_operating_system: 'true' }).ok, false);
  assert.equal(build({ confidence: 0.5 }).ok, false);
  assert.equal(build({ confidence: undefined }).ok, false);
  assert.equal(build({ evidence: 'It ships a polished graphical installer' }).ok, false);
  assert.equal(build({ name: 'Ubuntu Pro Max' }).ok, false);
  assert.equal(build({}, repo, new Set([nameKey('Nova OS')])).ok, false);
  assert.equal(buildEntry(null, repo, readme, new Set()).ok, false);
});
test('strips markup and links from AI text and ignores unknown list values', () => {
  const { entry } = build({ description: 'Nice <img src=x onerror=alert(1)> desktop system for everyone https://evil.example today', category: ['Hacked', 'Privacy'], difficulty: '<b>' });
  assert.doesNotMatch(entry.description, /[<>]|http/);
  assert.deepEqual(entry.category, ['Privacy']);
  assert.equal(entry.difficulty, 'Intermediate');
});
test('only plain https project sites are official', () => {
  for (const bad of ['javascript:alert(1)', 'https://127.0.0.1', 'https://localhost', 'https://a:b@x.org', 'https://x.org:8080', 'https://github.com/a/b', 'https://a.github.io', 'https://bit.ly/x', '', null]) assert.equal(officialUrl(bad), null, String(bad));
  assert.equal(officialUrl('http://novaos.org/?utm=1#a'), 'https://novaos.org/');
});
test('fixed rules drop the projects the old bot published', () => {
  const pass = x => prefilter({ ...repo, ...x }, new Set(), {}, now);
  assert.equal(pass({}), true);
  assert.equal(pass({ name: 'ansible-collection-samba' }), false);
  assert.equal(pass({ homepage: '' }), false);
  assert.equal(pass({ archived: true }), false);
  assert.equal(pass({ stargazers_count: 2 }), false);
  assert.equal(pass({ pushed_at: '2024-01-01' }), false);
  assert.equal(prefilter(repo, new Set(), { 'acme/novaos': { at: '2026-12-01' } }, now), false);
  assert.equal(prefilter(repo, new Set(), { 'acme/novaos': { at: '2026-01-01' } }, now), true);
});
test('fallback list is sent to OpenRouter only', () => {
  const models = ['a', 'b'];
  assert.deepEqual(modelFields({ url: 'https://openrouter.ai/api/v1/x', models }), { models });
  assert.deepEqual(modelFields({ url: 'https://other.test/x', models }), { model: 'a' });
});
test('reads JSON inside a code fence and survives garbage', () => {
  assert.deepEqual(parseAnswer('```json\n{"a":1}\n```'), { a: 1 });
  assert.equal(parseAnswer('sorry'), null);
});
