import { DASHBOARD_TZ } from '@/lib/period';

/**
 * The base palette. Neutrals only: no hue here says anything about a platform
 * or about how something is doing.
 *
 * A dark canvas with panels one step lighter, separated by thin borders, not
 * shadows. Colour that means something still comes from two places only:
 * status from lib/severity.ts and identity from the IDENTITY palette below.
 *
 * Contrast on a panel, measured with the dataviz validator's contrast():
 * primary text 15.5 to 1, secondary text 6.6 to 1, the accent 10.1 to 1.
 */
export const C = {
  /** The canvas: deep midnight. A faint navy glow is added in app/globals.css. */
  page: '#070B14',
  /** The navigation sidebar: a step above the canvas. */
  sidebar: '#0A101C',
  /**
   * Card and panel surface as a single colour, for anything that needs one
   * (mixing a marker centre, an input). Panels themselves use the gradient in
   * `CARD`, which runs from a touch lighter than this to a touch darker.
   */
  card: '#111A2B',
  /** Thin borders: panel edges, dividers and inputs. */
  border: '#1F2B40',
  /** Primary text: soft platinum, 12.9 to 1 on a panel. */
  text: '#D9DEE7',
  /** Secondary text. 5.9 to 1 on a panel. */
  muted: '#8A97AB',
  /** Insets, quiet chips and hovered rows: a step above the panel. */
  neutral: '#172238',
  /**
   * The interface accent: selected controls, primary buttons, focus rings and
   * the current page in the sidebar. Never a data mark and never a status.
   */
  accent: '#72D5EF',
  /** A wash of the accent, for a selected segment in a toolbar. */
  accentWash: 'rgba(114, 213, 239, 0.12)',
  /** Key metric figures: luminous ice blue, 13.6 to 1 on a panel. */
  metric: '#BDEBFA',
  /**
   * Direction of a change against an earlier reading or period, always with
   * an arrow and a sign beside it, never alone and never as a chart mark.
   * Up is emerald, down is muted coral. Both clear every identity hue on the
   * panel at the normal-vision floor of 15. Direction only: a fall is not
   * called bad, and a status still comes only from lib/status.ts.
   */
  up: '#4FD1A1',
  down: '#EAA0A6',
  /** Analytical insight accent: champagne gold, 9.7 to 1 on a panel. */
  insight: '#D8BE88',
  /** Primary buttons. The accent, under its older name. */
  ink: '#72D5EF',
  /** A raised surface on ink. */
  inkRaised: '#9BE2F4',
  /** Text on ink: the canvas colour. */
  onInk: '#070B14',
  /** Secondary text on ink. */
  onInkMuted: '#1E2A3A',
  /** The frame around the content: the sidebar. */
  header: '#0A101C',
  /** Secondary text on the frame. */
  onHeaderMuted: '#8A97AB',
} as const;

/**
 * The panel surface: a navy gradient from slightly lighter at the top to
 * slightly darker at the foot, and a faint top highlight inside the border.
 * The only dimensionality in the interface; there is no drop shadow.
 */
export const SURFACE = 'linear-gradient(180deg, #14203A 0%, #0F1727 100%)';

/**
 * Three typefaces, three jobs, all served from app/fonts by next/font/local.
 *
 * display  Space Grotesk: headings, the product name, headline KPI figures
 * body     Inter: navigation, controls and running text (the default)
 * mono     IBM Plex Mono: technical figures, timestamps and percentages
 */
export const FONT = {
  display: 'var(--font-display), var(--font-inter), system-ui, sans-serif',
  body: 'var(--font-inter), system-ui, sans-serif',
  mono: 'var(--font-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;

/** A technical figure: monospaced and tabular, so columns of them align. */
export const MONO = {
  fontFamily: FONT.mono,
  fontVariantNumeric: 'tabular-nums',
  letterSpacing: '-0.01em',
} as const;

/** Depth comes from the border and the stepped surfaces, not from a shadow. */
export const SHADOW = 'none';

/** Restrained corners. */
export const RADIUS = { sm: '4px', md: '6px', lg: '10px', pill: '999px' } as const;

export const CARD = {
  background: SURFACE,
  borderRadius: RADIUS.lg,
  border: `1px solid ${C.border}`,
  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.035)',
} as const;

/** A key figure: the display face in luminous ice blue. */
export const METRIC = {
  fontFamily: 'var(--font-display), var(--font-inter), system-ui, sans-serif',
  color: '#BDEBFA',
  fontWeight: 500,
  letterSpacing: '-0.03em',
  fontVariantNumeric: 'tabular-nums',
  textShadow: '0 0 24px rgba(114, 213, 239, 0.18)',
} as const;

export const HEADING = {
  fontFamily: FONT.display,
  fontWeight: 600,
  color: C.text,
  letterSpacing: '-0.01em',
} as const;

