import Link from 'next/link';
import { getCohortBreakdown, getRecentPosts, getAgeCoverage, type CohortGroup, type RecentPost } from '@/lib/cohort';
import {
  parsePeriod,
  parseAge,
  applyPeriod,
  periodPhrase,
  AGE_CHOICES,
  withPeriod,
} from '@/lib/period';
import { PeriodPicker } from '@/components/PeriodPicker';
import { PageHeader, SectionHeading, Empty, Note, Disclosure } from '@/components/charts';
import { DataRows, Sub, type Column } from '@/components/DataRows';
import { CompareBars, DateTile, FigureBar, FilterBar, PlatformChip, QuietChip } from '@/components/overview';
import { StatusBadge } from '@/components/status';
import { PostThumb } from '@/components/PostThumb';
import { PERFORMANCE_SHORT, PERFORMANCE_LABEL, THRESHOLDS, ageTolerance, cohortSupport, type CohortSupport, type Level } from '@/lib/status';
import {
  C,
  CARD,
  EYEBROW,
  RADIUS,
  TITLE,
  compact,
  full,
  pct,
  platformLabel,
  formatLabel,
  platformColor,
  shortDate,
  shortDateTime,
} from '@/lib/theme';

export const dynamic = 'force-dynamic';

/** A judgement needs at least this many comparable posts behind it. */
const MIN_PEERS = 4;

/** The span that counts as a 24 hour reading, from the tolerance in lib/status.ts. */
const NEAR_24 = `${24 - ageTolerance(24)} and ${24 + ageTolerance(24)}`;

function ageLabel(hours: number): string {
  if (hours < 48) return `${Math.max(Math.round(hours), 0)}h old`;
  return `${Math.round(hours / 24)}d old`;
}

function changePct(current: number | null, previous: number | null): string | null {
  if (current === null || previous === null || !previous) return null;
  const c = ((current - previous) / previous) * 100;
  return `${c >= 0 ? '+' : ''}${c.toFixed(1)}%`;
}

/**
 * One headline figure for the cohort, with this period and the previous one
 * drawn as two bars on one scale. The earlier bar is neutral grey and the
 * change is stated in ink: a lower figure is a fact here, not a verdict.
 */
function CohortTile({
  label,
  value,
  current,
  previous,
  format,
  change,
  comparing,
  sub,
  support = 'full',
}: {
  label: string;
  /** The figure as shown, or "--" when there is none. */
  value: string;
  current: number | null;
  previous: number | null;
  format: (n: number) => string;
  /** A percentage change, only where it was already reported. */
  change?: string | null;
  comparing: boolean;
  /** A line under the figure, for the sample the figure rests on. */
  sub?: string;
  /** What the two samples can support, from cohortSupport in lib/status.ts. */
  support?: CohortSupport;
}) {
  return (
    <div className="px-4 pt-3.5 pb-4" style={CARD}>
      <p style={EYEBROW}>{label}</p>
      <p className="tabular-nums mt-1.5" style={{ ...TITLE, fontSize: 'clamp(1.9rem, 5.2vw, 2.6rem)', lineHeight: 1.05 }}>
        {value}
      </p>
      {sub && (
        <p className="text-xs mt-1" style={{ color: C.muted }}>
          {sub}
        </p>
      )}
      {comparing && support === 'none' && (
        <p className="text-xs mt-2" style={{ color: C.muted }}>
          Too few posts in one of the two periods to compare
        </p>
      )}
      {comparing && support !== 'none' && current !== null && previous !== null && (
        <div className="mt-3">
          <CompareBars current={current} previous={previous} currentLabel="This period" previousLabel="Previous" format={format} />
          {change && support === 'small' && (
            <p className="text-xs mt-1.5" style={{ color: C.muted }}>
              Small sample, so no percentage is given
            </p>
          )}
          {change && support === 'full' && (
            <p className="text-xs mt-1.5 tabular-nums" style={{ color: C.text, fontWeight: 600 }}>
              {change}{' '}
              <span style={{ color: C.muted, fontWeight: 400 }}>against the previous period</span>
            </p>
          )}
        </div>
      )}
      {comparing && support !== 'none' && current !== null && previous === null && (
        <p className="text-xs mt-2" style={{ color: C.muted }}>
          No figure for the previous period
        </p>
      )}
    </div>
  );
}

