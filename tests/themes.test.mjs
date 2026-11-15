/**
 * New followers set against content themes: nobody counted twice, and
 * nothing left out of sight.
 *
 *   node tests/themes.test.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const load = (f) => import(pathToFileURL(path.resolve(import.meta.dirname, '..', f)).href);
const { attributeThemes, addDays } = await load('lib/theme-attribution.ts');
const { themeEvidence, THRESHOLDS } = await load('lib/status.ts');

let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log('ok  ', name);
};

const g = (day, gained) => ({ day, gained });
const p = (day, theme = null) => ({ day, theme });
const week = [g('2026-10-01', 2), g('2026-10-02', 0), g('2026-10-03', 4), g('2026-10-04', 1), g('2026-10-05', 3), g('2026-10-06', 0), g('2026-10-07', 5)];
const sum = (a) => a.totals.alone + a.totals.shared + a.totals.untagged + a.totals.noPost;

test('two themes over the same days: the followers are shared once, not credited twice', () => {
  const a = attributeThemes([p('2026-10-01', 'thailand'), p('2026-10-01', 'mechanics')], week, 2);
  // Days 1 to 3 are covered by both: 2 + 0 + 4 = 6.
  assert.equal(a.totals.shared, 6);
  assert.equal(a.totals.alone, 0);
  assert.equal(a.themes.find((t) => t.theme === 'thailand').sharedFollowers, 6);
  assert.equal(a.themes.find((t) => t.theme === 'mechanics').sharedFollowers, 6);
  // The old rule would have reported 12 across the two themes.
  assert.equal(a.totals.reported, 15);
  assert.equal(sum(a), 15);
});

test('the four buckets always add up to what the platform reported', () => {
  const cases = [
    [],
    [p('2026-10-01', 'a')],
    [p('2026-10-01', 'a'), p('2026-10-02', 'b'), p('2026-10-06')],
    [p('2026-09-29', 'a'), p('2026-10-03'), p('2026-10-03', 'b'), p('2026-10-07', 'a')],
  ];
  for (const posts of cases) {
    const a = attributeThemes(posts, week, 2);
    assert.equal(a.check, a.totals.reported);
    assert.equal(sum(a), 15);
    assert.equal(a.days.alone + a.days.shared + a.days.untagged + a.days.noPost, 7);
  }
});

test('partly overlapping windows: only the overlap is shared', () => {
  // a covers 1 to 3, b covers 3 to 5. Day 3 is shared.
  const a = attributeThemes([p('2026-10-01', 'a'), p('2026-10-03', 'b')], week, 2);
  const ra = a.themes.find((t) => t.theme === 'a');
  const rb = a.themes.find((t) => t.theme === 'b');
  assert.deepEqual([ra.aloneFollowers, ra.sharedFollowers], [2, 4]);
  assert.deepEqual([rb.aloneFollowers, rb.sharedFollowers], [4, 4]);
  assert.deepEqual([a.totals.alone, a.totals.shared, a.totals.noPost], [6, 4, 5]);
});

test('two posts of one theme in the same days count the days once', () => {
  const a = attributeThemes([p('2026-10-01', 'a'), p('2026-10-02', 'a')], week, 2);
  const r = a.themes[0];
  assert.equal(r.posts, 2);
  // Days 1 to 4: 2 + 0 + 4 + 1.
  assert.equal(r.aloneFollowers, 7);
  assert.equal(r.aloneDays, 4);
});

test('followers on days no post covers are shown, not dropped', () => {
  const a = attributeThemes([p('2026-10-01', 'a')], week, 2);
  assert.equal(a.totals.noPost, 9);
  assert.equal(a.days.noPost, 4);
});

test('an untagged post makes the day unreadable by theme, and says so', () => {
  const a = attributeThemes([p('2026-10-05')], week, 2);
  assert.equal(a.totals.untagged, 8);
  assert.equal(a.themes.length, 0);
  assert.deepEqual(a.posts, { tagged: 0, untagged: 1 });
});

test('a theme sharing a day with an untagged post does not get the day to itself', () => {
  const a = attributeThemes([p('2026-10-05', 'a'), p('2026-10-05')], week, 2);
  assert.equal(a.themes[0].aloneFollowers, 0);
  assert.equal(a.themes[0].sharedFollowers, 8);
  assert.equal(a.totals.shared, 8);
});

test('a post from just before the period still covers its first days', () => {
  const a = attributeThemes([p('2026-09-30', 'a')], week, 2);
  // Covers 30 Sept, 1 Oct and 2 Oct; the period holds the last two.
  assert.equal(a.themes[0].aloneFollowers, 2);
  assert.equal(a.themes[0].posts, 1);
});

test('a post whose days all fall outside the period is not counted', () => {
  const a = attributeThemes([p('2026-09-20', 'a'), p('2026-10-20', 'b')], week, 2);
  assert.equal(a.themes.length, 0);
  assert.deepEqual(a.posts, { tagged: 0, untagged: 0 });
});

test('a day with no figure is unknown: it adds no followers and no days', () => {
  const holed = week.filter((d) => d.day !== '2026-10-03');
  const a = attributeThemes([p('2026-10-01', 'a')], holed, 2);
  assert.equal(a.themes[0].aloneFollowers, 2);
  assert.equal(a.themes[0].aloneDays, 2);
  assert.equal(a.days.withFigure, 6);
});

test('a lookahead of zero means the publish day only', () => {
  const a = attributeThemes([p('2026-10-03', 'a')], week, 0);
  assert.equal(a.themes[0].aloneFollowers, 4);
  assert.equal(a.themes[0].aloneDays, 1);
});

test('days roll over month ends by the calendar', () => {
  assert.equal(addDays('2026-09-30', 2), '2026-10-02');
  assert.equal(addDays('2026-10-01', -2), '2026-09-29');
});

test('no theme is ever called worth acting on', () => {
  for (const n of [0, 1, THRESHOLDS.minSampleUrgent - 1, THRESHOLDS.minSampleUrgent, 500]) {
    const e = themeEvidence(n);
    assert.ok(['Too few to read', 'Exploratory'].includes(e.label));
    assert.doesNotMatch(`${e.label} ${e.reason}`, /worth acting|caused|drove/i);
  }
});

test('one cut-off decides, and it is the shared small-sample one', () => {
  assert.equal(themeEvidence(THRESHOLDS.minSampleUrgent - 1).label, 'Too few to read');
  assert.equal(themeEvidence(THRESHOLDS.minSampleUrgent).label, 'Exploratory');
});

console.log(`\n${passed} passed`);