/** Page title and figures, in the display face. */
export const TITLE = {
  fontFamily: FONT.display,
  fontWeight: 600,
  color: C.text,
  letterSpacing: '-0.02em',
} as const;

/** Small uppercase label over a figure or a chart. Never smaller than this. */
export const EYEBROW = {
  fontSize: '0.6875rem',
  letterSpacing: '0.09em',
  textTransform: 'uppercase',
  fontWeight: 600,
  color: C.muted,
} as const;

/**
 * A soft wash of an identity colour, for a chip or an area under a line. The
 * colour itself is unchanged, so the wash can never drift into another hue.
 */
export function tint(hex: string, alpha = 0.14): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Compact number formatting for dense tables. 12400 becomes 12.4k. */
export function compact(n: number | null | undefined): string {
  if (n === null || n === undefined) return '--';
  if (Math.abs(n) < 1000) return String(n);
  if (Math.abs(n) < 1_000_000) {
    const k = n / 1000;
    return `${k >= 10 ? Math.round(k) : k.toFixed(1)}k`;
  }
  return `${(n / 1_000_000).toFixed(1)}m`;
}

/**
 * Percentage, where zero is a measurement rather than a gap.
 *
 * An earlier version returned '--' for a zero numerator, so a post with 479
 * views and genuinely no interactions displayed as "-- eng" and looked like
 * missing data. Zero engagement is a real and interesting result. Only a null
 * value or a zero denominator is unknown.
 */
export function pct(numerator: number | null | undefined, denominator: number | null | undefined): string {
  if (numerator === null || numerator === undefined) return '--';
  if (!denominator) return '--';
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

/**
 * Dates and times are shown in the dashboard's own zone, never the server's.
 *
 * Vercel renders in UTC, so without a zone a Reel published at 05:30 on the
 * 15th in Chiang Mai read "14 Sept", and a sync at 18:41 read "11:41". A
 * date only value is midnight UTC, which is 07:00 the same day in Bangkok, so
 * naming the zone is safe for those too.
 */
export function shortDate(value: string | Date | null): string {
  if (!value) return '--';
  const d = value instanceof Date ? value : new Date(value);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: DASHBOARD_TZ });
}

/** "11 September" in the dashboard's zone, for a sentence that names a date in full. */
export function longDate(value: string | Date | null): string {
  if (!value) return '--';
  const d = value instanceof Date ? value : new Date(value);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: DASHBOARD_TZ });
}

/** "19 Sept, 18:41" in the dashboard's zone. */
export function shortDateTime(value: string | Date | null | undefined): string {
  if (!value) return '--';
  const d = value instanceof Date ? value : new Date(value);
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: DASHBOARD_TZ,
  });
}

/**
 * 'facebook' is the Page, read through Meta's API. 'facebook-personal' is the
 * personal profile, read by the local scraper. They are different accounts
 * with different audiences and are never merged under one "Facebook".
 */
export const PLATFORM_LABEL: Record<string, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook Page',
  'facebook-personal': 'Facebook Profile',
  tiktok: 'TikTok',
  youtube: 'YouTube',
};

/**
 * Platform identity colours. A second, separate job for colour.
 *
 * Status is green / yellow / red and says how something is doing. These say
 * WHICH platform, and nothing about quality. The two never overlap, which was
 * checked rather than assumed: run through the dataviz palette validator, the
 * trio passes the lightness band, the chroma floor, CVD separation, the
 * normal-vision floor and contrast, and no pair with a status colour falls
 * below the normal-vision floor.
 *
 * Deliberate substitutions from the official brand palettes:
 *   Instagram uses its brand purple, not its magenta #E1306C. Magenta sat
 *   only 14.2 delta-E from the status red #B00020, below the readability
 *   floor, so the two could be confused on the same screen.
 *   TikTok uses a darkened teal, not its brand cyan #69C9D0, which failed the
 *   lightness band and the chroma floor and read as grey on white.
 *   YouTube uses the palette's orange, not its brand red #FF0000, which
 *   collides with status red. Orange was run through the validator beside
 *   the other three account hues on 8 Oct 2026 and passes every check: the
 *   closest pair on the set is still teal and blue at 17.2. Orange is also a
 *   format hue, which is allowed for the reason any shared hue is: accounts
 *   and formats never share a chart.
 *
 * Every coloured bar is also directly labelled, so identity never rests on
 * colour alone.
 */
export const PLATFORM_COLOR: Record<string, string> = {
  instagram: '#9B59D0',
  facebook: '#1877F2',
  // The palette's teal, shared with TikTok. The two never meet on a chart:
  // TikTok has no post data to plot, and the profile appears only where the
  // Page and Instagram do. No new hue was added, so nothing needed validating.
  'facebook-personal': '#1A9AA3',
  tiktok: '#1A9AA3',
  youtube: '#E8710A',
};