/** A reading at a fixed age. It only exists once the post has reached that age. */
function AtAgeFigure({ value, reached, label }: { value: number | null; reached: boolean; label: string }) {
  const text = !reached ? 'Not yet' : value === null ? 'No reading' : full(value);
  const real = reached && value !== null;
  return (
    <div title={!reached ? `No reading near ${label} yet` : value === null ? `No reading was taken near ${label} after publishing` : undefined}>
      <p style={{ ...EYEBROW, fontSize: '0.8125rem' }}>At {label}</p>
      <p
        className="tabular-nums"
        style={{
          color: real ? C.text : C.muted,
          fontWeight: real ? 600 : 500,
          fontSize: real ? '1.05rem' : '0.875rem',
          letterSpacing: '-0.02em',
          lineHeight: 1.3,
        }}
      >
        {text}
      </p>
    </div>
  );
}

/** A small labelled figure in a post row. */
function Small({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div title={title}>
      <p style={{ ...EYEBROW, fontSize: '0.8125rem' }}>{label}</p>
      <p className="tabular-nums" style={{ color: C.text, fontWeight: 600, fontSize: '1.05rem', letterSpacing: '-0.02em', lineHeight: 1.3 }}>
        {value}
      </p>
    </div>
  );
}

/**
 * One recent post: what it is, then how it did at the same age as every other
 * post in the list. The 24 hour bar is drawn on one scale down the page,
 * because 24 hour figures are comparable. Views now is a plain number beside
 * the post's age, with no bar: posts of different ages are not comparable on a
 * running total, and a bar would invite that comparison.
 */
