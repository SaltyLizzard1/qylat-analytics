/**
 * What each figure on the dashboard means, written once.
 *
 * The same number was being called "views to date" on one page and "lifetime
 * views" on another, and "new followers" meant a gross count on one page and
 * a net change on the next. A figure that changes its name between pages
 * reads as two figures. Pages take their wording from here, and the Overview
 * lists these definitions under "What each figure means".
 *
 * Nothing here reads the database, so the wording can be tested, and
 * tests/definitions.test.mjs also scans the dashboard's pages for the
 * retired wording so it cannot drift back.
 */

export const TERMS = {
  /** A post's running total since it was published, as of its last read. */
  viewsToDate: 'Views to date',
  /** Activity that happened on the days of the selected period. Only YouTube Analytics has this. */
  viewsInPeriod: 'Views in this period',
  /** Last follower total in the period minus the first. */
  followersNet: 'Net change in followers',
  /** The platform's own daily count of new followers, added up. */
  followersReported: 'New followers, as reported',
  /** Shown where a figure was never read. Never a zero. */
  noFigure: 'No figure',
} as const;

/** "Views at 72h": one reading taken near that age, inside the tolerance in lib/status.ts. */
export function viewsAtAge(short: string): string {
  return `Views at ${short}`;
}

export type Definition = { term: string; means: string };

export const DEFINITIONS: Definition[] = [
  {
    term: TERMS.viewsToDate,
    means:
      'A post’s running total since it was published, as of the last time it was read. Posts of different ages are mixed, so an older post has had longer to collect views. This is the only kind of views figure Meta gives for a post: there is no "views this week".',
  },
  {
    term: 'Views at 24h, 72h or 7 days',
    means:
      'One reading of a post taken near that age: within 6 hours of 24h, 12 hours of 72h, or 24 hours of 7 days. Posts are comparable at the same age, so this is the figure used wherever posts or formats are compared. A post with no reading near that age has no figure.',
  },
  {
    term: TERMS.viewsInPeriod,
    means:
      'Views that happened on the days of the selected period, whenever the video was published. Only YouTube Analytics reports this, and only for YouTube.',
  },
  {
    term: TERMS.followersNet,
    means:
      'The last follower total in the period minus the first, with both totals and their dates shown. People who unfollowed are already taken off.',
  },
  {
    term: TERMS.followersReported,
    means:
      'Meta’s own daily count of new followers, added up over the period. It counts people who followed and takes nothing off for people who left, so it can be higher than the net change. Unfollows are not reported per day and are not stored.',
  },
  {
    term: 'Clicks, possible clicks and sessions',
    means:
      'Clicks are people, from your own redirect log. Possible clicks may be a person or Meta’s own fetcher and are never added to clicks. Sessions are visits counted by Google Analytics. They come from separate systems and are never divided into a rate.',
  },
  {
    term: `${TERMS.noFigure}, or a dash`,
    means:
      'The figure was never read, or the platform did not return it. It is not a zero. A zero on this dashboard always means the platform reported zero.',
  },
];

/**
 * A figure for display: the formatted value, or the "no figure" wording when
 * it was never read. Zero is a real value and is formatted like any other.
 */
export function figure(value: number | null | undefined, format: (n: number) => string): string {
  return value === null || value === undefined ? TERMS.noFigure : format(value);
}
