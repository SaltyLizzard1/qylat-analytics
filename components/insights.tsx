import Link from 'next/link';
import { InfoTip } from '@/components/InfoTip';
import { ReadAge } from '@/components/freshness';
import { BaselineChip } from '@/components/baseline';
import { changeLabel } from '@/lib/baseline';
import { signed } from '@/lib/followers';
import { ChartEmpty, PlatformChip, PostPicture, SampleChip } from '@/components/overview';
import { THRESHOLDS } from '@/lib/status';
import type { FormatAtAge } from '@/lib/cohort';
import type { DetailPost, FollowerSeries } from '@/lib/overview';
import {
  C,
  CARD,
  EYEBROW,
  RADIUS,
  TITLE,
  formatColor,
  formatLabel,
  full,
  markerFill,
  platformColor,
  platformLabel,
  shortDate,
  shortDateTime,
} from '@/lib/theme';

/**
 * The parts of the Overview that answer three questions quickly: what worked,
 * what changed, and which posts to look at. Each chart row is a real link to
 * the posts behind it.
 */

/**
 * One or two plain sentences of fact about the window, with how they were
 * chosen behind the "i".
 *
 * Deliberately quiet: a panel-coloured row with an accent rule, regular
 * weight, the same size as body text. It used to be a filled ink banner in
 * semibold, which made a summary of the figures louder than the figures. The
 * sentences are unchanged.
 */
export function Takeaway({ sentences, how }: { sentences: string[]; how: string }) {
  if (sentences.length === 0) return null;
  return (
    <section
      className="relative pl-4 pr-3 py-3 flex items-start gap-3"
      style={{ ...CARD, boxShadow: `inset 2px 0 0 ${C.accent}` }}
    >
      <div className="flex-1 min-w-0">
        <p style={EYEBROW}>In short</p>
        <p className="mt-1 text-sm" style={{ color: C.text, lineHeight: 1.55, fontWeight: 400, maxWidth: '78ch' }}>
          {sentences.join(' ')}
        </p>
      </div>
      <InfoTip text={how} about="how this summary is chosen" />
    </section>
  );
}


/**
 * A follower trend at word size. No axis, so the two ends are printed beside
 * it and the range is never left to the eye. Drawn only when two readings
 * exist inside the window.
 */
function Sparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  const W = 96;
  const H = 30;
  const pad = 4;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = Math.max(hi - lo, 1);
  const x = (i: number) => pad + (i / (values.length - 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - lo) / span) * (H - pad * 2);
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const last = values.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label} style={{ flexShrink: 0 }}>
      <path d={d} fill="none" stroke={color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(values[last])} r="3.5" fill={markerFill(color)} stroke={color} strokeWidth="2" />
    </svg>
  );
}

/**
 * The three accounts' follower totals in one compact strip. An account with a
 * history shows its trend and the two ends of it. An account with one reading
 * says "Baseline needed", which is a fact about the record, not a judgement
 * of the account. An account whose first stored total cannot be confirmed
 * says "Baseline uncertain" and counts its change from the first total that
 * can, by the rule in lib/baseline.ts. Each cell opens that account's detail.
 */
