import Link from 'next/link';
import { InfoTip } from '@/components/InfoTip';
import { BaselineChip } from '@/components/baseline';
import { changeLabel } from '@/lib/baseline';
import { signed } from '@/lib/followers';
import type { FollowerSeries } from '@/lib/overview';
import type { TimeWindow } from '@/lib/period';
import { C, CARD, METRIC, RADIUS, TITLE, full, markerFill, platformColor, platformLabel, shortDate } from '@/lib/theme';

/**
 * Who reported the daily gains. Only the Meta sync writes them today; the
 * label follows the account, so a gain from any other source is never called
 * Meta's.
 */
function reporter(platform: string): string {
  return platform === 'instagram' || platform === 'facebook' ? 'Meta' : 'the platform';
}

/** A calendar date as a UTC instant, for placing it on a time axis. */
const day = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** A round step for the scale, so gridlines fall on readable values. */
function niceCeil(v: number): number {
  const steps = [0.5, 1, 2, 2.5, 5, 10, 15, 20, 25, 50, 100];
  return steps.find((s) => s >= v) ?? Math.ceil(v / 50) * 50;
}

type Plotted = {
  platform: string;
  color: string;
  /** Every stored total inside the window, as change from the first, oldest first. */
  points: { t: number; date: string; followers: number; pct: number }[];
};

/**
 * Every account's follower history in the window on one chart and one scale.
 *
 * Each line is the stored daily totals, placed by date, as the change from
 * that account's own first reading in the window. A shared scale is what makes
 * the lines comparable: drawn on its own range, a 1% rise and an 11% rise fill
 * the same height and look the same. Nothing between two readings is drawn
 * that was not read: an account with only two readings is two marked points
 * joined by a dashed line and labelled as a two-point comparison, and an
 * account with one reading is not drawn.
 */
function AudienceChart({ series, window }: { series: Plotted[]; window: TimeWindow }) {
  const W = 760;
  const H = 230;
  const padL = 44;
  const padR = 150;
  const padT = 14;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const t0 = day(window.startDate);
  const t1 = Math.max(day(window.endDate), t0 + 86_400_000);
  const x = (t: number) => padL + ((t - t0) / (t1 - t0)) * innerW;

  const drawn = series.filter((s) => s.points.length >= 2);
  const reach = Math.max(0, ...drawn.flatMap((s) => s.points.map((p) => Math.abs(p.pct))));
  const top = niceCeil(Math.max(reach * 1.1, 1));
  const y = (pct: number) => padT + innerH / 2 - (pct / top) * (innerH / 2);
  const ticks = [top, top / 2, 0, -top / 2, -top];
  const fmt = (v: number) => `${v > 0 ? '+' : ''}${Number.isInteger(v) ? v : v.toFixed(1)}%`;

  // End labels, nudged apart so two lines ending close together stay legible.
  const ends = drawn
    .map((s) => ({ s, y: y(s.points[s.points.length - 1].pct) }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) {
    if (ends[i].y - ends[i - 1].y < 12) ends[i].y = ends[i - 1].y + 12;
  }

  const summary = drawn
    .map((s) => {
      const a = s.points[0];
      const b = s.points[s.points.length - 1];
      return `${platformLabel(s.platform)} ${full(a.followers)} on ${shortDate(a.date)} to ${full(b.followers)} on ${shortDate(b.date)}`;
    })
    .join('; ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Follower change since each account's first reading in the window, on one shared scale. ${summary}.`} style={{ display: 'block' }}>
      {ticks.map((v) => (
        <g key={v}>
          <line
            x1={padL}
            x2={W - padR}
            y1={y(v)}
            y2={y(v)}
            stroke={v === 0 ? '#3A4A66' : C.border}
            strokeWidth={v === 0 ? 1 : 0.75}
            strokeDasharray={v === 0 ? undefined : '2 5'}
          />
          <text x={padL - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill={C.muted}>
            {v === 0 ? '0%' : fmt(v)}
          </text>
        </g>
      ))}
      <text x={padL} y={H - 6} fontSize="10" fill={C.muted}>
        {shortDate(window.startDate)}
      </text>
      <text x={W - padR} y={H - 6} fontSize="10" fill={C.muted} textAnchor="end">
        {shortDate(window.endDate)}
      </text>

      {drawn.map((s) => {
        const two = s.points.length === 2;
        const d = s.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(p.t).toFixed(1)} ${y(p.pct).toFixed(1)}`).join(' ');
        const last = s.points[s.points.length - 1];
        return (
          <g key={s.platform}>
            {!two && <path d={`${d} L ${x(last.t).toFixed(1)} ${y(0)} L ${x(s.points[0].t).toFixed(1)} ${y(0)} Z`} fill={s.color} opacity={0.06} />}
            <path
              d={d}
              fill="none"
              stroke={s.color}
              strokeWidth={two ? 1.25 : 1.6}
              strokeDasharray={two ? '4 4' : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {s.points.map((p, i) => {
              const marked = two || i === s.points.length - 1;
              return (
                <circle
                  key={p.date}
                  cx={x(p.t)}
                  cy={y(p.pct)}
                  r={marked ? 3.25 : 6}
                  fill={marked ? markerFill(s.color) : 'transparent'}
                  stroke={marked ? s.color : 'none'}
                  strokeWidth={1.5}
                >
                  <title>{`${platformLabel(s.platform)}: ${full(p.followers)} followers on ${shortDate(p.date)}`}</title>
                </circle>
              );
            })}
          </g>
        );
      })}

      {ends.map(({ s, y: ly }) => (
        <text key={s.platform} x={W - padR + 10} y={ly + 3.5} fontSize="9.5" fill={C.text}>
          <tspan fill={s.color}>● </tspan>
          {platformLabel(s.platform).replace('Facebook ', 'FB ')}
          {s.points.length === 2 && <tspan fill={C.muted}> · 2 readings</tspan>}
        </text>
      ))}
    </svg>
  );
}

