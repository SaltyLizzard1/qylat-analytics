import {
  getLinkFunnel,
  getPlatformFunnel,
  getUnmatchedTraffic,
  getGaStatus,
  type Row,
} from '@/lib/queries';
import { parsePeriod, type PeriodParams } from '@/lib/period';
import { PeriodPicker } from '@/components/PeriodPicker';
import {
  BarList,
  Panel,
  Empty,
  Note,
  StatTile,
  PageHeader,
  Disclosure,
  type BarDatum,
} from '@/components/charts';
import { DataRows, Chip, Sub, type Column } from '@/components/DataRows';
import { funnelNote, linkPlatformLabel } from '@/lib/funnel';
import { C, SERIES, full, platformLabel } from '@/lib/theme';
import { BackLink } from '@/components/overview';
import { parsePlatform, withFilters } from '@/lib/overview';

export const dynamic = 'force-dynamic';

const num = (v: unknown) => Number(v) || 0;
const label = (p: unknown) => linkPlatformLabel((p as string) ?? null, platformLabel);

export default async function FunnelPage({
  searchParams,
}: {
  searchParams: Promise<PeriodParams & { platform?: string; back?: string }>;
}) {
  const sp = await searchParams;
  const period = parsePeriod(sp);
  const [links, platforms, unmatched, status] = await Promise.all([
    getLinkFunnel(period),
    getPlatformFunnel(period),
    getUnmatchedTraffic(period),
    getGaStatus(),
  ]);

  if (status.rows === 0) {
    return (
      <div className="space-y-5">
        <Header />
        <Panel title="No Google Analytics data yet">
          <Empty message="Run the GA sync once and this fills in. It needs GA_PROPERTY_ID and GA_SERVICE_ACCOUNT_B64 set in Vercel." />
        </Panel>
      </div>
    );
  }

  const withActivity = links.filter((r) => num(r.clicks) > 0 || num(r.possible) > 0 || num(r.sessions) > 0);

  const totalClicks = links.reduce((n, r) => n + num(r.clicks), 0);
  const totalPossible = links.reduce((n, r) => n + num(r.possible), 0);
  const totalSessions = links.reduce((n, r) => n + num(r.sessions), 0);
  const totalEngaged = links.reduce((n, r) => n + num(r.engaged), 0);

  const clickBars: BarDatum[] = withActivity.map((r) => ({
    key: `c-${r.slug}`,
    label: r.slug as string,
    value: num(r.clicks),
    meta: label(r.platform),
  }));

  const sessionBars: BarDatum[] = withActivity.map((r) => ({
    key: `s-${r.slug}`,
    label: r.slug as string,
    value: num(r.sessions),
    meta: label(r.platform),
  }));

  const numeric = (key: string, heading: string, width: string, bold = false): Column<Row> => ({
    key,
    label: heading,
    align: 'right',
    width,
    bold,
    render: (r) => num(r[key]),
  });

  // A fact about the record, in ink. Not a status: no rate exists to judge.
  const noteCol: Column<Row> = {
    key: 'note',
    label: 'Note',
    width: 'minmax(9rem, 1.2fr)',
    render: (r) => {
      const n = funnelNote(num(r.clicks), num(r.possible), num(r.sessions));
      return n ? (
        <span className="text-xs" style={{ color: C.text }} title={n.why}>
          {n.label}
        </span>
      ) : (
        <Sub>--</Sub>
      );
    },
  };

  const linkColumns: Column<Row>[] = [
    {
      key: 'slug',
      label: 'Link',
      width: 'minmax(9rem, 1.8fr)',
      render: (r) => (
        <span className="font-mono text-xs truncate block" style={{ color: C.text }}>
          {r.slug as string}
        </span>
      ),
    },
    {
      key: 'platform',
      label: 'Platform',
      width: '6.5rem',
      render: (r) => <Chip>{label(r.platform)}</Chip>,
    },
    numeric('clicks', 'Clicks', '4.5rem', true),
    numeric('possible', 'Possible clicks', '5.5rem'),
    numeric('sessions', 'Sessions', '5.5rem', true),
    numeric('engaged', 'Engaged', '5rem'),
    noteCol,
  ];

  const platformColumns: Column<Row>[] = [
    {
      key: 'platform',
      label: 'Platform',
      width: 'minmax(7rem, 1.4fr)',
      render: (r) => label(r.platform),
    },
    numeric('clicks', 'Clicks', '4.5rem', true),
    numeric('possible', 'Possible clicks', '5.5rem'),
    numeric('sessions', 'Sessions', '5.5rem', true),
    numeric('engaged', 'Engaged', '5rem'),
    noteCol,
  ];

  const unmatchedColumns: Column<Row>[] = [
    { key: 'source', label: 'Source', width: 'minmax(8rem, 1.4fr)', render: (r) => r.source as string },
    { key: 'medium', label: 'Medium', width: '7rem', render: (r) => <Sub>{r.medium as string}</Sub> },
    {
      key: 'content',
      label: 'utm_content',
      width: 'minmax(8rem, 1.2fr)',
      render: (r) => <Sub>{r.content as string}</Sub>,
    },
    numeric('sessions', 'Sessions', '5.5rem', true),
    numeric('engaged', 'Engaged', '5rem'),
  ];

  return (
    <div className="space-y-5">
      {sp.back === 'overview' && (
        <BackLink href={withFilters('/dashboard', period, parsePlatform(sp.platform))}>Back to Overview</BackLink>
      )}
      <Header
        meta={[
          { label: 'Clicks', value: full(totalClicks) },
          { label: 'Possible clicks', value: full(totalPossible) },
          { label: 'Sessions', value: full(totalSessions) },
        ]}
      />
      <PeriodPicker period={period} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatTile size="hero" label="Clicks" value={full(totalClicks)} sub="people, from your redirect log" />
        <StatTile
          size="hero"
          label="Possible clicks"
          value={full(totalPossible)}
          sub="a person or Meta's own fetcher, not added to clicks"
        />
        <StatTile size="hero" label="Sessions" value={full(totalSessions)} sub="visits, from Google Analytics" />
      </div>

      <Disclosure summary="Why there is no arrival rate on this page">
        This page used to divide sessions by clicks and call the result Arrived. Nothing joins a
        session to the click that caused it: Google Analytics carries the link{"'"}s tag, not a click id,
        and it counts visits the click log leaves out on purpose, including your own. So the division
        was never a share of clicks, and it could read far above 100%. The two counts are now shown
        side by side, each from its own system, and a link whose sessions the counted clicks cannot
        account for says so in the Note column. Possible clicks are a plain browser arriving from
        Facebook or Instagram, which a person on desktop and Meta{"'"}s fetcher produce identically.
        They are shown so nothing is hidden, and never added to clicks.
      </Disclosure>

      <Panel
        title="Clicks and sessions, per link"
        description="Two charts rather than one. Different systems, different measurements."
        detail={{
          summary: 'Why the two counts differ in both directions',
          children:
            'A click is logged the moment the redirect is hit. A session needs the browser to load the site and run the Google Analytics script, which in-app browsers, ad blockers and consent banners all get in the way of, so clicks can exceed sessions. Sessions can exceed clicks too: Google Analytics counts your own visits, visits on a click the log judged a crawler, and visits where the tagged address was opened without the /go/ link. Stacking the two on one axis would imply they are the same quantity, which is why they are drawn separately.',
        }}
      >
        <BarList data={clickBars} valueLabel="Clicks, from your redirect log" color={SERIES.clicks} />
        <div className="mt-6">
          <BarList data={sessionBars} valueLabel="Sessions, from Google Analytics" color={SERIES.sessions} />
        </div>
      </Panel>

      <Panel title="Every link" description="Clicks, possible clicks and sessions, each counted by its own system.">
        <DataRows columns={linkColumns} rows={links} keyOf={(r) => r.slug as string} />
      </Panel>

      <Panel
        title="By platform"
        description="The platform a link was filed under when it was made. A link filed under Facebook can be for the Page or the Profile."
      >
        <DataRows columns={platformColumns} rows={platforms} keyOf={(r) => r.platform as string} />
      </Panel>

      <Panel
        title="Traffic not coming through a /go/ link"
        description="Sessions whose utm_content matches no link you created, including everything untagged."
      >
        <DataRows
          columns={unmatchedColumns}
          rows={unmatched}
          keyOf={(r, i) => `${r.source}-${r.medium}-${r.content}-${i}`}
          emptyMessage="All recorded sessions match a link."
        />
        <Disclosure summary="What to look for in this table">
          Most of this is direct and organic traffic, which is fine. Watch for a social referral with
          no utm_content: that is a post you shared without a /go/ link, and it is invisible to every
          other view in this dashboard.
        </Disclosure>
      </Panel>

      {totalEngaged === 0 && totalSessions > 0 && (
        <Note>
          No engaged sessions on any tagged link yet. Engagement needs ten seconds on the page, two
          pageviews, or a key event, so at this volume it may simply be a small sample.
        </Note>
      )}
    </div>
  );
}

function Header({ meta }: { meta?: { label: string; value: string }[] }) {
  return (
    <>
      <PageHeader title="Funnel" meta={meta} />
      <Disclosure summary="What the two halves of this page measure">
        What happened after the click. Your own redirect log says someone left the platform, and
        Google Analytics says a visit reached the site on that link{"'"}s tag. They are separate systems
        counting different things, so they are shown side by side and never divided into a rate.
      </Disclosure>
    </>
  );
}
