/**
 * What the Funnel page may say about clicks and sessions on one link.
 *
 *   node tests/funnel.test.mjs
 *
 * The cases are the links as they stood in production (ep-small-mud-az5opu7m)
 * on 20 Oct 2026, the day "383.3% arrived" was reported. Fixtures, not
 * current values.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const load = (f) => import(pathToFileURL(path.resolve(import.meta.dirname, '..', f)).href);
const { funnelNote, linkPlatformLabel } = await load('lib/funnel.ts');
const status = await load('lib/status.ts');

let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log('ok  ', name);
};

test('zero clicks and nine sessions (fb-page-quiz): said plainly, nothing divided', () => {
  const n = funnelNote(0, 0, 9);
  assert.equal(n.kind, 'no-click');
  assert.equal(n.label, 'Sessions, no click');
  assert.match(n.why, /9 sessions/);
  assert.doesNotMatch(n.why, /%/);
});

test('three possible clicks and three sessions (fb-reel-calculator): nothing to note', () => {
  assert.equal(funnelNote(0, 3, 3), null);
});

test('the whole page on 20 Oct, 6 clicks and 23 sessions: more sessions than clicks, no rate', () => {
  const n = funnelNote(6, 3, 23);
  assert.equal(n.kind, 'more-sessions');
  assert.match(n.why, /23 sessions/);
  assert.match(n.why, /6 counted and 3 possible/);
  assert.doesNotMatch(n.why, /%/);
});

test('clicks above sessions is the ordinary case and gets no note', () => {
  assert.equal(funnelNote(8, 0, 3), null);
});

test('clicks and no sessions: no note, and no verdict either', () => {
  assert.equal(funnelNote(5, 0, 0), null);
});

test('a link with nothing on it says nothing', () => {
  assert.equal(funnelNote(0, 0, 0), null);
});

test('one session is singular', () => {
  assert.match(funnelNote(0, 0, 1).why, /1 session on/);
});

test('possible clicks count toward explaining sessions, and are never called clicks', () => {
  assert.equal(funnelNote(1, 2, 3), null);
  assert.equal(funnelNote(1, 2, 4).kind, 'more-sessions');
});

test('the arrival rate is gone: no rule and no threshold is left to revive it', () => {
  assert.equal(status.arrivalStatus, undefined);
  assert.equal(status.THRESHOLDS.arrivalRate, undefined);
});

const general = (p) => ({ facebook: 'Facebook Page', instagram: 'Instagram' })[p] ?? p ?? 'Unknown';

test('a link filed under facebook is Facebook, not Facebook Page (fb-profile-quiz)', () => {
  assert.equal(linkPlatformLabel('facebook', general), 'Facebook');
});

test('every other link platform keeps the dashboard label', () => {
  assert.equal(linkPlatformLabel('instagram', general), 'Instagram');
  assert.equal(linkPlatformLabel(null, general), 'Unknown');
});

console.log(`\n${passed} passed`);
