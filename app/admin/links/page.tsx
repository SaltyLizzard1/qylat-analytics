import Link from 'next/link';
import { sql } from '@/lib/db';
import { CopyButton } from '@/components/CopyButton';
import { PageHeader } from '@/components/charts';
import {
  AnalyticsGrid,
  BandHeading,
  ChartPanel,
  CompactTable,
  CompositionDonut,
  KpiCard,
  KpiGrid,
  Legend,
  StackedBars,
  share,
  type Series,
} from '@/components/analytics';
import { BASE_URL } from '@/lib/config';
import { C, CLICK_STATE_COLOR, RADIUS, TITLE, full, platformColor, platformLabel, shortDate } from '@/lib/theme';
import {
  CLASSIFICATION_LABEL,
  CLASSIFICATION_REASON,
  getClickCountsBySlug,
  getClickCountsTotal,
  getRulesVersion,
  type ClickCounts,
} from '@/lib/clicks';
import { DeleteLinkButton } from './DeleteLinkButton';

export const dynamic = 'force-dynamic';

const ZERO: ClickCounts = { human: 0, uncertain: 0, crawler: 0, test: 0, total: 0 };

/**
 * The four states a logged click can be in. They are mutually exclusive and
 * sum to the logged total (the click_counts view in migration 008). Only
 * `human` is counted anywhere on the dashboard. Each is a count of clicks:
 * nothing here is deduplicated, so none of it is a count of visitors.
 */
const STATES: Series[] = [
  { key: 'human', label: 'Person', color: CLICK_STATE_COLOR.human, hint: CLASSIFICATION_REASON.human },
  { key: 'uncertain', label: CLASSIFICATION_LABEL.uncertain, color: CLICK_STATE_COLOR.uncertain, hint: CLASSIFICATION_REASON.uncertain },
  { key: 'crawler', label: CLASSIFICATION_LABEL.crawler, color: CLICK_STATE_COLOR.crawler, hint: CLASSIFICATION_REASON.crawler },
  { key: 'test', label: 'Your tests', color: CLICK_STATE_COLOR.test, hint: 'Clicks you marked as your own. Never counted.' },
];

const values = (c: ClickCounts): Record<string, number> => ({ human: c.human, uncertain: c.uncertain, crawler: c.crawler, test: c.test });

type Row = {
  slug: string;
  platform: string;
  format: string | null;
  cta: string | null;
  theme: string | null;
  created: string;
  counts: ClickCounts;
};

/**
 * Short links as traffic intelligence: what the logged clicks are, link by
 * link, then the links themselves.
 *
 * The headline figure is person clicks only, the same number the dashboard
 * counts, because both read the human_clicks view. The other states are shown
 * beside it rather than hidden, so a link with 9 person clicks and 28 crawler
 * hits never again looks like a link with 37 clicks.
 */