/**
 * The audience at a glance: one chart of every account on a shared scale, and
 * under it each account's figures in aligned columns. The figures are the
 * same ones the Audience and Growth pages state, read through lib/overview.ts.
 */
export function AudiencePanel({
  accounts,
  window,
  hrefFor,
}: {
  accounts: FollowerSeries[];
  window: TimeWindow;
  hrefFor: (platform: string) => string;
}) {
  const plotted: Plotted[] = accounts.map((a) => {
    const base = a.points[0]?.followers ?? 0;
    return {
      platform: a.platform,
      color: platformColor(a.platform),
      points: a.points.map((p) => ({
        t: day(p.recorded_on),
        date: p.recorded_on,
        followers: p.followers,
        pct: base > 0 ? ((p.followers - base) / base) * 100 : 0,
      })),
    };
  });
  const anyLine = plotted.some((p) => p.points.length >= 2);
  const n = accounts.length;

  return (
    <section style={CARD} className="overflow-hidden" aria-label="Followers by account">
      <div className="px-5 pt-4 pb-1 flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
        <div>
          <h2 style={{ ...TITLE, fontWeight: 500, fontSize: '1.0625rem' }}>Audience</h2>
          <p className="text-xs mt-0.5" style={{ color: C.muted }}>
            Followers · change since each account&apos;s first reading in the window · one shared scale · every stored reading, placed by date
          </p>
        </div>
        <InfoTip
          about="how this chart is drawn"
          text="Each line is the stored follower totals inside the window, placed on the date they were read, as the change from that account's first reading. All accounts share one scale, so a larger rise is a steeper line. Nothing is drawn between readings that was not read: an account with two readings is a dashed two-point comparison, and an account with one reading has no line. Hover a point for its total."
        />
      </div>

      <div className="px-3 sm:px-4">
        {anyLine ? (
          <AudienceChart series={plotted} window={window} />
        ) : (
          <p className="text-xs px-2 py-8 text-center" style={{ color: C.muted }}>
            No account has two follower readings in this window, so there is no change to draw.
          </p>
        )}
      </div>

      <div
        className={`grid grid-cols-1 ${n === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : n > 1 ? 'md:grid-cols-3' : ''}`}
        style={{ borderTop: `1px solid ${C.border}`, background: 'rgba(7, 11, 20, 0.28)' }}
      >
        {accounts.map((a, i) => {
          const color = platformColor(a.platform);
          const first = a.points[0];
          const last = a.points[a.points.length - 1];
          const readings = a.points.length;
          const up = a.net ? a.net.delta > 0 : false;
          const down = a.net ? a.net.delta < 0 : false;
          const divider =
            i === 0 ? '' : n === 4 ? 'border-t sm:border-t-0 sm:border-l' : n > 1 ? 'border-t md:border-t-0 md:border-l' : 'border-t';
          return (
            <div key={a.platform} className={`relative px-5 py-3.5 lift flex flex-col gap-1 ${divider}`} style={{ borderColor: C.border }}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: C.muted }}>
                  <span aria-hidden style={{ width: 6, height: 6, borderRadius: RADIUS.pill, background: color }} />
                  {platformLabel(a.platform)} followers
                </span>
                <InfoTip text={a.baseline ? a.baseline.explanation : followerTip(a)} about={`${platformLabel(a.platform)} followers`} />
              </div>
              <div className="flex items-baseline gap-3 flex-wrap">
                <p style={{ ...METRIC, fontSize: '2.125rem', lineHeight: 1.05 }}>
                  <Link
                    href={hrefFor(a.platform)}
                    aria-label={`${platformLabel(a.platform)} followers: ${a.latest ? full(a.latest.followers) : 'not read'}. Open the details`}
                    className="after:absolute after:inset-0 after:content-['']"
                    style={{ color: 'inherit', textDecoration: 'none' }}
                  >
                    {a.latest ? full(a.latest.followers) : 'Not read'}
                  </Link>
                </p>
                {a.net && !a.baseline?.change && (
                  <span className="text-sm tabular-nums" style={{ color: up ? C.up : down ? C.down : C.muted, fontWeight: 500 }}>
                    <span aria-hidden>{up ? '▲ ' : down ? '▼ ' : '■ '}</span>
                    {signed(a.net.delta)}
                  </span>
                )}
              </div>
              <p className="text-xs" style={{ color: C.muted }}>
                {a.baseline?.change ? (
                  <span style={{ color: C.text, fontWeight: 500 }}>{changeLabel(a.baseline.change)}</span>
                ) : a.net === null ? (
                  'Net change in this window not known'
                ) : (
                  <>net since {shortDate(a.net.from.recorded_on)}</>
                )}
                {a.latest ? `. Read ${shortDate(a.latest.recorded_on)}` : ''}
              </p>
              <p className="text-xs flex flex-wrap items-center gap-x-2 gap-y-1" style={{ color: C.muted }}>
                {readings >= 2 ? (
                  <>
                    <span className="tabular-nums" style={{ color: C.text }}>
                      {full(first.followers)} to {full(last.followers)}
                    </span>
                    <span>
                      {readings === 2 ? 'two-point comparison' : `${readings} readings`}
                    </span>
                  </>
                ) : (
                  <span
                    className="px-1.5 py-0.5"
                    style={{ border: `1px solid ${C.border}`, borderRadius: RADIUS.sm, color: C.muted }}
                    title={
                      a.latest
                        ? `One reading inside this window, on ${shortDate(a.latest.recorded_on)}. A trend needs two.`
                        : 'No follower total has been stored for this account.'
                    }
                  >
                    Baseline needed
                  </span>
                )}
                {a.baseline && <BaselineChip b={a.baseline.uncertain} />}
              </p>
              {a.reported && (
                <details className="relative" style={{ zIndex: 2 }}>
                  <summary className="text-xs inline-flex items-center gap-1 cursor-pointer" style={{ color: C.muted }}>
                    <span aria-hidden style={{ fontSize: '0.55rem' }}>▶</span>{' '}
                    {reporter(a.platform) === 'Meta' ? 'Meta-reported gains' : 'Platform-reported gains'}
                  </summary>
                  <p className="text-xs mt-1" style={{ color: C.muted }}>
                    <span className="tabular-nums" style={{ color: C.text }}>{full(a.reported.gained)}</span> new reported by{' '}
                    {reporter(a.platform)}, before unfollows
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
    ? ` Separately, ${reporter(a.platform)} reported ${full(a.reported.gained)} new followers across ${a.reported.days} days, ${shortDate(
        a.reported.from
      )} to ${shortDate(a.reported.to)}. That counts people who followed and takes nothing off for people who left.`
    : ' This account reports no daily gains, so the net change is the only figure.';
  return `${net}${reported}${a.gapNote ? ` ${a.gapNote}` : ''}`;
}