function RecentRow({ p, max24 }: { p: RecentPost; max24: number }) {
  const peers = p.peer_count_24h ?? 0;

  /*
   * A post has an N-hour figure only when a reading was taken inside the
   * tolerance for that age (lib/status.ts). The query returns nothing
   * otherwise, and the row says whether the reading is still to come or was
   * never taken. It is never filled from an earlier or later reading.
   */
  const has24 = p.views_24h !== null;
  // Still inside the tolerance, so a reading may yet be taken.
  const waiting24 = !has24 && Number(p.age_hours) < 24 + ageTolerance(24);
  const reached72 = p.views_72h !== null || Number(p.age_hours) >= 72 + ageTolerance(72);
  // The post itself is inside the peer set, so require one more than the
  // minimum before the comparison means anything.
  const usable = has24 && p.peer_median_24h !== null && peers > MIN_PEERS;
  let verdict: { level: Level; label: string; why: string } | null = null;
  if (usable) {
    const ratio = (p.views_24h as number) / (p.peer_median_24h as number);
    const level: Level = ratio >= 1.3 ? 'good' : ratio >= 0.7 ? 'warning' : 'bad';
    verdict = {
      level,
      label: PERFORMANCE_SHORT[level],
      why: `${Math.round(ratio * 100)}% of the ${Math.round(p.peer_median_24h as number)} median 24h views across ${peers} ${platformLabel(
        p.platform
      )} ${formatLabel(p.format).toLowerCase()}s`,
    };
  }
  const whole = (p.caption ?? 'Untitled post').replace(/\s+/g, ' ').trim();
  const chars = Array.from(whole);
  const caption = chars.length > 110 ? `${chars.slice(0, 110).join('')}...` : whole;
  const [day, month = ''] = shortDate(p.published_at).split(' ');
  const color = platformColor(p.platform);

  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 p-3" style={{ ...CARD, borderRadius: RADIUS.md }}>
      <div className="flex items-center gap-3 min-w-0" style={{ flex: '1 1 300px' }}>
        <PostThumb
          src={p.thumbnail_url}
          recoverSrc={p.platform === 'facebook-personal' ? undefined : `/api/thumb/${p.id}`}
          label={formatLabel(p.format)}
          size={64}
          fallback={<DateTile day={day} month={month} color={color} size={64} title={`Published ${day} ${month}. No image could be loaded for this post`} />}
        />
        <div className="min-w-0">
          <p className="text-sm" style={{ color: C.text, fontWeight: 600, overflowWrap: 'anywhere', lineHeight: 1.35 }}>
            {p.permalink ? (
              <a href={p.permalink} target="_blank" rel="noopener noreferrer" style={{ color: C.text, textDecoration: 'none' }} title="Open the post">
                {caption}
              </a>
            ) : (
              caption
            )}
          </p>
          <p className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <PlatformChip platform={p.platform} />
            <QuietChip>{formatLabel(p.format)}</QuietChip>
            <span className="text-xs" style={{ color: C.muted }}>
              {shortDateTime(p.published_at)}
            </span>
          </p>
        </div>
      </div>

      {p.format === 'story' ? (
        <StoryFigures p={p} />
      ) : (
      <>
      <div className="grid grid-cols-3 gap-x-4 gap-y-2 items-end" style={{ flex: '1 1 300px' }}>
        <div className="col-span-3">
          {has24 ? (
            <FigureBar
              label={`Views at 24h, read at ${Math.round(p.read_age_24h ?? 24)}h`}
              value={p.views_24h}
              max={max24}
              color={color}
              emphasis
            />
          ) : (
            <div
              title={
                waiting24
                  ? `No reading has been taken between ${NEAR_24} hours after publishing yet.`
                  : `No reading was taken between ${NEAR_24} hours after this post was published.`
              }
            >
              <p style={{ ...EYEBROW, fontSize: '0.8125rem' }}>Views at 24h</p>
              <p className="text-sm" style={{ color: C.muted }}>
                {waiting24 ? 'No 24 hour reading yet' : 'No reading near 24 hours'}
              </p>
            </div>
          )}
        </div>
        <AtAgeFigure value={p.views_72h} reached={reached72} label="72h" />
        <Small
          label={`Now, ${ageLabel(Number(p.age_hours))}`}
          value={compact(p.views)}
          title="Total views to date. Not comparable between posts of different ages."
        />
        <Small label="Eng. rate" value={pct(p.engagement, p.views)} />
      </div>

      <div className="flex items-center justify-between gap-4" style={{ flex: '0 1 220px' }}>
        <Small label="Saves" value={p.saves === null ? '--' : String(p.saves)} />
        <div style={{ textAlign: 'right' }}>
          <p style={{ ...EYEBROW, fontSize: '0.8125rem' }} className="mb-1">
            Versus peers
          </p>
          {verdict ? (
            <StatusBadge
              status={{ level: verdict.level, label: PERFORMANCE_LABEL[verdict.level], shortLabel: verdict.label, reason: verdict.why }}
              compact
            />
          ) : (
            <span
              className="text-xs"
              style={{ color: C.muted }}
              title={
                waiting24
                  ? `No reading has been taken between ${NEAR_24} hours after publishing yet.`
                  : !has24
                    ? `No reading was taken between ${NEAR_24} hours after this post was published.`
                    : `Only ${peers} comparable post${peers === 1 ? '' : 's'} exist so far.`
              }
            >
              {waiting24 ? 'Too new to judge' : !has24 ? 'No 24 hour reading' : 'Not enough comparable posts yet'}
            </span>
          )}
        </div>
      </div>
      </>
      )}
    </li>
  );
}

/**
 * A story's figures. Meta returns a story only while it is live, so the sync
 * reads it once, at whatever age it has then, and never again. Its figure is
 * labelled at first read with that age, and it is never judged against peers.
 */
function StoryFigures({ p }: { p: RecentPost }) {
  const age = p.read_age_hours === null ? null : ageLabel(p.read_age_hours);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2" style={{ flex: '1 1 520px' }}>
      <Small
        label={age ? `Views at first read, ${age}` : 'Views at first read'}
        value={compact(p.views)}
        title="Read once while the story was live. Not comparable with a post's views at 24 or 72 hours."
      />
      <Small label="Eng. rate" value={pct(p.engagement, p.views)} />
      <div style={{ textAlign: 'right' }}>
        <p style={{ ...EYEBROW, fontSize: '0.8125rem' }} className="mb-1">
          Versus peers
        </p>
        <span className="text-xs" style={{ color: C.muted }}>
          Stories are not judged
        </span>
      </div>
    </div>
  );
}