export function platformColor(platform: string | null | undefined): string {
  if (!platform) return C.text;
  return PLATFORM_COLOR[platform] ?? C.text;
}

/**
 * The identity palette: six hues, fixed order, every one validated.
 *
 * Run through the dataviz validator as a categorical palette in this exact
 * order, it passes the lightness band, the chroma floor, CVD adjacent
 * separation, the normal-vision floor and contrast against the surface. Every
 * slot was also checked against all three status colours with no pair falling
 * below the normal-vision floor, so an identity hue can never be mistaken for
 * a good, warning or urgent state.
 *
 * The order matters and is not decorative: reordering breaks the CVD adjacency
 * check. Magenta next to teal fails at 5.1 delta-E under deuteranopia, which
 * is why magenta sits first and teal last.
 *
 * Rejected, with the numbers, so nobody re-litigates them:
 *   #C2185B, #A81A5B, #DB2777  too close to status red (8.2, 7.8, 6.7)
 *   #5B7C0A                    too close to status green (9.3)
 *   #C2410C                    too close to status red (9.1)
 *   #0891B2, #7E22CE           too close to teal and purple (4.1, 5.5)
 *   #00695C, #69C9D0           below the chroma floor, read as grey
 *
 * Each chart draws from this palette in its own fixed assignment. A hue can
 * mean Instagram on one page and Reel on another, because platforms, formats
 * and tags never share a chart and every mark carries its own text label.
 */
export const IDENTITY = {
  magenta: '#E8479C',
  blue: '#1877F2',
  orange: '#E8710A',
  // Lifted from #833AB4 for the dark panel, where the original sat at 2.38
  // to 1. This step passes all five checks on #1B2533 in this order.
  purple: '#9B59D0',
  teal: '#1A9AA3',
  lime: '#65A30D',
} as const;

/**
 * Series colours for charts that belong to no account. No data mark is drawn
 * in ink, white or grey: the colour says WHICH series, never how it is doing.
 *
 * These reuse validated identity hues rather than adding near-duplicates. Run
 * through the validator on 2026-10-05, every candidate "new" teal sat 5.9 to
 * 8.4 from the palette teal and every candidate violet 2.5 to 7.7 from the
 * palette purple or blue, all under the normal-vision floor of 15. So website
 * sessions take the palette teal and link clicks the palette purple. They
 * share those hues with Facebook Profile and Instagram, which is allowed by
 * the same rule as formats and tags: they never share a chart, and every
 * chart names its series in its title.
 */
export const SERIES = {
  /** Website sessions. */
  sessions: IDENTITY.teal,
  /** Link clicks. */
  clicks: IDENTITY.purple,
  /** Any other single series with no account of its own, e.g. posts published. */
  general: IDENTITY.magenta,
  /** A second series beside `general` in a pair of stacked charts. */
  second: IDENTITY.orange,
} as const;

/** The palette in its fixed order, for slices that have no colour of their own. */
export const SERIES_ORDER = [
  IDENTITY.magenta,
  IDENTITY.blue,
  IDENTITY.orange,
  IDENTITY.purple,
  IDENTITY.teal,
  IDENTITY.lime,
] as const;

