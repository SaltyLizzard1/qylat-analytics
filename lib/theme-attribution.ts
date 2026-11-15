/**
 * New followers set against content themes, without counting anyone twice.
 *
 * What this replaces: each theme was "credited" with every new follower
 * reported from the day one of its posts was published through the next two
 * days. Two themes posted in the same week both took the same followers.
 * Audited on 20 Oct 2026, the themes were credited with 45 followers when
 * Instagram had reported 33, 16 of them on days claimed by two or more
 * themes, and 13 on days no tagged post covered were shown nowhere. Facebook
 * Page posts were credited with Instagram's followers.
 *
 * The rule now. Every day of the period is placed in exactly one bucket, by
 * which posts on the SAME account were published on it or in the
 * `lookaheadDays` before it:
 *
 *   - one theme only          that theme's "alone" column
 *   - two or more themes, or
 *     a theme and an untagged
 *     post                    "shared", listed against each theme involved
 *                             but added to the total once
 *   - untagged posts only     "untagged"
 *   - no post                 "no post"
 *
 * The four buckets add up to the followers reported, and `check` holds that
 * sum so the page can show it. Nothing is split into fractions: a follower
 * who arrived on a day two themes share cannot be given to either, and the
 * table says so instead of inventing a share.
 *
 * This describes which posts came before the days followers arrived. It is
 * not evidence that a theme caused a follow, and the page never says it is.
 *
 * Nothing here reads the database, so the rule can be tested directly.
 */

/** A feed post on the account. `theme` is null when the post has no tag. */
export type ThemePost = { day: string; theme: string | null };

/** New followers the platform reported for one day. */
export type GainDay = { day: string; gained: number };

export type ThemeRow = {
  theme: string;
  /** Posts with this theme whose days reach into the period. */
  posts: number;
  /** Days of the period this theme covers, alone or shared. */
  days: number;
  /** Followers reported on days only this theme covers. Counted once in the total. */
  aloneFollowers: number;
  aloneDays: number;
  /** Followers reported on days this theme shares. The same followers appear against the other themes too. */
  sharedFollowers: number;
  sharedDays: number;
};

export type ThemeAttribution = {
  themes: ThemeRow[];
  totals: {
    /** Everything the platform reported for the days of the period. */
    reported: number;
    alone: number;
    /** Followers on shared days, counted once. */
    shared: number;
    untagged: number;
    noPost: number;
  };
  days: { withFigure: number; alone: number; shared: number; untagged: number; noPost: number };
  posts: { tagged: number; untagged: number };
  /** alone + shared + untagged + noPost. Always equal to totals.reported. */
  check: number;
};

/** Add whole days to a YYYY-MM-DD date. Calendar arithmetic, no time zone involved. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function attributeThemes(posts: ThemePost[], gains: GainDay[], lookaheadDays: number): ThemeAttribution {
  const lookahead = Math.max(0, Math.floor(lookaheadDays));
  // For each day, the themes covering it, and whether an untagged post does.
  const themesOn = new Map<string, Set<string>>();
  const untaggedOn = new Set<string>();
  for (const p of posts) {
    for (let i = 0; i <= lookahead; i += 1) {
      const day = addDays(p.day, i);
      if (p.theme) {
        if (!themesOn.has(day)) themesOn.set(day, new Set());
        themesOn.get(day)!.add(p.theme);
      } else {
        untaggedOn.add(day);
      }
    }
  }

  const gainDays = new Set(gains.map((g) => g.day));
  const rows = new Map<string, ThemeRow>();
  const row = (theme: string) => {
    if (!rows.has(theme)) {
      rows.set(theme, { theme, posts: 0, days: 0, aloneFollowers: 0, aloneDays: 0, sharedFollowers: 0, sharedDays: 0 });
    }
    return rows.get(theme)!;
  };

  // A post counts toward its theme when any of its days is a day of the period.
  let tagged = 0;
  let untagged = 0;
  for (const p of posts) {
    let reaches = false;
    for (let i = 0; i <= lookahead && !reaches; i += 1) reaches = gainDays.has(addDays(p.day, i));
    if (!reaches) continue;
    if (p.theme) {
      row(p.theme).posts += 1;
      tagged += 1;
    } else {
      untagged += 1;
    }
  }

  const totals = { reported: 0, alone: 0, shared: 0, untagged: 0, noPost: 0 };
  const days = { withFigure: 0, alone: 0, shared: 0, untagged: 0, noPost: 0 };
  for (const g of gains) {
    totals.reported += g.gained;
    days.withFigure += 1;
    const themes = [...(themesOn.get(g.day) ?? [])];
    const hasUntagged = untaggedOn.has(g.day);
    if (themes.length === 0) {
      if (hasUntagged) {
        totals.untagged += g.gained;
        days.untagged += 1;
      } else {
        totals.noPost += g.gained;
        days.noPost += 1;
      }
      continue;
    }
    const alone = themes.length === 1 && !hasUntagged;
    if (alone) {
      totals.alone += g.gained;
      days.alone += 1;
    } else {
      totals.shared += g.gained;
      days.shared += 1;
    }
    for (const t of themes) {
      const r = row(t);
      r.days += 1;
      if (alone) {
        r.aloneFollowers += g.gained;
        r.aloneDays += 1;
      } else {
        r.sharedFollowers += g.gained;
        r.sharedDays += 1;
      }
    }
  }

  return {
    themes: [...rows.values()].sort(
      (a, b) => b.aloneFollowers - a.aloneFollowers || b.sharedFollowers - a.sharedFollowers || a.theme.localeCompare(b.theme)
    ),
    totals,
    days,
    posts: { tagged, untagged },
    check: totals.alone + totals.shared + totals.untagged + totals.noPost,
  };
}