export default async function LinksPage() {
  const [links, counts, totals, rules] = await Promise.all([
    sql`
      SELECT slug, platform, format, content_theme, cta_type, created_at
      FROM links
      ORDER BY created_at DESC
    `,
    getClickCountsBySlug(),
    getClickCountsTotal(),
    getRulesVersion(),
  ]);

  const rows: Row[] = links.map((l) => ({
    slug: l.slug as string,
    platform: l.platform as string,
    format: l.format as string | null,
    cta: l.cta_type as string | null,
    theme: l.content_theme as string | null,
    created: l.created_at as string,
    counts: counts.get(l.slug as string) ?? ZERO,
  }));

  const url = (slug: string) => `${BASE_URL}/${slug}`;
  const ofLogged = (v: number) => share(v, totals.total);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Short Links"
        eyebrow="Traffic"
        inline
        meta={[
          { label: 'Links', value: String(rows.length) },
          {
            label: 'Classification rules',
            value: rules ? `version ${rules.version}, changed ${shortDate(rules.changedOn)}` : 'not recorded',
          },
        ]}
      />

      {/*
        The same sentence appears on the Click Log. If a figure here ever
        disagrees with one there, the rules version is the first thing to check.
      */}
      <p className="text-xs" style={{ color: C.muted, maxWidth: '90ch' }}>
        Clicks are counted as people only. Every figure on this page is a count of clicks since each link was
        created, not of unique visitors: repeat clicks by one person are counted each time.{' '}
        {rules
          ? `Classification rules version ${rules.version}, last changed ${shortDate(rules.changedOn)}.`
          : 'No classification rules version recorded. Run migration 008.'}{' '}
        <Link href="/admin/clicks" style={{ color: C.text }}>
          See the full log
        </Link>
        .
      </p>

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* 1. Summary */}
          <KpiGrid>
            <KpiCard
              label="Logged clicks"
              value={totals.total}
              sub="Every hit on every link, all four states"
              info="Every hit ever recorded on a short link. The four states, person, uncertain, crawler and your tests, are mutually exclusive and sum to this."
            />
            <KpiCard
              primary
              label="Person clicks"
              swatch={CLICK_STATE_COLOR.human}
              value={totals.human}
              sub={<>{ofLogged(totals.human) ?? '--'} of logged · the figure the dashboard counts</>}
              info={`${CLASSIFICATION_REASON.human} A count of clicks, not of unique visitors.`}
            />
            <KpiCard label="Uncertain" swatch={CLICK_STATE_COLOR.uncertain} value={totals.uncertain} sub={<>{ofLogged(totals.uncertain) ?? '--'} of logged · not counted</>} info={CLASSIFICATION_REASON.uncertain} />
            <KpiCard label="Crawler" swatch={CLICK_STATE_COLOR.crawler} value={totals.crawler} sub={<>{ofLogged(totals.crawler) ?? '--'} of logged · never counted</>} info={CLASSIFICATION_REASON.crawler} />
            <KpiCard label="Your tests" swatch={CLICK_STATE_COLOR.test} value={totals.test} sub={<>{ofLogged(totals.test) ?? '--'} of logged · never counted</>} info="Clicks you marked as your own from the Click Log. Never counted." />
          </KpiGrid>

          {/* 2. Visualisation */}
          <AnalyticsGrid>
            <ChartPanel
              span={5}
              center
              title="Traffic composition"
              note="All links, since each was created · the four states sum to logged clicks"
              info="Each logged click is in exactly one state. Only person clicks are counted on the dashboard. Uncertain clicks are kept, not discarded, because a person on desktop web and Meta's own fetchers look the same."
            >
              <CompositionDonut series={STATES} values={values(totals)} total={totals.total} centreLabel="logged clicks" />
            </ChartPanel>
            <ChartPanel
              span={7}
              title="Classification by link"
              note="One shared scale · bar length is logged clicks · figures are person / logged"
              info="Each bar is one link's logged clicks, split by state, on one scale so lengths compare across links. Hover a segment for its count. A link with nothing logged says so rather than drawing an empty bar."
              legend={<Legend series={STATES} />}
            >
              <StackedBars
                lead="human"
                unit="logged"
                series={STATES}
                rows={[...rows]
                  .sort((a, b) => b.counts.total - a.counts.total)
                  .map((r) => ({
                    key: r.slug,
                    label: r.slug,
                    sub: platformLabel(r.platform),
                    values: values(r.counts),
                    total: r.counts.total,
                  }))}
              />
            </ChartPanel>
          </AnalyticsGrid>

          {/* 3. Detail, with 4. the controls in each row */}
          <section className="space-y-2">
            <BandHeading
              label="Link management"
              note={`${rows.length} link${rows.length === 1 ? '' : 's'} · newest first · hover a link for its full address`}
              action={
                <Link
                  href="/admin/links/new"
                  className="px-3 py-1.5 text-xs"
                  style={{ background: C.ink, color: C.onInk, borderRadius: RADIUS.md, textDecoration: 'none', fontWeight: 600 }}
                >
                  + New Link
                </Link>
              }
            />
            <div style={{ background: 'rgba(17, 26, 43, 0.6)', border: `1px solid ${C.border}`, borderRadius: RADIUS.lg }}>
              <CompactTable
                caption="Short links with their logged clicks by state"
                keyOf={(r: Row) => r.slug}
                rows={rows}
                columns={[
                  {
                    key: 'link',
                    label: 'Link',
                    render: (r) => (
                      <span className="flex items-center gap-2 min-w-0" title={url(r.slug)}>
                        <span aria-hidden style={{ width: 6, height: 6, borderRadius: RADIUS.pill, background: platformColor(r.platform), flexShrink: 0 }} />
                        <span className="min-w-0">
                          <span className="block" style={{ fontWeight: 500 }}>
                            {r.slug}
                          </span>
                          <span className="block truncate" style={{ color: C.muted, fontSize: '0.6875rem', maxWidth: '16rem' }}>
                            /go/{r.slug}
                          </span>
                        </span>
                      </span>
                    ),
                  },
                  {
                    key: 'meta',
                    label: 'Account · format',
                    render: (r) => (
                      <span style={{ color: C.muted }}>
                        <span style={{ color: C.text }}>{platformLabel(r.platform)}</span>
                        {r.format ? ` · ${r.format}` : ''}
                      </span>
                    ),
                  },
                  { key: 'cta', label: 'CTA', hideBelow: 'md', render: (r) => <span style={{ color: C.muted }}>{r.cta ?? '--'}</span> },
                  { key: 'theme', label: 'Theme', hideBelow: 'lg', render: (r) => <span style={{ color: C.muted }}>{r.theme ?? '--'}</span> },
                  {
                    key: 'created',
                    label: 'Created',
                    hideBelow: 'md',
                    // shortDate, not toLocaleDateString: the server renders in UTC and
                    // the reader is in Chiang Mai.
                    render: (r) => <span style={{ color: C.muted, whiteSpace: 'nowrap' }}>{shortDate(r.created)}</span>,
                  },
                  {
                    key: 'human',
                    label: 'Person',
                    numeric: true,
                    hint: `${CLASSIFICATION_REASON.human} A count of clicks, not visitors.`,
                    render: (r) => <span style={{ color: C.metric, fontWeight: 500 }}>{full(r.counts.human)}</span>,
                  },
                  { key: 'uncertain', label: 'Uncertain', numeric: true, hint: CLASSIFICATION_REASON.uncertain, render: (r) => <Dim v={r.counts.uncertain} /> },
                  { key: 'crawler', label: 'Crawler', numeric: true, hint: CLASSIFICATION_REASON.crawler, render: (r) => <Dim v={r.counts.crawler} /> },
                  { key: 'test', label: 'Tests', numeric: true, hint: 'Clicks you marked as your own. Never counted.', render: (r) => <Dim v={r.counts.test} /> },
                  {
                    key: 'total',
                    label: 'Logged',
                    numeric: true,
                    hint: 'Every hit ever recorded on this link. The four states sum to this.',
                    render: (r) => full(r.counts.total),
                  },
                  {
                    key: 'actions',
                    label: 'Actions',
                    numeric: true,
                    render: (r) => (
                      <span className="inline-flex items-center gap-1 justify-end" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        <CopyButton text={url(r.slug)} label="Copy" compact />
                        <DeleteLinkButton slug={r.slug} quiet />
                      </span>
                    ),
                  },
                ]}
              />
            </div>
            <p className="text-xs" style={{ color: C.muted }}>
              A link with clicks cannot be deleted: its click history outlives it. Deleting asks for confirmation
              and, when refused, says how many clicks block it.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

/** A secondary count: muted, and zero shown as a zero, not hidden or blanked. */
function Dim({ v }: { v: number }) {
  return <span style={{ color: C.muted }}>{full(v)}</span>;
}

function EmptyState() {
  return (
    <div className="text-center py-16" style={{ background: C.neutral, border: `1px dashed ${C.border}`, borderRadius: RADIUS.md }}>
      <p className="text-xl mb-2" style={TITLE}>
        No links yet
      </p>
      <p className="text-sm mb-6 max-w-xs mx-auto" style={{ color: C.muted }}>
        Create a link before your next post. Every click on that link will be logged here with platform, country, and
        referrer.
      </p>
      <Link
        href="/admin/links/new"
        className="px-5 py-2.5 text-sm font-semibold"
        style={{ background: C.ink, color: C.onInk, border: `1px solid ${C.ink}`, borderRadius: RADIUS.md, textDecoration: 'none' }}
      >
        Create your first link
      </Link>
    </div>
  );
}
