import Link from 'next/link';
import { parsePeriod, type PeriodParams } from '@/lib/period';
import { PeriodPicker } from '@/components/PeriodPicker';
import { getLatestAudience, getWeeklyFollowerGains } from '@/lib/queries';
import { includesOpeningStep, includesReading } from '@/lib/baseline';
import { getAccountFollowers, type AccountFollowers } from '@/lib/follower-store';
import { gapSentence, signed } from '@/lib/followers';
import { BaselineNote, ReportedGainsNote } from '@/components/baseline';
import {
  StatTile,
  TrendChart,
  Panel,
  Empty,
  SectionHeading,
  PageHeader,
  Disclosure,
  Note,
} from '@/components/charts';
import { C, full, platformColor, platformLabel, shortDate } from '@/lib/theme';
import { BackLink } from '@/components/overview';
import { getActivePlatforms, parsePlatform, withFilters } from '@/lib/overview';
import { getWindowAnalytics } from '@/lib/ytanalytics-store';
import { YouTubeAnalytics } from '@/components/YouTubeAnalytics';

export const dynamic = 'force-dynamic';

/**
 * Where a follower total came from, read from the row's own `source`. The
 * profile is read by the collector on the laptop, never by an API, and a
 * total can also be typed in by hand. A value this page does not know is
 * shown as it is stored, not folded into "the API".
 */
function sourceLabel(source: unknown): string {
  if (source === 'api') return 'From the API';
  if (source === 'scrape') return 'From the collector';
  if (source === 'manual') return 'Entered by hand';
  return source ? `Source: ${String(source)}` : 'Source not recorded';
}

/**
 * The accounts an API can read. Each gets the same pair of charts, so the
 * Facebook Page is inspected the same way Instagram is rather than showing a
 * single current number with no history behind it.
 */
const YOUTUBE = {
  platform: 'youtube',
  name: 'YouTube',
  gainsNote: 'The public YouTube counts give a subscriber total and no daily gains, so there is nothing to draw here. Daily gains and losses come from YouTube Analytics, below. The total above is rounded by YouTube to three figures once it passes 1,000.',
} as const;

const TRACKED = [
  { platform: 'instagram', name: 'Instagram', gainsNote: 'Daily gains reported by Instagram, grouped by week. Backfilled 30 days on first sync, which is as far back as the API goes.' },
  { platform: 'facebook', name: 'Facebook Page', gainsNote: 'Daily follows reported by the Page, grouped by week. Backfilled 30 days on first sync.' },
] as const;

