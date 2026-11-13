/**
 * What the Funnel page may say about clicks and sessions on one link.
 *
 * Clicks come from the redirect log and sessions from Google Analytics. They
 * are two systems counting two different things, and nothing joins a session
 * to the click that caused it: Google Analytics carries the link's tag, not a
 * click id. So there is no rate between them. The page once divided sessions
 * by clicks and called it "Arrived", and on 20 Oct 2026 that read 383.3%: 23
 * sessions against 6 counted clicks. A share of clicks cannot exceed 100%, so
 * the figure was never a share of anything.
 *
 * What can be said is narrower and true: each count on its own, and a plain
 * note when sessions exist that the counted clicks cannot account for. That
 * note is a fact about the record, not a judgement, so it carries no status
 * colour.
 *
 * Nothing here reads the database, so the rule can be tested directly.
 */

export type FunnelNote = {
  kind: 'no-click' | 'more-sessions';
  /** Short text for the table cell. */
  label: string;
  /** The full sentence, for the cell's title. */
  why: string;
};

const CAUSES =
  'Possible causes: your own visits, which Google Analytics counts and the click log marks as tests, a click the log judged a crawler, or the tagged address opened without going through the /go/ link.';

/**
 * `clicks` are clicks judged to be people. `possible` are the uncertain
 * ones: a plain browser arriving from facebook.com or instagram.com, which a
 * person and Meta's own fetcher produce identically. They are shown beside
 * clicks and never added to them. Nothing is capped and nothing is dropped:
 * every session and every click stays in its own column.
 */
export function funnelNote(clicks: number, possible: number, sessions: number): FunnelNote | null {
  if (sessions <= 0) return null;
  const s = `${sessions} session${sessions === 1 ? '' : 's'}`;
  if (clicks + possible === 0) {
    return {
      kind: 'no-click',
      label: 'Sessions, no click',
      why: `Google Analytics recorded ${s} on this link's tag and the redirect log has no click from a person. ${CAUSES}`,
    };
  }
  if (sessions > clicks + possible) {
    return {
      kind: 'more-sessions',
      label: 'More sessions than clicks',
      why: `Google Analytics recorded ${s} on this link's tag against ${clicks} counted and ${possible} possible click${
        clicks + possible === 1 ? '' : 's'
      }. ${CAUSES}`,
    };
  }
  return null;
}

/**
 * A link's platform, as a label. The links table knows four platforms and
 * cannot tell the Facebook Page from the Facebook Profile, so a link filed
 * under facebook is labelled Facebook and nothing narrower. The dashboard's
 * general label for that value is "Facebook Page", which is right for a post
 * and wrong for a link such as fb-profile-quiz.
 */
export function linkPlatformLabel(platform: string | null, general: (p: string | null) => string): string {
  return platform === 'facebook' ? 'Facebook' : general(platform);
}
