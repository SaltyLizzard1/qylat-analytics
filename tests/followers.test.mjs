/**
 * The follower figures every page states: net change and reported gains.
 *
 *   node tests/followers.test.mjs
 *
 * The rows below are Instagram's, copied from production (ep-small-mud-az5opu7m)
 * on 2026-11-11. They are fixtures for the rules, not current values.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const load = (f) => import(pathToFileURL(path.resolve(import.meta.dirname, '..', f)).href);
const { summariseFollowers, gapSentence, signed } = await load('lib/followers.ts');
const { parsePeriod } = await load('lib/period.ts');
const { growthStatus } = await load('lib/status.ts');

let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log('ok  ', name);
};

// date: [total, reported gain]. 21 Sept to 20 Oct 2026, the window of the audit.
const IG = {
  '2026-09-21': [397, 2], '2026-09-22': [399, 0], '2026-09-23': [399, 1], '2026-09-24': [400, 1],
  '2026-09-25': [400, 0], '2026-09-26': [400, 0], '2026-09-27': [401, 0], '2026-09-28': [401, 0],
  '2026-09-29': [401, 0], '2026-09-30': [401, 0], '2026-10-01': [401, 2], '2026-10-02': [404, 0],
  '2026-10-03': [403, 0], '2026-10-04': [403, 0], '2026-10-05': [403, 0], '2026-10-06': [403, 0],
  '2026-10-07': [402, 0], '2026-10-08': [402, 0], '2026-10-09': [402, 0], '2026-10-10': [402, 0],
  '2026-10-11': [402, 0], '2026-10-12': [402, 1], '2026-10-13': [403, 1], '2026-10-14': [404, 0],
  '2026-10-15': [404, 0], '2026-10-16': [404, 0], '2026-10-17': [404, 0], '2026-10-18': [404, 0],
  '2026-10-19': [404, 1], '2026-10-20': [403, 0],
};
const totals = Object.entries(IG).map(([recorded_on, [followers]]) => ({ recorded_on, followers }));
const gains = Object.entries(IG).map(([recorded_on, [, gained]]) => ({ recorded_on, gained }));

test('the audit window: net +6 and 9 reported are both right, and are different measurements', () => {
  const s = summariseFollowers(totals, gains);
  assert.equal(s.net.delta, 6);
  assert.deepEqual(s.net.from, { recorded_on: '2026-09-21', followers: 397 });
  assert.deepEqual(s.net.to, { recorded_on: '2026-10-20', followers: 403 });
  assert.equal(s.reported.gained, 9);
  assert.equal(s.reported.days, 30);
  assert.equal(s.reported.daysWithGain, 7);
  assert.equal(s.gap, 3);
});

test('rows arriving out of order give the same answer', () => {
  const s = summariseFollowers([...totals].reverse(), [...gains].reverse());
  assert.equal(s.net.delta, 6);
  assert.equal(s.reported.from, '2026-09-21');
  assert.equal(s.reported.to, '2026-10-20');
});

test('one total in the window: net change is unknown, not zero', () => {
  const s = summariseFollowers([totals[0]], gains);
  assert.equal(s.net, null);
  assert.equal(s.gap, null);
  assert.equal(s.reported.gained, 9);
});

test('no totals at all: nothing is invented', () => {
  assert.deepEqual(summariseFollowers([], []), { net: null, reported: null, gap: null });
});

test('no daily figures (YouTube, the Profile): reported is missing, not zero', () => {
  const s = summariseFollowers([{ recorded_on: '2026-10-04', followers: 1122 }, { recorded_on: '2026-10-20', followers: 1127 }], []);
  assert.equal(s.reported, null);
  assert.equal(s.net.delta, 5);
  assert.equal(gapSentence(s), '');
});

test('daily figures that are all zero are a real zero, with the days counted', () => {
  const s = summariseFollowers(totals.slice(3, 10), gains.slice(4, 10));
  assert.equal(s.reported.gained, 0);
  assert.equal(s.reported.days, 6);
  assert.equal(s.reported.daysWithGain, 0);
});

test('a missing snapshot in the middle changes neither end of the net change', () => {
  const holed = totals.filter((t) => t.recorded_on !== '2026-10-05' && t.recorded_on !== '2026-10-06');
  assert.equal(summariseFollowers(holed, gains).net.delta, 6);
});

test('a missing first day moves the start, and the dates say so', () => {
  const s = summariseFollowers(totals.slice(1), gains);
  assert.equal(s.net.from.recorded_on, '2026-09-22');
  assert.equal(s.net.delta, 4);
});

test('a falling count is a negative net change, signed', () => {
  const s = summariseFollowers([{ recorded_on: '2026-10-02', followers: 404 }, { recorded_on: '2026-10-07', followers: 402 }], []);
  assert.equal(s.net.delta, -2);
  assert.equal(signed(s.net.delta), '-2');
  assert.equal(signed(6), '+6');
  assert.equal(signed(0), '0');
});

test('the gap is described as unfollows plus timing, never as a count of unfollows', () => {
  const text = gapSentence(summariseFollowers(totals, gains));
  assert.match(text, /differ by 3/);
  assert.match(text, /does not store/);
});

test('a total that rose ahead of the daily figures is explained, not hidden', () => {
  const s = summariseFollowers(
    [{ recorded_on: '2026-11-08', followers: 432 }, { recorded_on: '2026-11-10', followers: 436 }],
    [{ recorded_on: '2026-11-08', gained: 1 }, { recorded_on: '2026-11-09', gained: 0 }, { recorded_on: '2026-11-10', gained: 0 }]
  );
  assert.equal(s.gap, -3);
  assert.match(gapSentence(s), /rose by 3 more/);
});

test('the window is counted in Chiang Mai dates: it rolls over at 17:00 UTC', () => {
  const before = parsePeriod({ period: '30' }, new Date('2026-10-20T16:59:59Z'));
  const after = parsePeriod({ period: '30' }, new Date('2026-10-20T17:00:00Z'));
  assert.deepEqual([before.startDate, before.endDate], ['2026-09-21', '2026-10-20']);
  assert.deepEqual([after.startDate, after.endDate], ['2026-09-22', '2026-10-21']);
});

test('a 30 day window holds exactly 30 dates, both ends included', () => {
  const w = parsePeriod({ period: '30' }, new Date('2026-10-20T08:00:00Z'));
  const inWindow = totals.filter((t) => t.recorded_on >= w.startDate && t.recorded_on <= w.endDate);
  assert.equal(inWindow.length, 30);
  assert.equal('2026-09-20' >= w.startDate, false);
});

test('the growth status is a rate per 30 days, so a short window is not judged as a month', () => {
  assert.equal(growthStatus(9, 30).level, 'bad');
  assert.equal(growthStatus(8, 7).level, 'good');
  assert.equal(growthStatus(35, 30).level, 'good');
  assert.match(growthStatus(8, 7).reason, /8 new followers reported over 7 days, 34 per 30 days/);
});

test('under a week of daily figures there is no status at all', () => {
  assert.equal(growthStatus(5, 6), null);
});

console.log(`\n${passed} passed`);
