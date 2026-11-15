import { sql } from '@/lib/db';
import { DASHBOARD_TZ, type TimeWindow } from '@/lib/period';
import { notStory } from '@/lib/stories';
import { getDailyGains } from '@/lib/follower-store';
import { addDays, attributeThemes, type ThemeAttribution } from '@/lib/theme-attribution';

/**
 * The reads behind the theme table on Growth. The rule is in
 * lib/theme-attribution.ts.
 *
 * One account only, named in both queries: the posts and the followers have
 * to belong to the same account, or a Facebook Page post is set against
 * Instagram's followers. Stories are left out, as everywhere, and cannot be
 * tagged. Posts are taken from `lookaheadDays` before the period, because a
 * post published the day before the period opens still covers its first
 * days. A post's day is its publish date in the dashboard's time zone.
 */
export async function getThemeAttribution(
  platform: string,
  w: TimeWindow,
  lookaheadDays: number
): Promise<ThemeAttribution> {
  const lookahead = Math.max(0, Math.min(Math.floor(lookaheadDays), 14));
  const day = `(p.published_at AT TIME ZONE '${DASHBOARD_TZ}')::date`;
  const [posts, gains] = await Promise.all([
    sql(
      `SELECT ${day}::text AS day, NULLIF(p.content_theme, '') AS theme
       FROM content_posts p
       WHERE p.platform = $1 AND p.published_at IS NOT NULL AND ${notStory()}
         AND ${day} >= $2::date AND ${day} <= $3::date`,
      [platform, addDays(w.startDate, -lookahead), w.endDate]
    ),
    getDailyGains(platform, w),
  ]);
  return attributeThemes(
    posts.map((p) => ({ day: p.day as string, theme: (p.theme as string) ?? null })),
    gains.map((g) => ({ day: g.recorded_on, gained: g.gained })),
    lookahead
  );
}
