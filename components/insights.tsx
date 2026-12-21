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
  METRIC,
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
 * Compact and quiet: a single band with the label beside the text, body size,
 * regular weight, an accent rule on the left. Every sentence is shown in full,
 * caveats included, because a caveat moved out of sight stops being read.
 */
export function Takeaway({ sentences, how }: { sentences: string[]; how: string }) {
  if (sentences.length === 0) return null;
  return (
    <section
      className="relative pl-3.5 pr-3 py-2.5 flex flex-col sm:flex-row sm:items-start gap-x-4 gap-y-1"
      style={{
        ...CARD,
        background: `linear-gradient(90deg, rgba(216, 190, 136, 0.08) 0%, rgba(216, 190, 136, 0) 40%), ${CARD.background}`,
        boxShadow: `inset 2px 0 0 ${C.insight}`,
      }}
    >
      <p className="flex-shrink-0 sm:pt-0.5 inline-flex items-center gap-1.5" style={{ ...EYEBROW, color: C.insight }}>
        <span aria-hidden>◆</span> In short
      </p>
      <p className="text-xs flex-1 min-w-0" style={{ color: C.text, lineHeight: 1.55, maxWidth: '96ch' }}>
        {sentences.join(' ')}
      </p>
      <span className="absolute top-2.5 right-3 sm:static">
        <InfoTip text={how} about="how this summary is chosen" />
      </span>
    </section>
  );
}

/**
 * A follower trend at word size. No axis, so the two ends are printed beside
 * it and the range is never left to the eye. Drawn only when two readings
 * exist inside the window.
 */
function Sparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  const W = 112;
  const H = 36;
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
      <line x1={0} y1={H - pad} x2={W} y2={H - pad} stroke={C.border} strokeWidth="1" strokeDasharray="2 3" />
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(values[last])} r="2.75" fill={markerFill(color)} stroke={color} strokeWidth="1.5" />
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
  const n = accounts.length;
  // Cells sit side by side from this breakpoint, divided by hairlines.
  const across = n === 4 ? 'lg' : n > 1 ? 'md' : null;
  const cols = n === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : n > 1 ? 'md:grid-cols-3' : '';
  return (
    <section style={CARD} className="overflow-hidden" aria-label="Followers by account">
      <div className={`grid grid-cols-1 ${cols}`}>
        {accounts.map((a, i) => {
          const color = platformColor(a.platform);
          const first = a.points[0];
          const last = a.points[a.points.length - 1];
          const trend = a.points.length >= 2;
          const divider =
            i === 0 ? '' : across === 'lg' ? 'border-t lg:border-t-0 lg:border-l' : across === 'md' ? 'border-t md:border-t-0 md:border-l' : 'border-t';
          return (
            <div key={a.platform} className={`relative px-4 pt-3 pb-2.5 lift flex flex-col ${divider}`} style={{ borderColor: C.border }}>
              <div className="flex items-center justify-between gap-2">
                <PlatformChip platform={a.platform}>
                  <span style={{ color: C.muted }}>{platformLabel(a.platform)} followers</span>
                </PlatformChip>
                <InfoTip
                  text={a.baseline ? a.baseline.explanation : followerTip(a)}
                  about={`${platformLabel(a.platform)} followers`}
                />
              </div>
              <div className="flex items-end justify-between gap-3 mt-1">
                <p className="tabular-nums" style={{ ...TITLE, fontWeight: 500, fontSize: '2rem', lineHeight: 1.05, letterSpacing: '-0.03em' }}>
                  <Link
                    href={hrefFor(a.platform)}
                    aria-label={`${platformLabel(a.platform)} followers: ${a.latest ? full(a.latest.followers) : 'not read'}. Open the details`}
                    className="after:absolute after:inset-0 after:content-['']"
                    style={{ color: 'inherit', textDecoration: 'none' }}
                  >
                    {a.latest ? full(a.latest.followers) : 'Not read'}
                  </Link>
                </p>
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
                  </div>
                ) : a.baseline ? (
                  <BaselineChip b={a.baseline.uncertain} />
                ) : (
                  <span
                    className="text-xs px-2 py-0.5"
                    style={{ border: `1px solid ${C.border}`, color: C.muted, borderRadius: RADIUS.sm, fontWeight: 500, flexShrink: 0 }}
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
              <div className="flex items-baseline justify-between gap-2 mt-1.5">
                <p className="text-xs" style={{ color: C.muted }}>
                  {a.baseline?.change ? (
                    <span style={{ color: C.text, fontWeight: 500 }}>{changeLabel(a.baseline.change)}</span>
                  ) : a.net === null ? (
                    'Net change in this window not known'
                  ) : (
                    <>
                      <span className="tabular-nums" style={{ color: C.text, fontWeight: 500 }}>
                        {signed(a.net.delta)}
                      </span>{' '}
                      net since {shortDate(a.net.from.recorded_on)}
                    </>
                  )}
                  {a.latest ? `. Read ${shortDate(a.latest.recorded_on)}` : ''}
                </p>
                {trend && (
                  <span className="text-xs tabular-nums" style={{ color: C.muted, flexShrink: 0 }}>
                    {full(first.followers)} to {full(last.followers)}
                  </span>
                )}
              </div>
              {a.reported && (
                // A second, differently defined figure: one step away, so the
                // net change above is the one read first.
                <details className="relative mt-1" style={{ zIndex: 2 }}>
                  <summary className="text-xs inline-flex items-center gap-1 cursor-pointer" style={{ color: C.muted }}>
                    <span aria-hidden style={{ fontSize: '0.55rem' }}>▶</span>{' '}
                    {a.platform === 'instagram' || a.platform === 'facebook' ? 'Meta-reported gains' : 'Platform-reported gains'}
                  </summary>
                  <p className="text-xs mt-1" style={{ color: C.muted }}>
                    <span className="tabular-nums" style={{ color: C.text }}>{full(a.reported.gained)}</span> new reported by{' '}
                    {a.platform === 'instagram' || a.platform === 'facebook' ? 'Meta' : 'the platform'}, before unfollows
                  </p>
                </details>
              )}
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
    ? ` Separately, ${a.platform === 'instagram' || a.platform === 'facebook' ? 'Meta' : 'the platform'} reported ${full(a.reported.gained)} new followers across ${a.reported.days} days, ${shortDate(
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
        <>
          {/* The leading post, featured: picture, full first line, figure. */}
          {(() => {
            const p = top[0];
            return (
              <Link
                href={hrefFor(p)}
                className="lift grid gap-3 p-2.5 -mx-1 mb-2"
                style={{
                  textDecoration: 'none',
                  borderRadius: RADIUS.md,
                  gridTemplateColumns: 'auto minmax(0, 1fr)',
                  background: 'rgba(7, 11, 20, 0.35)',
                  border: `1px solid ${C.border}`,
                }}
                aria-label={`${oneLine(p.caption, 60)}: ${full(p.views)} views to date. Open in the post list`}
              >
                <PostPicture id={p.id} platform={p.platform} src={p.thumbnail_url} publishedAt={p.published_at} label={platformLabel(p.platform)} size={60} />
                <span className="min-w-0 flex flex-col">
                  <span className="text-xs" style={{ color: C.insight, fontWeight: 500, letterSpacing: '0.06em' }}>
                    <span className="num">1</span> · TOP POST
                  </span>
                  <span className="text-xs mt-0.5" style={{ color: C.text, fontWeight: 500, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {oneLine(p.caption)}
                  </span>
                  <span className="flex items-baseline gap-1.5 mt-1">
                    <span style={{ ...METRIC, fontSize: '1.5rem', lineHeight: 1.1 }}>{full(p.views)}</span>
                    <span className="text-xs" style={{ color: C.muted }}>
                      views to date
                    </span>
                  </span>
                  <span style={{ display: 'block', height: 3, marginTop: 6 }}>
                    <span style={{ display: 'block', height: '100%', width: '100%', background: color, borderRadius: RADIUS.pill, boxShadow: `0 0 12px ${color}55` }} />
                  </span>
                  <span className="block mt-1" style={{ color: C.muted, fontSize: '0.75rem' }}>
                    <ReadAge readAt={p.read_at} publishedAt={p.published_at} />
                  </span>
                </span>
              </Link>
            );
          })()}
          {top.length > 1 && (
            <ol className="flex flex-col" start={2}>
              {top.slice(1).map((p, i) => (
                <li key={p.id}>
                  <Link
                    href={hrefFor(p)}
                    className="grid items-center gap-x-2.5 row-link px-2 py-1.5 -mx-2"
                    style={{ textDecoration: 'none', borderRadius: RADIUS.md, gridTemplateColumns: '1.1rem auto minmax(0, 1fr) auto' }}
                    aria-label={`${oneLine(p.caption, 60)}: ${full(p.views)} views to date. Open in the post list`}
                  >
                    <span aria-hidden className="text-xs num" style={{ color: C.muted, textAlign: 'right' }}>
                      {i + 2}
                    </span>
                    <PostPicture id={p.id} platform={p.platform} src={p.thumbnail_url} publishedAt={p.published_at} label={platformLabel(p.platform)} size={30} />
                    <span className="min-w-0">
                      <span className="block text-xs truncate" style={{ color: C.text }}>
                        {oneLine(p.caption)}
                      </span>
                      <span style={{ display: 'block', height: 2, marginTop: 5 }}>
                        <span
                          style={{
                            display: 'block',
                            height: '100%',
                            width: `${Math.max(((p.views ?? 0) / max) * 100, (p.views ?? 0) > 0 ? 2 : 0)}%`,
                            background: color,
                            opacity: 0.85,
                            borderRadius: RADIUS.pill,
                          }}
                        />
                      </span>
                      <span className="block mt-1" style={{ color: C.muted, fontSize: '0.75rem' }}>
                        <ReadAge readAt={p.read_at} publishedAt={p.published_at} />
                      </span>
                    </span>
                    <span className="tabular-nums self-start" style={{ color: C.text, fontSize: '0.875rem', textAlign: 'right', minWidth: '3.25rem' }}>
                      {full(p.views)}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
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
                    <span className="flex flex-wrap items-center gap-1.5 text-xs" style={{ color: C.text, fontWeight: 500 }}>
                      {formatLabel(r.format)}
                      <span className="text-xs" style={{ color: C.muted, fontWeight: 400 }}>
                        {r.posts} post{r.posts === 1 ? '' : 's'}
                      </span>
                      {small && <SampleChip>small sample</SampleChip>}
                    </span>
                    <span className="tabular-nums" style={{ color: C.text, fontWeight: 500, fontSize: '0.9375rem', flexShrink: 0 }}>
                      {full(Math.round(r.medianViews))}
                    </span>
                  </span>
                  <span style={{ display: 'block', height: 3, marginTop: 5 }}>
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
