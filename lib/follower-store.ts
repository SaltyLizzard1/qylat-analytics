import { sql } from '@/lib/db';
import { windowDateExpr, type TimeWindow } from '@/lib/period';
import {
  affects,
  getFollowerTotals,
  getUncertainBaseline,
  supportedTotals,
  type UncertainBaseline,
} from '@/lib/baseline';
import { summariseFollowers, type DailyGain, type FollowerSummary, type FollowerTotal } from '@/lib/followers';

/**
 * The follower figures for one account in one window, read once and in one
 * way. The definitions are in lib/followers.ts. The rule for an uncertain
 * opening total is in lib/baseline.ts and is applied here, so every page gets
 * it without restating it.
 */

export type AccountFollowers = FollowerSummary & {
  platform: string;
  /** The totals the window stands on, oldest first, uncertain opening reading left out. */
  points: FollowerTotal[];
  /** Set when the window is affected by an uncertain opening total. */
  uncertain: UncertainBaseline | null;
};

/** The platform's reported daily gains inside a window, one row per day it reported. */
export async function getDailyGains(platform: string, w: TimeWindow): Promise<DailyGain[]> {
  const rows = await sql(
    `SELECT recorded_on::text AS recorded_on, new_followers FROM audience_snapshots
     WHERE platform = $1 AND new_followers IS NOT NULL AND ${windowDateExpr(w, 'recorded_on')} ORDER BY recorded_on`,
    [platform]
  );
  return rows.map((r) => ({ recorded_on: r.recorded_on as string, gained: Number(r.new_followers) }));
}

export async function getAccountFollowers(platform: string, w: TimeWindow): Promise<AccountFollowers> {
  const [stored, gains, baseline] = await Promise.all([
    getFollowerTotals(platform, w),
    getDailyGains(platform, w),
    getUncertainBaseline(platform),
  ]);
  const uncertain = affects(baseline, w) ? baseline : null;
  const { points } = supportedTotals(stored, uncertain);
  return { platform, points, uncertain, ...summariseFollowers(points, gains) };
}
