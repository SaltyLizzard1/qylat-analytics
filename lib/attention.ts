import { getUncertainBaseline, includesOpeningStep, reportedGainsDisclosure, type UncertainBaseline } from '@/lib/baseline';
import { sql } from '@/lib/db';
import { notStory } from '@/lib/stories';
import {
  engagementFindings,
  formatFindings,
  idleLinkStatus,
  pageUpdateStatus,
  taggingStatus,
  trendStatus,
  LEVEL_RANK,
  THRESHOLDS,
  type Level,
} from '@/lib/status';
import { getFormatBenchmarkAtAge, type FormatAtAge } from '@/lib/cohort';
import { getPlatformTotals, type PlatformRow } from '@/lib/overview';
import { getPageUpdates } from '@/lib/queries';
import { windowExpr, windowDateExpr, periodPhrase, type Period } from '@/lib/period';
import { platformLabel, formatLabel } from '@/lib/theme';
import { linkPlatformLabel } from '@/lib/funnel';

/**
 * The attention list on the overview.
 *
 * One place that asks every part of the dashboard "is anything wrong", so the
 * first screen answers what to work on rather than leaving it to be found by
 * clicking through seven tabs. Sorted worst first.
 *
 * Nothing here invents a finding. Every check refuses to report below the
 * minimum sample in lib/status.ts, so a quiet week reads as quiet rather than
 * as a crisis.
 *
 * The trend, engagement and format checks read the selected period, from the
 * same rows the Overview's tiles and format chart are drawn from, so a figure
 * in a finding is a figure on the page. The housekeeping checks (idle links,
 * untagged posts, Page updates) read all time, because they are about the
 * state of the record and not about a period.
 */

export type AttentionItem = {
  level: Level;
  title: string;
  detail: string;
  href: string;
  action: string;
};

