import Link from 'next/link';
import { InfoTip } from '@/components/InfoTip';
import { C, CARD, EYEBROW, METRIC, TITLE, full } from '@/lib/theme';

/*
 * The analytics design system: the pieces every reporting page is built from.
 *
 * A page reads in four bands, in this order:
 *   1. Summary      KpiGrid of KpiCard: the figures that answer the page
 *   2. Visuals      AnalyticsGrid of ChartPanel: complementary charts side by
 *                   side on a wide screen, stacked on a narrow one
 *   3. Detail       CompactTable: every record, one row each
 *   4. Controls     administrative actions, inside the table or below it
 *
 * Standards:
 *   - Figures are METRIC (display face, ice blue) at summary level and mono
 *     tabular figures in tables. Labels and prose are never mono.
 *   - Every chart names its series in a Legend, keeps zero values in it, and
 *     gives each mark a native tooltip (<title>) with its exact figure.
 *   - Charts that compare records share one scale, stated in the panel.
 *   - Qualifications go in the panel's `note` (always visible) or its `info`
 *     (one tap away), never nowhere.
 */

/** A 12 column grid that stacks below the large breakpoint. */
export function AnalyticsGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">{children}</div>;
}

/** Column spans for AnalyticsGrid, written out so Tailwind can see them. */
const SPAN: Record<number, string> = {
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  12: 'lg:col-span-12',
};

/** A row of KPI cards: five across on a wide screen, two on a phone. */
export function KpiGrid({ children, columns = 5 }: { children: React.ReactNode; columns?: 3 | 4 | 5 }) {
  const cols = { 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5' }[columns];
  return <div className={`grid grid-cols-2 md:grid-cols-3 ${cols} gap-3`}>{children}</div>;
}

/**
 * One headline figure. `primary` marks the figure the page counts by: it is
 * larger and carries an accent rule. `swatch` ties the card to a chart series
 * with the same colour, and the label always names it too.
 */
export function KpiCard({
  label,
  value,
  sub,
  swatch,
  info,
  primary = false,
}: {
  label: string;
  value: number | string;
  /** Under the figure: its share, its definition, its sample. */
  sub?: React.ReactNode;
  swatch?: string;
  info?: string;
  primary?: boolean;
}) {
  return (
    <div
      className={`relative px-4 pt-3 pb-3.5 flex flex-col gap-1 ${primary ? 'col-span-2 md:col-span-1' : ''}`}
      style={{ ...CARD, boxShadow: primary ? `inset 0 2px 0 ${C.metric}, ${CARD.boxShadow}` : CARD.boxShadow }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5" style={EYEBROW}>
          {swatch && <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: swatch, flexShrink: 0 }} />}
          {label}
        </p>
        {info && <InfoTip text={info} about={label.toLowerCase()} />}
      </div>
      <p style={{ ...METRIC, fontSize: primary ? '2.25rem' : '1.75rem', lineHeight: 1.05, color: primary ? C.metric : C.text, textShadow: primary ? METRIC.textShadow : 'none' }}>
        {typeof value === 'number' ? full(value) : value}
      </p>
      {sub && (
        <p className="text-xs" style={{ color: C.muted }}>
          {sub}
        </p>
      )}
    </div>
  );
}

/**
 * The frame for one chart: title, a one line note that is always visible,
 * the long explanation behind the "i", an optional legend, the chart.
 */
export function ChartPanel({
  title,
  note,
  info,
  legend,
  span = 12,
  center = false,
  children,
}: {
  /** Centre a short chart in the height its row gives it. */
  center?: boolean;
  title: string;
  note?: React.ReactNode;
  info?: string;
  legend?: React.ReactNode;
  span?: 4 | 5 | 6 | 7 | 8 | 12;
  children: React.ReactNode;
}) {
  return (
    <section className={`p-4 sm:p-5 flex flex-col gap-3 min-w-0 ${SPAN[span]}`} style={CARD}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 style={{ ...TITLE, fontWeight: 500, fontSize: '0.9375rem', lineHeight: 1.3 }}>{title}</h2>
          {note && (
            <p className="text-xs mt-0.5" style={{ color: C.muted }}>
              {note}
            </p>
          )}
        </div>
        {info && <InfoTip text={info} about={title.toLowerCase()} />}
      </header>
      {legend}
      <div className={`flex-1 min-w-0 ${center ? 'flex flex-col justify-center' : ''}`}>{children}</div>
    </section>
  );
}

