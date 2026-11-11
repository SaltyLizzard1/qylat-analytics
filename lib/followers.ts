/**
 * The one definition of a follower figure for a window. Overview, Audience and
 * Growth all read it from here, so the same account in the same window cannot
 * show three different numbers.
 *
 * Two measurements exist and they are not the same thing:
 *
 *   - NET CHANGE is the last stored total inside the window minus the first.
 *     It is what the follower count actually did, unfollows included. It
 *     exists for every account that has two totals in the window.
 *   - REPORTED NEW FOLLOWERS is the sum of the daily gains the platform
 *     reported for the days of the window. It is gross: it counts people who
 *     followed and takes nothing off for people who left. Only Instagram and
 *     the Facebook Page report it.
 *
 * Unfollows are not stored anywhere, because Meta does not report them per
 * day. The gap between the two figures is therefore unfollows plus timing (a
 * day's reported gain shows in the next day's total, and Meta revises recent
 * days), and it is described as that, never presented as a count of unfollows.
 *
 * Nothing here reads the database, so the rules can be tested directly. The
 * reads are in lib/follower-store.ts.
 */

export type FollowerTotal = { recorded_on: string; followers: number };

/** One day's gain as the platform reported it. A day with no row is unknown, not zero. */
export type DailyGain = { recorded_on: string; gained: number };

export type NetChange = { delta: number; from: FollowerTotal; to: FollowerTotal };

export type ReportedGains = {
  /** Sum of the daily figures. Gross. */
  gained: number;
  /** Days of the window the platform reported a figure for, zero included. */
  days: number;
  /** Of those, the days with at least one new follower. */
  daysWithGain: number;
  /** First and last day a figure exists for, inside the window. */
  from: string;
  to: string;
};

export type FollowerSummary = {
  net: NetChange | null;
  reported: ReportedGains | null;
  /**
   * Reported gains minus net change, where both exist. Unfollows plus timing.
   * It can be negative, when the total rose before the daily figure caught up.
   */
  gap: number | null;
};

/**
 * `totals` are the totals the window can stand on, oldest first: the caller
 * has already left out an uncertain opening reading by the rule in
 * lib/baseline.ts. `gains` are the reported daily figures inside the window.
 */
export function summariseFollowers(totals: FollowerTotal[], gains: DailyGain[]): FollowerSummary {
  const ordered = [...totals].sort((a, b) => a.recorded_on.localeCompare(b.recorded_on));
  const net: NetChange | null =
    ordered.length >= 2
      ? {
          delta: ordered[ordered.length - 1].followers - ordered[0].followers,
          from: ordered[0],
          to: ordered[ordered.length - 1],
        }
      : null;

  const days = [...gains].sort((a, b) => a.recorded_on.localeCompare(b.recorded_on));
  const reported: ReportedGains | null =
    days.length > 0
      ? {
          gained: days.reduce((n, d) => n + d.gained, 0),
          days: days.length,
          daysWithGain: days.filter((d) => d.gained > 0).length,
          from: days[0].recorded_on,
          to: days[days.length - 1].recorded_on,
        }
      : null;

  return { net, reported, gap: net && reported ? reported.gained - net.delta : null };
}

/** "+6" or "-2" or "0". The sign is part of a net change. */
export function signed(n: number): string {
  return `${n > 0 ? '+' : ''}${n.toLocaleString('en-US')}`;
}

/**
 * Why the two figures differ, in one sentence, for an information button.
 * Empty when there is nothing to explain.
 */
export function gapSentence(s: FollowerSummary): string {
  if (s.gap === null || s.gap === 0) return '';
  if (s.gap > 0) {
    return `The two differ by ${s.gap.toLocaleString('en-US')}. That is people who unfollowed, which Meta does not report per day and this dashboard does not store, plus timing: a day's reported gain shows in the next day's total.`;
  }
  return `The total rose by ${Math.abs(s.gap).toLocaleString('en-US')} more than the reported daily figures add up to. Meta revises its daily figures for recent days, and a day's gain shows in the next day's total.`;
}