export default async function AudiencePage({
  searchParams,
}: {
  searchParams: Promise<PeriodParams & { platform?: string; back?: string }>;
}) {
  const sp = await searchParams;
  const period = parsePeriod(sp);
  // YouTube gets its pair of charts once a subscriber total or a video is stored.
  const tracked = (await getActivePlatforms()).includes('youtube') ? [...TRACKED, YOUTUBE] : [...TRACKED];
  const ytAnalytics = tracked.some((t) => t.platform === 'youtube') ? await getWindowAnalytics(period) : null;
  // One read per account through lib/follower-store.ts: the same net change
  // and the same reported gains the Overview and Growth state.
  const [latest, accounts, weeklyGains] = await Promise.all([
    getLatestAudience(),
    Promise.all(tracked.map((t) => getAccountFollowers(t.platform, period))),
    Promise.all(tracked.map((t) => getWeeklyFollowerGains(t.platform, period))),
  ]);
  const instagram = accounts.find((a) => a.platform === 'instagram') ?? null;
  const igReported = instagram?.reported ?? null;

  /**
   * The most recent snapshot across every account. getLatestAudience returns one
   * row per platform and promises no particular order, so the newest date is
   * taken rather than assumed to be first.
   */
  const newestSnapshot = latest
    .map((r) => r.recorded_on as string)
    .filter(Boolean)
    .sort()
    .at(-1);

  return (
    <div className="space-y-5">
      {sp.back === 'overview' && (
        <BackLink href={withFilters('/dashboard', period, parsePlatform(sp.platform))}>Back to Overview</BackLink>
      )}
      <PageHeader
        title="Audience"
        meta={[
          { label: 'Accounts tracked', value: String(latest.length) },
          { label: 'Latest snapshot', value: newestSnapshot ? shortDate(newestSnapshot) : '--' },
        ]}
      />

      <Disclosure summary="Why this history only goes back so far">
        Follower counts have no history in the platform APIs, so they exist only from the day
        recording started. Instagram and the Facebook Page were each backfilled 30 days on the first
        sync, which is as far back as Meta goes. Everything after that is a daily snapshot.
      </Disclosure>

      <PeriodPicker period={period} />

      {latest.length === 0 ? (
        <Empty message="No snapshots recorded yet. The first sync writes them." />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {latest.map((r) => (
            <StatTile
              key={r.platform as string}
              size="hero"
              label={platformLabel(r.platform as string)}
              value={full(r.followers as number)}
              sub={`${sourceLabel(r.source)}, ${shortDate(r.recorded_on as string)}`}
            />
          ))}
        </div>
      )}

      {tracked.map((t, i) => {
        const account: AccountFollowers = accounts[i];
        const gains = weeklyGains[i] as Record<string, unknown>[];
        // The shared rule: an uncertain opening total is named and not drawn,
        // and the platform's reported gains are labelled as reported.
        const affected = account.uncertain;
        const change = account.net;
        const { net, reported } = account;
        const gap = gapSentence(account);
        const totalPoints = account.points.map((r) => ({
          label: shortDate(r.recorded_on),
          value: r.followers,
        }));
        const gainPoints = gains.map((r) => ({
          label: shortDate(r.week as string),
          value: (r.gained as number) ?? 0,
        }));

        return (
          <div key={t.platform} id={t.platform} className="space-y-5">
            <SectionHeading note={period.label}>{t.name}</SectionHeading>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <StatTile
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
                label="New followers, as reported"
                value={reported ? full(reported.gained) : 'Not reported'}
                sub={
                  reported
                    ? `Daily figures from Meta across ${reported.days} days, ${shortDate(reported.from)} to ${shortDate(
                        reported.to
                      )}, before unfollows`
                    : 'This account gives no daily gains'
                }
              />
            </div>
            {gap && <Note>{gap}</Note>}

            <Panel
              title={`${t.name} followers over time`}
              description="Total followers at each daily snapshot."
            >
              {affected && <BaselineNote b={affected} change={change} readingInWindow={includesReading(affected, period)} />}
              <TrendChart
                points={totalPoints}
                color={platformColor(t.platform)}
                baseline="fit"
                valueLabel="Followers"
                emptyMessage="Needs at least two daily snapshots in this window. This chart fills in as the sync runs."
              />
            </Panel>

            <Panel
              title={affected ? `New ${t.name} followers per week, as reported by Meta` : `New ${t.name} followers per week, as reported`}
              description={t.gainsNote}
            >
              {includesOpeningStep(affected, period) && <ReportedGainsNote b={affected} />}
              <TrendChart
                points={gainPoints}
                color={platformColor(t.platform)}
                valueLabel="New followers, as reported"
                emptyMessage="No follower gain history in this window yet."
              />
            </Panel>

            {t.platform === 'youtube' && <YouTubeAnalytics data={ytAnalytics} period={period} />}
          </div>
        );
      })}

      <Panel
        title="No theme correlation yet"
        description={
          igReported
            ? `In this window Instagram reported ${igReported.gained} new followers, on ${igReported.daysWithGain} of ${igReported.days} days. Too few events to split across themes without inventing a pattern.`
            : 'Instagram reported no daily follower figures in this window, so there is nothing to split across themes.'
        }
        detail={{
          summary: 'What it would take, and the account this page cannot see',
          children: (
            <>
              Splitting {igReported ? igReported.gained : 'so few'} follower events across content themes would be fitting a
              story to a handful of events, and you would make content decisions on noise. The
              snapshots are being recorded now so the question becomes answerable later, once
              follower events outnumber themes by enough to tell them apart.
              <br />
              <br />
              Separately, your Facebook Profile is where your actual audience is, and Meta exposes
              no API for personal profiles at all. Its total above comes from the collector on your
              laptop when you press Collect, or from the{' '}
              <Link href="/admin/audience" style={{ color: C.text, textDecoration: 'underline' }}>
                audience entry screen
              </Link>{' '}
              if you type one in. The card says which. The Profile has no chart here: its history is
              on the Profile page.
            </>
          ),
        }}
      >
        <p className="text-sm" style={{ color: C.muted }}>
          Recording continues daily, so this becomes answerable without any action from you.
        </p>
      </Panel>
    </div>
  );
}
