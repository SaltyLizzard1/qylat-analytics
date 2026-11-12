/**
 * Which reading counts as a post's figure at a given age, in plain code.
 *
 * The dashboard applies this rule in SQL (`atAge` in lib/cohort.ts), because
 * the medians are worked out in the database. This is the same rule written
 * once more so it can be tested without a database, and so
 * scripts/check-at-age.mjs can hold the SQL against it on real rows. If the
 * two ever disagree, the check fails and names the post.
 *
 * The rule: of the readings that have a views figure and were taken within
 * `toleranceHours` of `targetHours`, the one closest to the target. A tie
 * goes to the earlier reading. No such reading means no figure, which is
 * missing and never zero.
 */

export type Reading = { age: number; views: number | null };

export function pickAtAge<T extends Reading>(readings: T[], targetHours: number, toleranceHours: number): T | null {
  let best: T | null = null;
  for (const reading of readings) {
    if (reading.views === null || reading.views === undefined) continue;
    if (reading.age < targetHours - toleranceHours || reading.age > targetHours + toleranceHours) continue;
    if (best === null) {
      best = reading;
      continue;
    }
    const d = Math.abs(reading.age - targetHours);
    const bestD = Math.abs(best.age - targetHours);
    if (d < bestD || (d === bestD && reading.age < best.age)) best = reading;
  }
  return best;
}
