import Link from 'next/link';
import { parsePeriod } from '@/lib/period';
import { PeriodPicker } from '@/components/PeriodPicker';
import { getWeeklyGrowthOverlap } from '@/lib/queries';
import { PageHeader, Panel, PairedTrend, Empty, StatTile, Disclosure, Note } from '@/components/charts';
import { StatusLegend } from '@/components/status';
import { growthStatus, themeEvidence } from '@/lib/status';
import { includesOpeningStep } from '@/lib/baseline';
import { getAccountFollowers } from '@/lib/follower-store';
import { signed } from '@/lib/followers';
import { getThemeAttribution } from '@/lib/theme-attribution-store';
import { ReportedGainsNote } from '@/components/baseline';
import { C, SERIES, full, platformColor, shortDate } from '@/lib/theme';

export const dynamic = 'force-dynamic';

const LOOKAHEAD_DAYS = 2;
/** The one account whose follower gains this page draws. */
const GROWTH_PLATFORM = 'instagram';

export default async function GrowthPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; compare?: string }>;
}) {
  const period = parsePeriod(await searchParams);
  const [attribution, weekly, account] = await Promise.all([
    // Instagram posts against Instagram followers, in the selected period.
    getThemeAttribution(GROWTH_PLATFORM, period, LOOKAHEAD_DAYS),
    getWeeklyGrowthOverlap(period),
    // The follower figures for the selected period, read the same way the
    // Overview and Audience read them.
    getAccountFollowers(GROWTH_PLATFORM, period),
  ]);
  const themes = attribution.themes;
  const t = attribution.totals;
  const igPosts = attribution.posts.tagged + attribution.posts.untagged;
  const openingStep = includesOpeningStep(account.uncertain, period) ? account.uncertain : null;
  const { net, reported } = account;

  const postPoints = weekly.map((r) => ({
    label: shortDate(r.week as string),
    value: (r.posts as number) ?? 0,
  }));
  const followerPoints = weekly.map((r) => ({
    label: shortDate(r.week as string),
    value: (r.gained as number) ?? 0,
  }));

  const weeks = weekly.length;
  // Days the platform reported a figure for, not days that happened to have a gain.
  const growth = reported ? growthStatus(reported.gained, reported.days) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Growth"
        meta={[
          { label: 'Account', value: 'Instagram only' },
          { label: 'Weeks of overlap', value: String(weeks) },
          { label: 'Days with a gain', value: reported ? `${reported.daysWithGain} of ${reported.days}` : '--' },
        ]}
      />

      <Disclosure summary="Why this page is Instagram only">
        Follower gain set against what you published. The Facebook Page has almost no followers to
        gain, and your personal Facebook profile, which is where your audience actually is, has no
        API at all. Mixing them in would put a running total beside a daily gain, which is the fault
        that once reported 108 new followers in a week when the real figure was closer to ten.
      </Disclosure>

      <PeriodPicker period={period} />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <StatusLegend />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          size="hero"
          label="Net change in followers"
          value={net ? signed(net.delta) : 'Not known'}
          sub={
            net
              ? `${full(net.from.followers)} on ${shortDate(net.from.recorded_on)} to ${full(net.to.followers)} on ${shortDate(
                  net.to.recorded_on
                )}, unfollows taken off`
              : 'Needs two totals inside this window'
          }
        />
        <StatTile
          size="hero"
          label="New followers, as reported"
          value={reported ? full(reported.gained) : 'Not reported'}
          sub={
            reported
              ? `Daily figures from Meta, a gain on ${reported.daysWithGain} of ${reported.days} days, before unfollows`
              : 'No daily figures in this window'
          }
          status={growth}
        />
        <StatTile
          size="hero"
          label="Weeks of overlap"
          value={String(weeks)}
          sub="weeks with both post and follower data"
        />
        <StatTile
          size="hero"
          label="Themes tagged"
          value={String(themes.length)}
          sub={
            attribution.posts.untagged > 0
              ? `${attribution.posts.untagged} of ${igPosts} Instagram posts in this period have no tag`
              : 'every Instagram post in this period is tagged'
          }
        />
      </div>

      <Panel
        title="Publishing against follower gain, by week"
        description="Two charts sharing an x axis, never one chart with two y axes."
        detail={{
          summary: 'Why these are two charts and not one',
          children:
            'Posts and followers are different quantities on different scales. A shared y axis would assert a relationship the data has not earned, which is the most common way a chart lies. Aligning the x axis lets you compare the shapes without the chart claiming they move together.',
        }}
      >
        {weeks < 2 ? (
          <Empty message="Needs at least two weeks with both post and follower data." />
        ) : (
          <>
          {openingStep && <ReportedGainsNote b={openingStep} />}
          <PairedTrend
            top={{ points: postPoints, label: 'Posts published', color: SERIES.general }}
            bottom={{ points: followerPoints, label: 'New Instagram followers, as reported', color: platformColor('instagram') }}
          />
          </>
        )}
      </Panel>

      <Panel
        title="New followers after each content theme"
        description={`Exploratory. Instagram posts only, in the selected period. A day belongs to a theme when one of its posts was published that day or in the ${LOOKAHEAD_DAYS} days before.`}
      >
        {themes.length === 0 ? (
          <div>
            <Empty message="No Instagram post in this period carries a content theme, so there is nothing to set the followers against." />
            <div className="mt-4">
              <Link
                href="/admin/posts"
                className="inline-block px-4 py-2 text-sm font-semibold"
                style={{
                  background: C.text,
                  color: C.onInk,
                  border: `1px solid ${C.text}`,
                  borderRadius: '6px',
                  textDecoration: 'none',
                }}
              >
                Tag posts
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  <Th>Theme</Th>
                  <Th right>Posts</Th>
                  <Th right>New followers, days alone</Th>
                  <Th right>New followers, shared days</Th>
                  <Th>How far to read it</Th>
                </tr>
              </thead>
              <tbody>
                {themes.map((r) => {
                  const evidence = themeEvidence(r.aloneFollowers);
                  return (
                    <tr key={r.theme} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <Td>{r.theme}</Td>
                      <Td right>{r.posts}</Td>
                      <Td right bold>
                        {full(r.aloneFollowers)}{' '}
                        <span style={{ color: C.muted, fontWeight: 400 }}>on {r.aloneDays} {r.aloneDays === 1 ? 'day' : 'days'}</span>
                      </Td>
                      <Td right>
                        {full(r.sharedFollowers)}{' '}
                        <span style={{ color: C.muted }}>on {r.sharedDays} {r.sharedDays === 1 ? 'day' : 'days'}</span>
                      </Td>
                      <Td>
                        <span className="text-xs" style={{ color: C.muted }} title={evidence.reason}>
                          {evidence.label}
                        </span>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Note>
          Where the {full(t.reported)} new followers Instagram reported in this period fall, each counted
          once: {full(t.alone)} on days one theme covers alone, {full(t.shared)} on days shared by more than
          one theme or by a theme and an untagged post, {full(t.untagged)} on days only untagged posts cover,
          and {full(t.noPost)} on days no post covers. That adds up to {full(attribution.check)}. The shared
          column lists the same followers against every theme that shares the day, so it does not add up
          down the table and is not meant to.
        </Note>

        <Disclosure summary="Why this is exploratory, and what it cannot tell you">
          This shows which posts came before the days followers arrived. It does not show that a theme
          brought them. A follower who arrives the day after a reel may have come from that reel, from a
          story, from a search, or from someone else sharing you, and Instagram reports only a daily
          count, with no link between a follow and a post. Followers on shared days cannot be given to any
          one theme, so they are listed apart and never split. {attribution.posts.untagged > 0
            ? `${attribution.posts.untagged} of ${igPosts} Instagram posts in this period have no tag, so the days they cover cannot be read by theme at all.`
            : 'Every Instagram post in this period is tagged.'}{' '}
          No row is ever marked as worth acting on: with daily counts this small, the most a row can be
          is worth a closer look.
        </Disclosure>
      </Panel>
    </div>
  );
}

function Th({ children, right = false }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th
      className="text-xs uppercase font-normal px-2 py-2"
      style={{ color: C.muted, textAlign: right ? 'right' : 'left', letterSpacing: '0.08em' }}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  right = false,
  bold = false,
}: {
  children: React.ReactNode;
  right?: boolean;
  bold?: boolean;
}) {
  return (
    <td
      className="px-2 py-2.5 tabular-nums"
      style={{ textAlign: right ? 'right' : 'left', color: C.text, fontWeight: bold ? 600 : 400 }}
    >
      {children}
    </td>
  );
}
