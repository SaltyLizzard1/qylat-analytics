/**
 * The attention list against the charts it describes.
 *
 *   node tests/alerts.test.mjs
 *
 * A finding is built from the rows the page draws, so every figure in it has
 * to be a figure on the page. The rows below are shaped like production's
 * (ep-small-mud-az5opu7m) on 20 Oct 2026, the day the chart read 80 over 7
 * posts against 153 and the alert read 83 over 8 against 157. Fixtures, not
 * current values.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const load = (f) => import(pathToFileURL(path.resolve(import.meta.dirname, '..', f)).href);
const { formatFindings, engagementFindings, THRESHOLDS } = await load('lib/status.ts');

let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log('ok  ', name);
};

// What the format chart drew for the selected period.
const chart = [
  { platform: 'instagram', format: 'other', posts: 7, medianViews: 80, platformPosts: 37, platformMedian: 153 },
  { platform: 'instagram', format: 'reel', posts: 22, medianViews: 190, platformPosts: 37, platformMedian: 153 },
  { platform: 'instagram', format: 'carousel', posts: 8, medianViews: 150, platformPosts: 37, platformMedian: 153 },
  { platform: 'facebook', format: 'reel', posts: 9, medianViews: 60, platformPosts: 12, platformMedian: 58 },
];

test('the finding carries the chart figures: 80 views, 7 posts, median 153 across 37', () => {
  const [f] = formatFindings(chart, 72);
  assert.equal(f.row.format, 'other');
  assert.match(f.status.reason, /^80 views against 153/);
  assert.match(f.status.reason, /over 7 posts/);
  assert.match(f.status.reason, /across 37 posts/);
});

test('no figure appears in a finding that is not on the chart', () => {
  for (const f of formatFindings(chart, 72)) {
    assert.ok(chart.includes(f.row), 'the finding holds the chart row itself, not a copy read elsewhere');
    assert.doesNotMatch(f.status.reason, /\b(83|157)\b/);
  }
});

test('only the format below the cut-off is flagged', () => {
  assert.deepEqual(formatFindings(chart, 72).map((f) => `${f.row.platform} ${f.row.format}`), ['instagram other']);
});

test('a small sample is held at needs attention, and says so', () => {
  const [f] = formatFindings(chart, 72);
  assert.equal(f.status.level, 'warning');
  assert.match(f.status.reason, /Small sample/);
});

test('the same shortfall on the urgent sample is urgent', () => {
  const [f] = formatFindings([{ ...chart[0], posts: THRESHOLDS.minSamplePostsUrgent }], 72);
  assert.equal(f.status.level, 'bad');
});

test('below the minimum sample there is no finding at all', () => {
  assert.deepEqual(formatFindings([{ ...chart[0], posts: THRESHOLDS.minSamplePosts - 1 }], 72), []);
});

test('an empty chart gives an empty list', () => {
  assert.deepEqual(formatFindings([], 72), []);
});

// What the Overview totals drew for the selected period.
const totals = [
  { platform: 'instagram', posts: 37, views: 6857, views_known: 37, engagement: 120, engagement_known: 37 },
  { platform: 'youtube', posts: 6, views: 653, views_known: 6, engagement: 4, engagement_known: 6 },
  { platform: 'facebook', posts: 10, views: 774, views_known: 10, engagement: 60, engagement_known: 10 },
];

test('the engagement finding states the Overview views for the period, not all time', () => {
  const ig = engagementFindings(totals).find((f) => f.row.platform === 'instagram');
  assert.match(ig.status.reason, /6,857 views/);
  assert.doesNotMatch(ig.status.reason, /19,366/);
  assert.equal(ig.coverage, '37 posts');
});

test('YouTube is judged on its own period figures too', () => {
  const yt = engagementFindings(totals).find((f) => f.row.platform === 'youtube');
  assert.match(yt.status.reason, /4 engagements on 653 views/);
});

test('an account above the cut-off is not listed', () => {
  assert.equal(engagementFindings(totals).some((f) => f.row.platform === 'facebook'), false);
});

test('engagement known for fewer posts than views: no finding, never a rate across two sets', () => {
  const rows = [{ platform: 'instagram', posts: 37, views: 6857, views_known: 37, engagement: 20, engagement_known: 30 }];
  assert.deepEqual(engagementFindings(rows), []);
});

test('a missing figure is not a zero: no views, no finding', () => {
  const rows = [{ platform: 'instagram', posts: 3, views: null, views_known: 0, engagement: null, engagement_known: 0 }];
  assert.deepEqual(engagementFindings(rows), []);
});

test('too few views to judge: no finding', () => {
  const rows = [{ platform: 'youtube', posts: 1, views: THRESHOLDS.minSampleViews - 1, views_known: 1, engagement: 0, engagement_known: 1 }];
  assert.deepEqual(engagementFindings(rows), []);
});

test('posts without a figure are counted out loud', () => {
  const rows = [{ platform: 'instagram', posts: 40, views: 6857, views_known: 37, engagement: 120, engagement_known: 37 }];
  assert.equal(engagementFindings(rows)[0].coverage, '37 of 40 posts with a figure');
});

console.log(`\n${passed} passed`);