export function AudienceStrip({
  accounts,
  hrefFor,
}: {
  accounts: FollowerSeries[];
  hrefFor: (platform: string) => string;
}) {
  return (
    <section style={CARD} className="overflow-hidden" aria-label="Followers by account">
      <div className={`grid grid-cols-1 ${accounts.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : accounts.length > 1 ? 'md:grid-cols-3' : ''}`}>
        {accounts.map((a, i) => {
          const color = platformColor(a.platform);
          const first = a.points[0];
          const last = a.points[a.points.length - 1];
          const trend = a.points.length >= 2;
          return (
            <div
              key={a.platform}
              className="relative px-4 py-3 lift"
              style={{ borderTop: i > 0 ? `1px solid ${C.neutral}` : undefined, borderLeft: `5px solid ${color}` }}
            >
              <div className="flex items-center justify-between gap-2">
                <PlatformChip platform={a.platform}>{platformLabel(a.platform)} followers</PlatformChip>
                <InfoTip
                  text={a.baseline ? a.baseline.explanation : followerTip(a)}
                  about={`${platformLabel(a.platform)} followers`}
                />
              </div>
              <div className="flex items-end justify-between gap-3 mt-1.5">
                <div className="min-w-0">
                  <p className="tabular-nums" style={{ ...TITLE, fontSize: '1.75rem', lineHeight: 1.05 }}>
                    <Link
                      href={hrefFor(a.platform)}
                      aria-label={`${platformLabel(a.platform)} followers: ${a.latest ? full(a.latest.followers) : 'not read'}. Open the details`}
                      className="after:absolute after:inset-0 after:content-['']"
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      {a.latest ? full(a.latest.followers) : 'Not read'}
                    </Link>
                  </p>
                  <p className="text-xs mt-1" style={{ color: C.muted }}>
                    {a.baseline?.change ? (
                      <span style={{ color: C.text, fontWeight: 600 }}>{changeLabel(a.baseline.change)}</span>
                    ) : a.net === null ? (
                      'Net change in this window not known'
                    ) : (
                      <>
                        <span className="tabular-nums" style={{ color: C.text, fontWeight: 600 }}>
                          {signed(a.net.delta)}
                        </span>{' '}
                        net since {shortDate(a.net.from.recorded_on)}
                      </>
                    )}
                    {a.latest ? `. Read ${shortDate(a.latest.recorded_on)}` : ''}
                  </p>
                  {a.reported && (
                    <p className="text-xs" style={{ color: C.muted }}>
                      <span className="tabular-nums">{full(a.reported.gained)}</span> new reported by Meta, before unfollows
                    </p>
                  )}
                </div>
                {trend ? (
                  <div className="flex flex-col items-end gap-0.5" style={{ flexShrink: 0 }}>
                    {a.baseline && <BaselineChip b={a.baseline.uncertain} />}
                    <Sparkline
                      values={a.points.map((p) => p.followers)}
                      color={color}
                      label={`${platformLabel(a.platform)} followers from ${full(first.followers)} on ${shortDate(first.recorded_on)} to ${full(
                        last.followers
                      )} on ${shortDate(last.recorded_on)}`}
                    />
                    <span className="text-xs tabular-nums" style={{ color: C.muted }}>
                      {full(first.followers)} to {full(last.followers)}
                    </span>
                  </div>
                ) : a.baseline ? (
                  <BaselineChip b={a.baseline.uncertain} />
                ) : (
                  <span
                    className="text-xs px-2 py-1"
                    style={{ background: C.neutral, color: C.text, borderRadius: RADIUS.pill, fontWeight: 600, flexShrink: 0 }}
                    title={
                      a.latest
                        ? `One reading inside this window, on ${shortDate(a.latest.recorded_on)}. A trend needs two.`
                        : 'No follower total has been stored for this account.'
                    }
                  >
                    Baseline needed
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/**
 * What the two follower figures in a cell are, in words. The definitions are
 * in lib/followers.ts and are the same on Audience and Growth.
 */
function followerTip(a: FollowerSeries): string {
  const net = a.net
    ? `Net change is the last total in this window minus the first: ${full(a.net.from.followers)} on ${shortDate(
        a.net.from.recorded_on
      )} to ${full(a.net.to.followers)} on ${shortDate(a.net.to.recorded_on)}. Unfollows are already taken off.`
    : 'Net change needs two totals inside the window, and this window holds fewer.';
  const reported = a.reported
    ? ` Separately, Meta reported ${full(a.reported.gained)} new followers across ${a.reported.days} days, ${shortDate(
        a.reported.from
      )} to ${shortDate(a.reported.to)}. That counts people who followed and takes nothing off for people who left.`
    : ' This account reports no daily gains, so the net change is the only figure.';
  return `${net}${reported}${a.gapNote ? ` ${a.gapNote}` : ''}`;
}

/** The first line of a caption, cut by code point so an emoji is never split. */
function oneLine(caption: string | null, max = 70): string {
  const first = (caption ?? '').split('\n').find((l) => l.trim()) ?? '';
  const chars = Array.from(first.trim());
  if (chars.length === 0) return 'No caption';
  return chars.length > max ? `${chars.slice(0, max).join('')}...` : chars.join('');
}

/**
 * One account's most viewed posts in the window, as horizontal bars with the
 * post's picture. Bars share a scale inside the account only: accounts read
 * views differently, so a bar is never compared across cards. A post with no
 * views figure is not ranked and is counted in the note, never drawn as zero.
 */
export function TopPosts({
  platform,
  posts,
  hrefFor,
  allHref,
  info,
}: {
  platform: string;
  /** Every post the account published in the window, most viewed first. */
  posts: DetailPost[];
  hrefFor: (post: DetailPost) => string;
  /** The account's full post list for the window. */
  allHref: string;
  info: string;
}) {
  const color = platformColor(platform);
  const known = posts.filter((p) => p.views !== null);
  const top = known.slice(0, 5);
  const max = Math.max(1, ...top.map((p) => p.views ?? 0));
  return (
    <section className="p-4 pb-3" style={CARD}>
      <div className="flex items-center justify-between gap-2">
        <Link href={allHref} title="Open every post" style={{ textDecoration: 'none' }}>
          <PlatformChip platform={platform} />
        </Link>
        <InfoTip text={info} about={`${platformLabel(platform)} top posts`} />
      </div>
      <p className="flex flex-wrap items-center gap-1.5 text-xs mt-1.5 mb-2" style={{ color: C.muted }}>
        {posts.length === 0
          ? 'No posts in this window'
          : `Top ${top.length} of ${posts.length} post${posts.length === 1 ? '' : 's'}${
              known.length < posts.length ? `, ${known.length} with a views figure` : ''
            }`}
        {posts.length > 0 && posts.length < THRESHOLDS.minSamplePosts && <SampleChip>small sample</SampleChip>}
      </p>
      {posts.length === 0 ? (
        <ChartEmpty>No {platformLabel(platform)} posts published in this window.</ChartEmpty>
      ) : top.length === 0 ? (
        <ChartEmpty>No {platformLabel(platform)} post in this window has a views figure yet.</ChartEmpty>
      ) : (
        <ol className="flex flex-col">
          {top.map((p) => (
            <li key={p.id}>
              <Link
                href={hrefFor(p)}
                className="flex items-center gap-2.5 row-link px-2 py-1.5 -mx-2"
                style={{ textDecoration: 'none', borderRadius: RADIUS.md }}
                aria-label={`${oneLine(p.caption, 60)}: ${full(p.views)} views to date. Open in the post list`}
              >
                <PostPicture id={p.id} platform={p.platform} src={p.thumbnail_url} publishedAt={p.published_at} label={platformLabel(p.platform)} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-xs truncate" style={{ color: C.text, fontWeight: 600 }}>
                      {oneLine(p.caption)}
                    </span>
                    <span className="tabular-nums" style={{ color: C.text, fontWeight: 600, fontSize: '1rem', letterSpacing: '-0.02em', flexShrink: 0 }}>
                      {full(p.views)}
                    </span>
                  </span>
                  <span style={{ display: 'block', height: 8, marginTop: 4 }}>
                    <span
                      style={{
                        display: 'block',
                        height: '100%',
                        width: `${Math.max(((p.views ?? 0) / max) * 100, (p.views ?? 0) > 0 ? 2 : 0)}%`,
                        background: color,
                        borderRadius: RADIUS.pill,
                      }}
                    />
                  </span>
                  <span className="block text-xs mt-1" style={{ color: C.muted }}>
                    <ReadAge readAt={p.read_at} publishedAt={p.published_at} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/**
 * One account's formats compared at the same age: the median views each
 * format had `age` hours after publishing. Every bar says how many posts it
 * rests on, and a format with too few says "small sample" in place of a
 * verdict. The card opens the Formats page, which lists every post behind it.
 */
export function FormatBars({
  platform,
  age,
  rows,
  hrefFor,
  info,
  caveat,
  empty,
}: {
  platform: string;
  age: number;
  rows: FormatAtAge[];
  /** Where a format's posts are listed. */
  hrefFor: (format: string) => string;
  info: string;
  /** A limit of this account's figures that must be read with the bars, not behind a button. */
  caveat?: string;
  /** Why there is nothing to compare and when there could be, from sameAgeEmpty in lib/freshness.ts. */
  empty?: { why: string; when: Date | null; never: boolean };
}) {
  const sorted = [...rows].sort((a, b) => b.medianViews - a.medianViews);
  const max = Math.max(1, ...sorted.map((r) => r.medianViews));
  const measurable = rows[0]?.platformPosts ?? 0;
  return (
    <section className="p-4 pb-3" style={CARD}>
      <div className="flex items-center justify-between gap-2">
        <PlatformChip platform={platform} />
        <InfoTip text={info} about={`${platformLabel(platform)} formats`} />
      </div>
      <p className="text-xs mt-1.5 mb-2" style={{ color: C.muted }}>
        {sorted.length === 0
          ? `No post measured at ${age} hours yet`
          : `Measured at ${age} hours old. ${measurable} measurable post${measurable === 1 ? '' : 's'}, account median ${full(
              Math.round(rows[0].platformMedian)
            )}`}
      </p>
      {sorted.length === 0 ? (
        <ChartEmpty>
          {empty ? (
            <>
              {empty.why}
              {empty.when && (
                <>
                  {' '}
                  The first comparison is possible from{' '}
                  <span style={{ color: C.text, fontWeight: 600 }}>{shortDateTime(empty.when)}</span>.
                </>
              )}
              {empty.never && (
                <>
                  {' '}
                  <span style={{ color: C.text, fontWeight: 600 }}>Choose 7d or longer.</span>
                </>
              )}
            </>
          ) : (
            `No ${platformLabel(platform)} post published in this window is ${age} hours old with a reading that young.`
          )}
        </ChartEmpty>
      ) : (
        <ul className="flex flex-col">
          {sorted.map((r) => {
            const small = r.posts < THRESHOLDS.minSamplePosts;
            return (
              <li key={r.format}>
                <Link
                  href={hrefFor(r.format)}
                  className="block row-link px-2 py-1.5 -mx-2"
                  style={{ textDecoration: 'none', borderRadius: RADIUS.md }}
                  aria-label={`${formatLabel(r.format)}: median ${full(Math.round(r.medianViews))} views at ${age} hours across ${r.posts} post${
                    r.posts === 1 ? '' : 's'
                  }${small ? ', a small sample' : ''}. Open the posts by format`}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="flex flex-wrap items-center gap-1.5 text-sm" style={{ color: C.text, fontWeight: 600 }}>
                      {formatLabel(r.format)}
                      <span className="text-xs" style={{ color: C.muted, fontWeight: 400 }}>
                        {r.posts} post{r.posts === 1 ? '' : 's'}
                      </span>
                      {small && <SampleChip>small sample</SampleChip>}
                    </span>
                    <span className="tabular-nums" style={{ color: C.text, fontWeight: 600, fontSize: '1rem', letterSpacing: '-0.02em', flexShrink: 0 }}>
                      {full(Math.round(r.medianViews))}
                    </span>
                  </span>
                  <span style={{ display: 'block', height: 8, marginTop: 4 }}>
                    <span
                      style={{
                        display: 'block',
                        height: '100%',
                        width: `${Math.max((r.medianViews / max) * 100, r.medianViews > 0 ? 2 : 0)}%`,
                        background: formatColor(r.format),
                        borderRadius: RADIUS.pill,
                      }}
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {caveat && sorted.length > 0 && (
        <p className="text-xs mt-2" style={{ color: C.muted }}>
          {caveat}
        </p>
      )}
    </section>
  );
}