/** A colour mixed toward another. Opaque, so it looks the same on any surface. */
export function mix(hex: string, target: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const t = parseInt(target.slice(1), 16);
  const ch = (shift: number) => {
    const c = (n >> shift) & 255;
    return Math.round(c + (((t >> shift) & 255) - c) * amount);
  };
  return `#${[ch(16), ch(8), ch(0)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** A colour mixed toward white. */
export function lighten(hex: string, amount: number): string {
  return mix(hex, '#FFFFFF', amount);
}

/**
 * The earlier period beside the current one: the series colour mixed toward
 * the panel, inside an outline of the colour itself. The mix says "same
 * series", the outline keeps the bar's edge at the series colour's full
 * contrast. Dimmer means earlier, never worse, and the bar is always printed
 * with its own name and figure.
 */
export function previousTint(hex: string): string {
  return mix(hex, C.card, 0.6);
}

/** The style of an earlier-period bar: dimmed fill, outlined in the series colour. */
export function previousBar(hex: string): { background: string; boxShadow: string } {
  return { background: previousTint(hex), boxShadow: `inset 0 0 0 2px ${hex}` };
}

/** The dark centre of a point marker, inside an outline of the series colour. */
export function markerFill(hex: string): string {
  return mix(hex, C.card, 0.8);
}

/** Format identity. Distinct slots from the platforms, so the two never clash. */
export const FORMAT_COLOR: Record<string, string> = {
  reel: IDENTITY.magenta,
  other: IDENTITY.orange,
  carousel: IDENTITY.lime,
  story: IDENTITY.purple,
  short: IDENTITY.teal,
  bio: IDENTITY.blue,
};

export function formatColor(format: string | null | undefined): string {
  if (!format) return C.text;
  return FORMAT_COLOR[format] ?? C.text;
}

/** Content tag identity, in the palette's own order. */
export const TAG_COLOR: Record<string, string> = {
  'life-in-thailand': IDENTITY.magenta,
  'life-traveling': IDENTITY.blue,
  mechanics: IDENTITY.orange,
  inspirational: IDENTITY.purple,
  promotional: IDENTITY.lime,
  nostalgia: IDENTITY.teal,
};

export function tagColor(tag: string | null | undefined): string {
  if (!tag) return C.muted;
  return TAG_COLOR[tag] ?? C.muted;
}

export const FORMAT_LABEL: Record<string, string> = {
  reel: 'Reel',
  carousel: 'Carousel',
  story: 'Story',
  short: 'Short',
  video: 'Video',
  bio: 'Bio link',
  other: 'Post',
};

export function platformLabel(p: string | null): string {
  return p ? (PLATFORM_LABEL[p] ?? p) : 'Unknown';
}

export function formatLabel(f: string | null): string {
  return f ? (FORMAT_LABEL[f] ?? f) : 'Unknown';
}

/**
 * Full figure with thousands separators, for a number meant to be read at a
 * glance rather than scanned in a column.
 *
 * compact() stays right inside a dense table, where "12.4k" saves a column.
 * A hero tile has the room, and "1,284" reads as a measurement where "1.3k"
 * reads as somebody's estimate.
 */
export function full(n: number | null | undefined): string {
  if (n === null || n === undefined) return '--';
  return n.toLocaleString('en-GB');
}

/**
 * Three sizes, because a figure does three different jobs here and one size
 * for all of them is why nothing on this page stood out.
 *
 * hero     the four numbers that answer "how did this window go"
 * standard context totals, present but not the point
 * inline   inside a table row or a bar list, where the label leads
 *
 * Tracking tightens as size grows. Large type set at normal tracking looks
 * loose, which is the difference between a number that looks designed and one
 * that looks like default browser output.
 */
export const FIGURE = {
  /**
   * clamp rather than a fixed size. Two hero tiles sit side by side on a phone,
   * so a five digit figure with a thousands separator ("12,847") overflows its
   * column at the desktop size. The floor keeps it dominant on a narrow screen
   * without spilling, and the cap is what it reaches on the wide layout.
   */
  hero: {
    fontFamily: FONT.display,
    fontSize: 'clamp(2rem, 7vw, 3rem)',
    lineHeight: 1.02,
    letterSpacing: '-0.03em',
    fontWeight: 500,
    fontVariantNumeric: 'tabular-nums',
  },
  standard: { fontFamily: FONT.display, fontSize: '1.9rem', lineHeight: 1.08, letterSpacing: '-0.025em', fontWeight: 500, fontVariantNumeric: 'tabular-nums' },
  inline: { fontFamily: FONT.mono, fontSize: '0.9375rem', lineHeight: 1.2, letterSpacing: '-0.01em', fontWeight: 500, fontVariantNumeric: 'tabular-nums' },
} as const;

/**
 * A segmented control: one group surface, and inside it each option as a
 * segment. Selected is an accent wash with accent text and a faint accent
 * ring, and the control also carries aria-pressed or aria-current. Shared by
 * every toolbar control so they cannot drift apart.
 */
export const SEGMENT_GROUP = {
  background: C.page,
  border: `1px solid ${C.border}`,
  borderRadius: RADIUS.md,
} as const;

export function segment(active: boolean) {
  return {
    borderRadius: RADIUS.sm,
    background: active ? C.accentWash : 'transparent',
    color: active ? C.accent : C.muted,
    boxShadow: active ? 'inset 0 0 0 1px rgba(114, 213, 239, 0.35)' : 'none',
    fontWeight: 500,
  } as const;
}

/**
 * Click classification, as a data colour. Person, uncertain and crawler are an
 * ordered scale of how likely a click is a person, so they are one ice blue
 * ramp, light to dark. Validated as an ordinal ramp on the panel: lightness
 * monotone, every step 3 to 1 or more against the surface. The owner's test
 * clicks are a separate category in champagne gold, 15.7 from the light end.
 *
 * Uncertain sits 6.7 from the TikTok teal. Classification marks never carry a
 * platform dot beside them, and every mark is labelled.
 */
export const CLICK_STATE_COLOR = {
  human: '#8FE0F5',
  uncertain: '#45A6C8',
  crawler: '#2E6F92',
  test: '#D8BE88',
} as const;
