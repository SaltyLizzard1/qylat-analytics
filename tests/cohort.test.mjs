/**
 * The rules behind the Recent page's comparison: which reading counts as a
 * post's figure at an age, and when two periods may be compared.
 *
 *   node tests/cohort.test.mjs
 *
 * `pickAtAge` below is the rule in plain code. The SQL in lib/cohort.ts
 * (`atAge`) is the same rule, and scripts/check-at-age.mjs holds the two
 * against each other on every post in the database.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const load = (f) => import(pathToFileURL(path.resolve(import.meta.dirname, '..', f)).href);
const { ageTolerance, cohortSupport, THRESHOLDS } = await load('lib/status.ts');
const { pickAtAge } = await load('lib/at-age.ts');

let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log('ok  ', name);
};

test('the tolerance is 6 hours at 24, 12 at 72 and 24 at 7 days', () => {
  assert.equal(ageTolerance(24), 6);
  assert.equal(ageTolerance(72), 12);
  assert.equal(ageTolerance(168), 24);
});

test('the tolerance never falls under 6 hours or rises over 24', () => {
  assert.equal(ageTolerance(12), 6);
  assert.equal(ageTolerance(720), 24);
});

const r = (age, views) => ({ age, views });

test('a reading taken 12 minutes after publishing is not a 72 hour figure', () => {
  assert.equal(pickAtAge([r(0.2, 14)], 72, ageTolerance(72)), null);
});

test('a reading under an hour old is not a 24 hour figure', () => {
  assert.equal(pickAtAge([r(0.9, 30)], 24, ageTolerance(24)), null);
});

test('the reading closest to the target wins, earlier or later', () => {
  assert.deepEqual(pickAtAge([r(19, 80), r(26, 120)], 24, 6), r(26, 120));
  assert.deepEqual(pickAtAge([r(22, 95), r(29, 130)], 24, 6), r(22, 95));
});

test('the edges of the tolerance are inside it, one step past is not', () => {
  assert.deepEqual(pickAtAge([r(18, 70)], 24, 6), r(18, 70));
  assert.deepEqual(pickAtAge([r(30, 140)], 24, 6), r(30, 140));
  assert.equal(pickAtAge([r(17.99, 70)], 24, 6), null);
  assert.equal(pickAtAge([r(30.01, 140)], 24, 6), null);
});

test('two readings equally far from the target: the earlier one', () => {
  assert.deepEqual(pickAtAge([r(27, 125), r(21, 90)], 24, 6), r(21, 90));
});

test('a missing snapshot is missing: no figure is borrowed from a neighbouring day', () => {
  // Read at 5h and at 53h, with the day between them missed.
  assert.equal(pickAtAge([r(5, 40), r(53, 160)], 24, 6), null);
});

test('a reading with no views figure is not a reading of views', () => {
  assert.deepEqual(pickAtAge([r(24, null), r(27, 110)], 24, 6), r(27, 110));
  assert.equal(pickAtAge([r(24, null)], 24, 6), null);
});

test('a reading from before the post was published is ignored', () => {
  assert.equal(pickAtAge([r(-2, 0)], 24, 6), null);
});

test('no readings at all: no figure', () => {
  assert.equal(pickAtAge([], 24, 6), null);
});

test('the audit case, 35 posts against 7: both medians shown, no percentage', () => {
  assert.equal(cohortSupport(35, 7), 'small');
});

test('fewer than the minimum sample on either side: no comparison', () => {
  assert.equal(cohortSupport(40, THRESHOLDS.minSamplePosts - 1), 'none');
  assert.equal(cohortSupport(0, 30), 'none');
});

test('both sides at the urgent sample or above: the percentage is stated', () => {
  assert.equal(cohortSupport(THRESHOLDS.minSamplePostsUrgent, THRESHOLDS.minSamplePostsUrgent), 'full');
  assert.equal(cohortSupport(39, 9), 'full');
});

test('the smaller side decides, whichever period it is', () => {
  assert.equal(cohortSupport(5, 40), cohortSupport(40, 5));
});

console.log(`\n${passed} passed`);