const rate = (n: number) => `${(n * 100).toFixed(1)}%`;
const one = (n: number) => n.toFixed(1);
const round = (n: number) => full(Math.round(n));

/** "35 of 39": posts with a usable reading, of posts published. */
function sample(posts: number, published: number): string {
  return `${full(posts)} of ${full(published)}`;
}

/**
 * One platform's posts, this period against the previous one, at the same
 * age. Platforms are never pooled into one median. Both sample sizes are on
 * the page, and the percentage appears only when both samples support it.
 */
function PlatformCohort({
  g,
  formats,
  ageShort,
  comparing,
}: {
  g: CohortGroup;
  formats: CohortGroup[];
  ageShort: string;
  comparing: boolean;
}) {
  const support = cohortSupport(g.current.posts, g.previous.posts);
  const formatColumns: Column<CohortGroup>[] = [
    { key: 'format', label: 'Format', width: 'minmax(6rem, 1.2fr)', render: (r) => formatLabel(r.format ?? 'other') },
    {
      key: 'current',
      label: `This period, median views at ${ageShort}`,
      align: 'right',
      width: 'minmax(7rem, 1fr)',
      bold: true,
      render: (r) => (
        <>
          {r.current.medianViews === null ? '--' : round(r.current.medianViews)}{' '}
          <Sub>{sample(r.current.posts, r.currentPublished)} posts</Sub>
        </>
      ),
    },
    {
      key: 'previous',
      label: 'Previous period',
      align: 'right',
      width: 'minmax(7rem, 1fr)',
      render: (r) => (
        <>
          {r.previous.medianViews === null ? '--' : round(r.previous.medianViews)}{' '}
          <Sub>{sample(r.previous.posts, r.previousPublished)} posts</Sub>
        </>
      ),
    },
    {
      key: 'change',
      label: 'Change',
      align: 'right',
      width: '7rem',
      render: (r) => {
        const s = cohortSupport(r.current.posts, r.previous.posts);
        if (s === 'none') return <Sub>Too few posts</Sub>;
        if (s === 'small') return <Sub>Small sample</Sub>;
        return changePct(r.current.medianViews, r.previous.medianViews) ?? <Sub>--</Sub>;
      },
    },
  ];

  return (
    <section className="space-y-3" aria-label={`${platformLabel(g.platform)} posts at ${ageShort}`}>
      <p className="flex flex-wrap items-center gap-2">
        <PlatformChip platform={g.platform} />
        <span className="text-xs" style={{ color: C.muted }}>
          {sample(g.current.posts, g.currentPublished)} posts published this period have a {ageShort} reading
          {comparing ? `, ${sample(g.previous.posts, g.previousPublished)} in the previous period` : ''}
        </span>
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <CohortTile
          label={`Posts with a ${ageShort} reading`}
          value={full(g.current.posts)}
          sub={`of ${full(g.currentPublished)} published`}
          current={g.current.posts}
          previous={g.previous.posts}
          format={full}
          comparing={comparing}
        />
        <CohortTile
          label={`Median views at ${ageShort}`}
          value={g.current.medianViews === null ? '--' : round(g.current.medianViews)}
          current={g.current.medianViews}
          previous={g.previous.medianViews}
          format={round}
          change={changePct(g.current.medianViews, g.previous.medianViews)}
          comparing={comparing}
          support={support}
        />
        <CohortTile
          label={`Median engagement rate at ${ageShort}`}
          value={g.current.medianEngagementRate === null ? '--' : rate(g.current.medianEngagementRate)}
          current={g.current.medianEngagementRate}
          previous={g.previous.medianEngagementRate}
          format={rate}
          comparing={comparing}
          support={support}
        />
        <CohortTile
          label="Saves per 1,000 views"
          value={g.current.savesPer1k === null ? '--' : one(g.current.savesPer1k)}
          current={g.current.savesPer1k}
          previous={g.previous.savesPer1k}
          format={one}
          comparing={comparing}
          support={support}
        />
      </div>
      {formats.length > 1 && (
        <div className="px-4 py-3" style={CARD}>
          <DataRows columns={formatColumns} rows={formats} keyOf={(r) => `${r.platform}-${r.format}`} />
        </div>
      )}
    </section>
  );
}