export async function getAttentionItems(
  period: Period,
  /**
   * The rows the page already drew its totals and its format chart from. Pass
   * them and the findings cannot disagree with the page. Left out, the same
   * two reads are made here with the same period.
   */
  drawn: { totals?: PlatformRow[]; formats?: FormatAtAge[] } = {}
): Promise<AttentionItem[]> {
  const items: AttentionItem[] = [];
  const published = `posts published ${periodPhrase(period)}`;

  // Falls in clicks, sessions and followers, per platform, this window
  // against the previous one. Hidden along with the comparison, since a drop
  // "against nothing" is not a statement.
  if (period.compare === 'previous') {
    const trends: {
      what: string;
      href: string;
      rows: Record<string, unknown>[];
    }[] = [
      {
        what: 'clicks',
        href: '/dashboard/funnel',
        rows: await sql(`
          SELECT l.platform,
                 COUNT(c.id) FILTER (WHERE ${windowExpr(period, 'c.clicked_at')})::int AS cur,
                 COUNT(c.id) FILTER (WHERE ${windowExpr(period.previous, 'c.clicked_at')})::int AS prev
          FROM links l LEFT JOIN human_clicks c ON c.slug = l.slug
          GROUP BY l.platform
        `),
      },
      {
        what: 'sessions',
        href: '/dashboard/funnel',
        rows: await sql(`
          SELECT l.platform,
                 COALESCE(SUM(s.sessions) FILTER (WHERE ${windowDateExpr(period, 's.session_date')}), 0)::int AS cur,
                 COALESCE(SUM(s.sessions) FILTER (WHERE ${windowDateExpr(period.previous, 's.session_date')}), 0)::int AS prev
          FROM site_sessions s JOIN links l ON l.slug = s.content
          GROUP BY l.platform
        `),
      },
      {
        what: 'new followers',
        href: '/dashboard/audience',
        rows: await sql(`
          SELECT platform,
                 COALESCE(SUM(new_followers) FILTER (WHERE ${windowDateExpr(period, 'recorded_on')}), 0)::int AS cur,
                 COALESCE(SUM(new_followers) FILTER (WHERE ${windowDateExpr(period.previous, 'recorded_on')}), 0)::int AS prev
          FROM audience_snapshots WHERE new_followers IS NOT NULL
          GROUP BY platform
        `),
      },
    ];

    for (const t of trends) {
      for (const row of t.rows) {
        const status = trendStatus(row.cur as number, row.prev as number, t.what, period.compareLabel);
        if (status && status.level !== 'good') {
          // Reported follower gains are shown as the platform gave them. Where
          // either window takes in the step up from an uncertain first
          // reading, the finding says so. The rule is in lib/baseline.ts.
          let disclosure = '';
          if (t.what === 'new followers') {
            const uncertain = await getUncertainBaseline(row.platform as string);
            if (includesOpeningStep(uncertain, period) || includesOpeningStep(uncertain, period.previous)) {
              disclosure = `. As reported by Meta. ${reportedGainsDisclosure(uncertain as UncertainBaseline)}`;
            }
          }
          items.push({
            level: status.level,
            title: `${t.what === 'new followers' ? platformLabel(row.platform as string) : linkPlatformLabel(row.platform as string, platformLabel)} ${t.what} are down`,
            detail: `${status.reason}, ${periodPhrase(period)}${disclosure}`,
            href: t.href,
            action: 'Compare what was posted in the two windows. A quieter posting week explains most drops',
          });
        }
      }
    }
  }

  // No arrival rate check. It divided all time sessions by all time clicks
  // per platform, and nothing joins a session to a click, so the ratio was
  // not a share of anything: see lib/funnel.ts. It raised "traffic is not
  // arriving" from the same arithmetic that read 383.3% on the Funnel page.

  // Engagement per account, on the posts published in the selected period:
  // the Overview's own totals. The Profile is never judged.
  const totals = drawn.totals ?? (await getPlatformTotals(period));
  for (const f of engagementFindings(totals.filter((t) => t.platform !== 'facebook-personal'))) {
    items.push({
      level: f.status.level,
      title: `${platformLabel(f.row.platform)} engagement is low`,
      detail: `${f.status.reason}, views to date on ${f.coverage}, ${published}`,
      href: '/dashboard/platforms',
      action: 'Views are landing but nobody is reacting. Look at what the posts ask people to do',
    });
  }

  // Formats below their account's median, measured at the same age, on the
  // posts published in the selected period: the rows of the format chart.
  const ageHours = THRESHOLDS.formatAgeHours;
  const formats = drawn.formats ?? (await getFormatBenchmarkAtAge(ageHours, period));
  for (const f of formatFindings(formats, ageHours)) {
    items.push({
      level: f.status.level,
      title: `${platformLabel(f.row.platform)} ${formatLabel(f.row.format)} underperforms`,
      detail: `${f.status.reason}, ${published}`,
      href: '/dashboard/recent',
      action: 'Consider posting less of this format and more of what is working',
    });
  }

  // Links created but never clicked.
  const idle = await sql(`
    SELECT l.slug, l.created_at, COUNT(c.id)::int AS clicks
    FROM links l LEFT JOIN human_clicks c ON c.slug = l.slug
    GROUP BY l.slug, l.created_at
  `);

  const idleFlagged = idle
    .map((row) => ({ row, status: idleLinkStatus(row.clicks as number, row.created_at as string) }))
    .filter((x) => x.status !== null);

  if (idleFlagged.length > 0) {
    const worst = idleFlagged.reduce((a, b) =>
      LEVEL_RANK[a.status!.level] <= LEVEL_RANK[b.status!.level] ? a : b
    );
    items.push({
      level: worst.status!.level,
      title: `${idleFlagged.length} link${idleFlagged.length === 1 ? '' : 's'} with no clicks`,
      detail: `Longest idle: ${worst.row.slug}, ${worst.status!.reason}`,
      href: '/admin/links',
      action: 'Either use them in a post or delete them so the numbers are not diluted',
    });
  }

  // Untagged posts, which keep the theme views empty.
  const tagging = await sql(`
    SELECT COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE p.content_theme IS NULL OR p.content_theme = '')::int AS untagged
    FROM content_posts p
    WHERE ${notStory()}
  `);
  const tagStatus = taggingStatus(
    (tagging[0]?.untagged as number) ?? 0,
    (tagging[0]?.total as number) ?? 0
  );
  if (tagStatus && tagStatus.level !== 'good') {
    items.push({
      level: tagStatus.level,
      title: 'Posts have no content theme',
      detail: tagStatus.reason,
      href: '/admin/posts',
      action: 'Tag posts to connect what you published to what people clicked',
    });
  }

  // Cover photo and profile picture changes that Facebook returned as posts.
  // Kept, flagged and listed, never silently dropped.
  const updates = await getPageUpdates();
  const updateCount = updates.reduce((n, u) => n + u.posts, 0);
  const breakdown = updates.map((u) => `${u.posts} ${u.reason}`).join(', ');
  const updateStatus = pageUpdateStatus(updateCount, breakdown);
  if (updateStatus) {
    items.push({
      level: updateStatus.level,
      title: `${updateCount} blank Facebook ${updateCount === 1 ? 'post is a Page update' : 'posts are Page updates'}`,
      detail: updateStatus.reason,
      href: '/admin/posts?filter=updates',
      action: 'Check none of them is a real post that lost its caption. They are kept out of every figure',
    });
  }

  return items.sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level]);
}
