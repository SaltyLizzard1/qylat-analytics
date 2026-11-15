/**
 * One name per figure, and missing is never zero.
 *
 *   node tests/definitions.test.mjs
 *
 * The second half reads the dashboard's own source, so wording that was
 * retired cannot drift back onto a page unnoticed.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const load = (f) => import(pathToFileURL(path.join(root, f)).href);
const { TERMS, DEFINITIONS, figure, viewsAtAge } = await load('lib/definitions.ts');

let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log('ok  ', name);
};

const fmt = (n) => n.toLocaleString('en-US');

test('a figure that was never read says so, and is not a zero', () => {
  assert.equal(figure(null, fmt), 'No figure');
  assert.equal(figure(undefined, fmt), 'No figure');
});

test('a real zero is shown as zero', () => {
  assert.equal(figure(0, fmt), '0');
});

test('a real figure is formatted, not altered', () => {
  assert.equal(figure(6857, fmt), '6,857');
});

test('the three kinds of views figure have three different names', () => {
  const names = [TERMS.viewsToDate, TERMS.viewsInPeriod, viewsAtAge('72h')];
  assert.equal(new Set(names).size, 3);
  assert.equal(viewsAtAge('72h'), 'Views at 72h');
});

test('net and reported followers have different names, and neither is bare "new followers"', () => {
  assert.notEqual(TERMS.followersNet, TERMS.followersReported);
  assert.match(TERMS.followersNet, /net/i);
  assert.match(TERMS.followersReported, /reported/i);
});

test('every definition has a name and says what it means', () => {
  assert.ok(DEFINITIONS.length >= 6);
  for (const d of DEFINITIONS) {
    assert.ok(d.term.length > 3);
    assert.ok(d.means.length > 40);
  }
  assert.equal(new Set(DEFINITIONS.map((d) => d.term)).size, DEFINITIONS.length);
});

test('the definitions cover views to date, at age, in period, both follower figures and missing', () => {
  const text = DEFINITIONS.map((d) => `${d.term} ${d.means}`).join(' ');
  for (const needle of ['Views to date', 'Views at 24h', 'Views in this period', 'Net change', 'as reported', 'not a zero']) {
    assert.ok(text.includes(needle), `missing: ${needle}`);
  }
});

// The dashboard's pages and components, with comments taken out so only what
// a reader can see is checked.
const files = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith('.tsx')) files.push(p);
  }
};
walk(path.join(root, 'app', 'dashboard'));
walk(path.join(root, 'components'));
const shown = (file) =>
  fs
    .readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
const rel = (file) => path.relative(root, file).replace(/\\/g, '/');

test('no page calls a running total "lifetime views": it is views to date everywhere', () => {
  const hits = [];
  for (const f of files) {
    const text = shown(f).replace(/\s+/g, ' ');
    // 'lifetime' as a stored scope value in code is not wording a reader sees.
    const cleaned = text.replace(/['"]lifetime['"]/g, '');
    if (/lifetime|as they stand today|cumulative views/i.test(cleaned)) hits.push(rel(f));
  }
  assert.deepEqual(hits, []);
});

test('no table column is headed with a bare "Views"', () => {
  const hits = [];
  for (const f of files) {
    if (/label: ['"](Views|Avg views|Total views)['"]/.test(shown(f))) hits.push(rel(f));
  }
  assert.deepEqual(hits, []);
});

test('the arrival rate has not come back to any page', () => {
  const hits = [];
  for (const f of files) {
    if (/arrivalStatus|label=["']Arrived["']|label: ['"]Arrived['"]/.test(shown(f))) hits.push(rel(f));
  }
  assert.deepEqual(hits, []);
});

test('no page says a theme is worth acting on', () => {
  const hits = [];
  for (const f of files) {
    if (/label: ['"]Worth acting on['"]/.test(shown(f))) hits.push(rel(f));
  }
  assert.deepEqual(hits, []);
});

test('the Overview lists the definitions', () => {
  assert.match(shown(path.join(root, 'app', 'dashboard', 'page.tsx')), /<Definitions \/>/);
});

console.log(`\n${passed} passed`);