export type Series = { key: string; label: string; color: string; hint?: string };

/** Which colour is which series. Every series is listed, including ones at zero. */
export function Legend({ series, values }: { series: Series[]; values?: Record<string, number> }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {series.map((s) => (
        <li key={s.key} className="inline-flex items-center gap-1.5 text-xs" style={{ color: C.muted }} title={s.hint}>
          <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
          {s.label}
          {values && (
            <span className="tabular-nums" style={{ color: C.text }}>
              {full(values[s.key] ?? 0)}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** A share of a total, to one decimal place. Null when there is no total. */
export function share(value: number, total: number): string | null {
  if (total <= 0) return null;
  return `${((value / total) * 100).toFixed(1)}%`;
}

/**
 * Part to whole, in a fixed series order. Unlike a ranking donut, every series
 * keeps its place and its row in the key even at zero, because "no crawler
 * hits" is a finding, not a gap. A series at zero draws no arc.
 */
export function CompositionDonut({
  series,
  values,
  total,
  centreLabel,
  size = 176,
}: {
  series: Series[];
  values: Record<string, number>;
  /** The whole the parts sum to, stated rather than inferred. */
  total: number;
  centreLabel: string;
  size?: number;
}) {
  const stroke = 18;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const gap = 2;
  let offset = 0;
  const arcs = series.map((s) => {
    const v = values[s.key] ?? 0;
    const len = total > 0 ? (v / total) * circ : 0;
    const arc = { s, v, len, offset };
    offset += len;
    return arc;
  });
  const drawn = arcs.filter((a) => a.len > 0);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${centreLabel}: ${arcs.map((a) => `${a.s.label} ${a.v}`).join(', ')}`} style={{ flexShrink: 0 }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.neutral} strokeWidth={stroke} opacity={total > 0 ? 0 : 1} />
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {drawn.map((a) => (
            <circle
              key={a.s.key}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={a.s.color}
              strokeWidth={stroke}
              strokeDasharray={`${Math.max(a.len - (drawn.length > 1 ? gap : 0), 0.5)} ${circ}`}
              strokeDashoffset={-a.offset}
            >
              <title>{`${a.s.label}: ${full(a.v)} of ${full(total)} (${share(a.v, total)})`}</title>
            </circle>
          ))}
        </g>
        <text x="50%" y="48%" textAnchor="middle" fontSize="26" fontWeight="500" fill={C.metric} style={{ fontFamily: 'var(--font-display), sans-serif' }}>
          {full(total)}
        </text>
        <text x="50%" y="61%" textAnchor="middle" fontSize="10" fill={C.muted}>
          {centreLabel}
        </text>
      </svg>
      <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
        <tbody>
          {arcs.map((a) => (
            <tr key={a.s.key} title={a.s.hint} style={{ borderTop: `1px solid ${C.border}` }}>
              <td className="py-1.5 pr-2">
                <span className="inline-flex items-center gap-1.5" style={{ color: C.text }}>
                  <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: a.s.color }} />
                  {a.s.label}
                </span>
              </td>
              <td className="py-1.5 pr-2 text-right tabular-nums" style={{ color: C.text }}>
                {full(a.v)}
              </td>
              <td className="py-1.5 text-right tabular-nums" style={{ color: C.muted, width: '4.5rem' }}>
                {share(a.v, total) ?? '--'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type StackedRow = {
  key: string;
  label: string;
  /** Under the label, e.g. the account. Kept short. */
  sub?: string;
  href?: string;
  values: Record<string, number>;
  /** The whole the segments sum to, stated. */
  total: number;
};

/**
 * Records compared on one count scale, each bar split into its series. The
 * longest total sets the scale for every row, so bar length compares across
 * rows. A row with nothing in it says so rather than drawing nothing.
 */
export function StackedBars({
  rows,
  series,
  lead,
  unit,
}: {
  rows: StackedRow[];
  series: Series[];
  /** The series printed as the row's headline figure, e.g. person clicks. */
  lead: string;
  /** The noun for the total, e.g. "logged". */
  unit: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <ul className="flex flex-col">
      {rows.map((row) => {
        const leadSeries = series.find((s) => s.key === lead);
        const label = (
          <span className="min-w-0">
            <span className="block text-xs truncate" style={{ color: C.text, fontWeight: 500 }}>
              {row.label}
            </span>
            {row.sub && (
              <span className="block truncate" style={{ color: C.muted, fontSize: '0.6875rem' }}>
                {row.sub}
              </span>
            )}
          </span>
        );
        return (
          <li
            key={row.key}
            className="grid items-center gap-x-3 py-1"
            style={{ gridTemplateColumns: 'minmax(6.5rem, 9.5rem) minmax(0, 1fr) auto', borderTop: `1px solid ${C.border}` }}
          >
            {row.href ? (
              <Link href={row.href} style={{ textDecoration: 'none' }} className="min-w-0">
                {label}
              </Link>
            ) : (
              label
            )}
            {row.total > 0 ? (
              <span className="flex h-2.5" style={{ width: `${(row.total / max) * 100}%`, gap: 1 }}>
                {series.map((s) => {
                  const v = row.values[s.key] ?? 0;
                  if (v === 0) return null;
                  return (
                    <span key={s.key} style={{ flexGrow: v, flexBasis: 0, background: s.color, borderRadius: 1.5, minWidth: 2 }} title={`${row.label}: ${s.label} ${full(v)} of ${full(row.total)} ${unit}`} />
                  );
                })}
              </span>
            ) : (
              <span className="text-xs" style={{ color: C.muted }}>
                No clicks logged yet
              </span>
            )}
            <span
              className="text-right tabular-nums whitespace-nowrap"
              style={{ minWidth: '5.5rem' }}
              title={`${leadSeries ? `${leadSeries.label} ${full(row.values[lead] ?? 0)}` : ''} of ${full(row.total)} ${unit}`}
            >
              <span className="text-sm" style={{ color: C.metric }}>
                {full(row.values[lead] ?? 0)}
              </span>
              <span style={{ color: C.muted, fontSize: '0.6875rem' }}> / {full(row.total)}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export type TableColumn<T> = {
  key: string;
  label: string;
  /** Figures align right and are set as tabular figures. */
  numeric?: boolean;
  hint?: string;
  /** Hidden below this breakpoint, for secondary columns. */
  hideBelow?: 'md' | 'lg';
  render: (row: T) => React.ReactNode;
};

/**
 * Every record, one compact row each. Figures right aligned in tabular mono,
 * text left aligned in the body face. Scrolls sideways on a narrow screen
 * rather than squeezing figures.
 */
export function CompactTable<T>({ columns, rows, keyOf, caption }: { columns: TableColumn<T>[]; rows: T[]; keyOf: (row: T) => string; caption: string }) {
  const hide = (c: TableColumn<T>) => (c.hideBelow === 'lg' ? 'hidden lg:table-cell' : c.hideBelow === 'md' ? 'hidden md:table-cell' : '');
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                title={c.hint}
                className={`px-3 py-2 ${hide(c)}`}
                style={{ ...EYEBROW, fontSize: '0.65rem', textAlign: c.numeric ? 'right' : 'left', whiteSpace: 'nowrap', borderBottom: `1px solid ${C.border}`, cursor: c.hint ? 'help' : undefined }}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={keyOf(row)} className="row-link" style={{ borderBottom: `1px solid ${C.border}` }}>
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`px-3 py-2 align-middle ${c.numeric ? 'tabular-nums' : ''} ${hide(c)}`}
                  style={{ textAlign: c.numeric ? 'right' : 'left', color: C.text, whiteSpace: c.numeric ? 'nowrap' : undefined }}
                >
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A section's own small heading inside a page: a label, a note, an action. */
export function BandHeading({ label, note, action }: { label: string; note?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 pt-2">
      <div>
        <h2 style={{ ...TITLE, fontWeight: 500, fontSize: '1rem', lineHeight: 1.3 }}>{label}</h2>
        {note && (
          <p className="text-xs mt-0.5" style={{ color: C.muted }}>
            {note}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