export default async function RecentPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; compare?: string; age?: string }>;
}) {
  const sp = await searchParams;
  const period = parsePeriod(sp);
  const age = parseAge(sp.age);

  const [cmp, posts, coverage] = await Promise.all([
    getCohortBreakdown({ ageHours: age.hours, period }),
    getRecentPosts(Math.max(period.days, 14)),
    getAgeCoverage(),
  ]);

  const platforms = cmp.groups.filter((g) => g.format === null);
  // The account with the most posts this period leads.
  const withReading = platforms.filter((g) => g.current.posts >= 1).sort((a, b) => b.currentPublished - a.currentPublished);
  const comparing = period.compare === 'previous';
  const tol = cmp.toleranceHours;
  const tolText = `${tol} hours either side`;
  const currentMissing = platforms.reduce((n, g) => n + Math.max(g.currentPublished - g.current.posts, 0), 0);
  const previousMissing = platforms.reduce((n, g) => n + Math.max(g.previousPublished - g.previous.posts, 0), 0);
  const anySmall = platforms.some((g) => cohortSupport(g.current.posts, g.previous.posts) !== 'full');
  const max24 = Math.max(1, ...posts.map((p) => p.views_24h ?? 0));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Recent Posts"
        meta={[
          { label: 'Comparable at 24h', value: `${coverage.postsWith24h} of ${coverage.totalPosts}` },
          { label: 'At 72h', value: `${coverage.postsWith72h} of ${coverage.totalPosts}` },
          {
            label: 'History from',
            value: coverage.firstSnapshot ? shortDate(coverage.firstSnapshot) : 'first sync',
          },
        ]}
      />

      <FilterBar>
        <PeriodPicker period={period} bare />
        {/* Age is its own control: it selects WHEN in a post's life to measure. */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span style={EYEBROW}>Measured at</span>
          <div className="flex gap-0.5 p-0.5" role="group" aria-label="Measured at" style={{ background: C.neutral, borderRadius: RADIUS.md }}>
            {AGE_CHOICES.map((a) => {
              const active = a.hours === age.hours;
              const q = new URLSearchParams({ age: String(a.hours) });
              applyPeriod(q, period);
              return (
                <Link
                  key={a.hours}
                  href={`/dashboard/recent?${q.toString()}`}
                  aria-current={active ? 'true' : undefined}
                  className="text-xs px-2.5 py-1.5"
                  style={{
                    borderRadius: RADIUS.sm,
                    textDecoration: 'none',
                    background: active ? C.ink : 'transparent',
                    color: active ? C.onInk : C.text,
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {a.label}
                </Link>
              );
            })}
          </div>
          <span className="text-xs" style={{ color: C.muted }}>
            Each post measured by the reading taken closest to {age.short}, within {tolText}
          </span>
        </div>
      </FilterBar>

      <Disclosure summary="Why this page exists, and why it is the one to trust for newer work">
        Posts are compared at the same age after publishing, never on lifetime totals. A post from
        this week has had days to accumulate views; one from June has had months, so comparing their
        running totals measures age rather than performance. Every other view that shows lifetime
        figures says so in its own label. This is the one that answers whether your newer work is
        performing better.
      </Disclosure>

      <SectionHeading
        note={
          comparing
            ? `Each account against its own posts published in ${period.compareLabel}, measured at the same ${age.short} point in their own lives. Accounts are never pooled.`
            : 'Comparison hidden. Turn it back on in the period control above.'
        }
      >
        {`Posts published ${periodPhrase(period)}, at ${age.short}`}
      </SectionHeading>

      {withReading.length === 0 ? (
        <Empty message={`No post published in this period has a reading near ${age.short} yet.`} />
      ) : (
        withReading.map((g) => (
          <PlatformCohort
            key={g.platform}
            g={g}
            formats={cmp.groups.filter((f) => f.platform === g.platform && f.format !== null)}
            ageShort={age.short}
            comparing={comparing}
          />
        ))
      )}

      {comparing && anySmall && withReading.length > 0 && (
        <Note>
          A percentage is given only when both periods have at least {THRESHOLDS.minSamplePostsUrgent} posts with a reading. With
          fewer, both medians and both counts are shown and the change is left for you to read, because
          one unusual post moves a median of five.
        </Note>
      )}

      {(cmp.stories.current > 0 || cmp.stories.previous > 0) && (
        <Note>
          Stories are left out of every figure above: {full(cmp.stories.current)} published this period
          {comparing ? ` and ${full(cmp.stories.previous)} in the previous one` : ''}. A Story is read once
          while it is live, at whatever age it has then, so it has no figure at a fixed age. They are
          listed below with their own label.
        </Note>
      )}

      {(currentMissing > 0 || previousMissing > 0) && (
        <Disclosure
          summary={`${currentMissing + previousMissing} ${
            currentMissing + previousMissing === 1 ? 'post is' : 'posts are'
          } excluded for having no reading near ${age.short}`}
        >
          {currentMissing} in this period and {previousMissing} in the previous one have no reading
          taken within {tolText} of {age.short}, so they are excluded. A reading from much earlier or
          later in a post{"'"}s life would understate or flatter it. Snapshots only began on{' '}
          {coverage.firstSnapshot ? shortDate(coverage.firstSnapshot) : 'the first sync'}, and Meta
          returns a post{"'"}s current totals rather than its history, so earlier posts can never
          gain one.
        </Disclosure>
      )}

      <SectionHeading
        note={`Published in the last ${Math.max(period.days, 14)} days. The 24 hour bars share one scale, so their lengths compare down the page.`}
      >
        Every recent post
      </SectionHeading>

      {posts.length === 0 ? (
        <Empty message="No posts published in this window." />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {posts.map((p) => (
            <RecentRow key={p.id} p={p} max24={max24} />
          ))}
        </ul>
      )}

      <div className="flex flex-col items-start gap-2">
        <Disclosure summary="How the Versus peers verdict is worked out">
          Each post is compared against the median of same platform, same format posts measured at{' '}
          {age.short}. The post itself sits inside that peer set, so more than {MIN_PEERS} comparable
          posts are needed before the comparison means anything, and below that the row says so rather
          than guessing. A post with no reading near the measurement age says that too.
        </Disclosure>
        <Disclosure summary="How to get more posts into this comparison">
          Older posts can never gain a snapshot, because Meta returns a post{"'"}s current totals
          rather than its history, so this view fills in only as you publish. Running a{' '}
          <Link href="/admin/sync" style={{ color: C.text, textDecoration: 'underline' }}>
            manual sync
          </Link>{' '}
          a few hours after posting tightens the 24 hour reading considerably, because the scheduled
          job runs only once a day.
        </Disclosure>
        <Disclosure summary="Two questions this page does not answer">
          <ul className="space-y-2">
            <li>
              <span style={{ color: C.text, fontWeight: 600 }}>Whether your audience is growing.</span>{' '}
              That is a question about clicks, sessions and followers over time, and it lives on{' '}
              <Link href={withPeriod('/dashboard', period)} style={{ color: C.text, textDecoration: 'underline' }}>
                Overview
              </Link>{' '}
              and{' '}
              <Link href={withPeriod('/dashboard/growth', period)} style={{ color: C.text, textDecoration: 'underline' }}>
                Growth
              </Link>
              . Keep the two apart: a week where you published nothing can still grow your audience.
            </li>
            <li>
              <span style={{ color: C.text, fontWeight: 600 }}>Lifetime winners.</span> The{' '}
              <Link href={withPeriod('/dashboard/leaderboard', period)} style={{ color: C.text, textDecoration: 'underline' }}>
                Leaderboard
              </Link>{' '}
              ranks on cumulative views, which is the right measure for {'"'}what has reached the most
              people ever{'"'} and the wrong one for {'"'}is my newer work better{'"'}.
            </li>
          </ul>
        </Disclosure>
      </div>
    </div>
  );
}
