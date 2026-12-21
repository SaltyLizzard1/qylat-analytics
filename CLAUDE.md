# CLAUDE.md

## Colour

Colour does two jobs and only two. Anything else is decoration and does not belong.

**1. Status** says how something is doing. Green good, yellow needs attention,
red work on immediately. Comes only from `lib/severity.ts`.

**2. Identity** says which thing it is, and nothing about quality. Comes only
from the `IDENTITY` palette in `lib/theme.ts`, via `platformColor`,
`formatColor` or `tagColor`.

The two never collide, and that was measured rather than assumed.

### Base palette

Neutrals only, all in `C` in `lib/theme.ts`. Use the tokens, never the hex.
The interface is dark: stepped surfaces separated by hairlines, no shadows,
small corners (`RADIUS` 4, 6 and 8px).

- Canvas: `C.page` `#070B14`, deep midnight, with a faint navy glow in
  `app/globals.css`
- Sidebar: `C.sidebar` `#0A101C`
- Panels: `CARD`, a navy gradient (`SURFACE`, `#14203A` to `#0F1727`) inside
  a `C.border` `#1F2B40` edge with a faint inner top highlight. `C.card`
  `#111A2B` is the single-colour stand-in for mixing and inputs. No drop
  shadows
- Primary text: `C.text` `#D9DEE7`, soft platinum (12.9 to 1 on a panel).
  Secondary text: `C.muted` `#8A97AB` (5.9 to 1)
- Insets, quiet chips, hovered rows: `C.neutral` `#172238`
- Key figures: `METRIC`, the display face in `C.metric` `#BDEBFA`, ice blue
- Accent: `C.accent` `#72D5EF` for selected controls, primary buttons, focus
  rings and the current page. Never a data mark, never a status
- Insight accent: `C.insight` `#D8BE88`, champagne gold, for the "In short"
  band and the featured top post label only

### Direction of a change (owner's decision, 2026-12-21)

A change against an earlier reading or period may show its direction in
`C.up` `#4FD1A1` (emerald) or `C.down` `#EAA0A6` (muted coral), always with
an arrow and the signed figure, never alone, never as a chart mark. This
replaces the earlier rule that a change is stated only in ink. It is
direction, not a verdict: a fall is not labelled bad, and a status still
comes only from `lib/status.ts`. Both clear every identity hue at 15 on the
panel. Coral is 14.8 from status amber, accepted because it is never a
status and always carries an arrow.

### Follower trends

The Overview's audience chart (`components/audience.tsx`) puts every account
on one shared scale, the change from its own first reading in the window,
with readings placed by date. Never scale each account to its own range: a
1% and an 11% rise then draw the same line. Draw only stored readings: two
readings are a dashed, labelled two-point comparison, one reading draws
nothing. Daily gains are labelled by their source (`Meta` for Instagram and
the Page, otherwise "the platform"), never Meta by default.

Identity is a 6px dot beside a name (`PlatformChip`, `MetricCard` `accent`,
`ChartCard` `swatch`), never a tinted pill or a thick coloured border.

A card is a panel with a hairline edge. Do not put a card inside a card. The
only raised layer is the InfoTip popover, which floats over content.

The executive summary (`Takeaway`, "In short") is a quiet panel with an accent
rule in regular weight. It must not be louder than the figures it summarises.

Navigation is the grouped, collapsible sidebar in `components/Sidebar.tsx`,
inside `components/AppShell.tsx`, shared by the dashboard and admin layouts.
A new screen is added to `NAV` in `AppShell.tsx`.

A selected control is filled with the accent and also carries `aria-current`
or `aria-pressed`. An account keeps its identity dot whether selected or not.

A change against an earlier period is stated in ink with an arrow and the
word up or down (`Delta` with `tone="neutral"`), and drawn as two bars: the
current one solid in the series colour, the earlier one styled by
`previousBar`: the colour mixed toward the panel inside an outline of it.
Dimmer means earlier, not worse. Status colour is for a status
that `lib/status.ts` returned, nothing else.

**No data mark is ink, white or grey.** Bars, lines, areas and point markers
take a series colour from `lib/theme.ts`: a platform's identity colour, or
`SERIES.sessions` (teal), `SERIES.clicks` (purple), `SERIES.general` (magenta)
and `SERIES.second` (orange). Markers are a coloured outline around
`markerFill`. Areas are `tint` of the series colour, and only under a line
whose axis starts at zero. Text, axes and gridlines stay neutral.

`SERIES` reuses identity hues on purpose. Run through the validator on
2026-10-05, every new teal tried sat 5.9 to 8.4 from the palette teal and
every new violet 2.5 to 7.7 from the palette purple or blue, all under the
floor of 15. So sessions share teal with Facebook Profile and clicks share
purple with Instagram. They never share a chart, and every chart names its
series.

`tint(hex)` gives a wash of an identity colour for a chip or an area. It never
creates a new hue.

### The identity palette

Six hues, fixed order, in `lib/theme.ts`:

| Slot | Hex |
|---|---|
| magenta | `#E8479C` |
| blue | `#1877F2` |
| orange | `#E8710A` |
| purple | `#9B59D0` |
| teal | `#1A9AA3` |
| lime | `#65A30D` |

**The order is load bearing, not decorative.** Reordering breaks the CVD
adjacency check: magenta beside teal fails at 5.1 delta-E under deuteranopia,
which is why magenta is first and teal is last.

Assignments: platforms use purple, blue, teal. Formats use magenta, orange,
lime. Tags use the palette in order. A hue can mean Instagram on one page and
Reel on another, because platforms, formats and tags never share a chart and
every mark carries its own text label.

### Before adding or changing a hue, run the validator

```
node <dataviz-skill>/scripts/validate_palette.js "#hex,#hex,..." --mode light
```

It checks the lightness band, chroma floor, CVD separation, normal-vision floor
and contrast. Do not eyeball it. Also check every new hue against the three
status colours with `--pairs all`: nothing may fall below the normal-vision
floor of 15, or an identity mark becomes confusable with a status state.

Already rejected, with numbers, so they are not re-litigated:

| Hex | Why |
|---|---|
| `#C2185B` `#A81A5B` `#DB2777` | too close to status red (8.2, 7.8, 6.7) |
| `#E1306C` | Instagram's own magenta, 14.2 from status red |
| `#5B7C0A` | too close to status green (9.3) |
| `#C2410C` | too close to status red (9.1) |
| `#0891B2` `#7E22CE` | too close to teal and purple (4.1, 5.5) |
| `#00695C` `#69C9D0` | below the chroma floor, read as grey |
| `#FF0000` | YouTube brand red, collides with status red |

### Rules that still hold

1. **Colour never travels alone.** Every status ships with a text label, via
   `StatusBadge` or `StatusDot`. Every coloured bar and slice is directly
   labelled. Red and green are indistinguishable to a large share of readers.
2. **Every threshold lives in `lib/status.ts`.** Never hardcode a comparison.
3. **No status below the minimum sample.** `lib/status.ts` returns null rather
   than a colour when there is too little data.
4. **Two label scales, one colour scale.** ACTION (Good / Needs attention /
   Work on immediately) for things still changeable. PERFORMANCE (High / Medium
   / Low) for things already published. Set both `label` and `shortLabel`:
   compact badges read the short one.

### Dark mode validation (2026-12-21)

The identity palette was re-run with `--mode dark --surface "#1B2533"`, and
again on the current panel `#141D2A`, where all six pass. On the first run only
purple failed, on contrast (2.38 to 1), and was lifted from `#833AB4` to
`#9B59D0` in `IDENTITY` and for Instagram. The six then pass every check.

Status colours in `lib/severity.ts`: good `#54CEA1`, warning `#EBC255`, bad
`#FFA0A0`. Against all six identity hues with `--pairs all` on `#141D2A`
every pair is at or above 15. A change between periods is still stated in
ink, never in the positive green.

### Known and accepted

Status against status, not against identity: green and red are 2.7 apart
under deuteranopia, and amber and red 14.3 in normal vision. Survivable only
because every badge carries a text label (rule 1). The accent is 11.4 from
status green; it is never a status and selected controls carry
`aria-current` or `aria-pressed`.

## Reporting pages: the analytics design system

Every reporting page is built from `components/analytics.tsx`, in four bands
and in this order:

1. **Summary**: `KpiGrid` of `KpiCard`. `primary` marks the figure the page
   counts by. A card's `sub` says what share or sample the figure is.
2. **Visualisation**: `AnalyticsGrid` (12 columns, stacks below `lg`) of
   `ChartPanel`s, complementary charts side by side. Each panel has a `note`
   that is always visible (scope, scale) and an `info` for the long version.
3. **Detail**: `CompactTable`, one row per record. Figures right aligned in
   tabular mono, text in the body face, secondary columns hidden on small
   screens, sideways scroll rather than squeezed figures.
4. **Controls**: administrative actions last, in the table rows or under it.
   Destructive actions are quiet (`DeleteLinkButton quiet`, `.quiet-danger`)
   until hovered or focused, with their confirmation and refusal unchanged.

Rules for the parts:

- `Legend` lists every series, zeros included. `CompositionDonut` keeps a
  fixed series order and a key row for a series at zero; use the older
  `Donut` only for rankings of shares.
- `StackedBars` puts records on one shared count scale and says so in the
  panel note. A record with nothing says so in words.
- Every mark has a native tooltip with its exact figure.
- Shares come from `share()` and are only ever of a stated total.
- No oversized panel per record: records belong in `CompactTable`.

The Short Links page (`app/admin/links/page.tsx`) is the reference
implementation. A click there is a click: person clicks are not visitors,
because nothing is deduplicated. Classification colours are
`CLICK_STATE_COLOR` in `lib/theme.ts`: an ordinal ice blue ramp for person,
uncertain and crawler, champagne gold for your tests.

## Charts

- Magnitude comes from bar length or arc size, never from colour. Identity
  comes from the label first and the hue second, so a chart still reads with
  the colour removed.
- A donut is only for a genuine part-to-whole question, capped at five slices
  with the rest folded into Other. Beyond that, arcs stop being comparable and
  a bar list is the honest form.
- **One axis per chart.** Two measures of different scale become two charts,
  stacked and sharing an x axis. Never a second y axis.
- No track or rail behind a bar. An unfilled rail encodes nothing while looking
  like it encodes something, and reads as a second series.
- Label the first, last and peak point on a trend. Never every point.
- Grid and axis recede. Data does not.

## Typography

No Cormorant Garamond. No Google Fonts: nothing is fetched from Google, at
build time or in the browser.

Three faces, each from `woff2` files in `app/fonts` (SIL Open Font License,
copied beside them), loaded with `next/font/local` in
`components/AppShell.tsx`, which frames the dashboard and the admin screens.
`system-ui` is the fallback while they load, and is still the font of the
login page. In code, use `FONT` and `MONO` from `lib/theme.ts`.

- **Space Grotesk** (`FONT.display`, `--font-display`): headings, the product
  name and headline KPI figures (`TITLE`, `FIGURE.hero` and `.standard`).
- **Inter** (`FONT.body`): navigation, controls and running text. The default.
- **IBM Plex Mono** (`FONT.mono`, `MONO`): technical figures, timestamps and
  percentages. Every `.tabular-nums`, `.num` and `dd` on the dashboard, and all
  chart text, is set in it by `app/globals.css`. A headline figure sets the
  display face inline, which wins.

- The dashboard's type is scoped to `.dash`. Body is 15px (`text-sm`), and
  dates, chips, freshness labels, notes and table headers are 13px
  (`text-xs`). Navigation is 13.5px.
- Nothing meant to be read is under 13px. The exceptions are small uppercase
  labels (`EYEBROW`, 11px), chart axis text, and glyphs in a fixed box.
- Table headers use `.table-head`: 13px sentence case that wraps inside its
  column.
- Weights: 400 for text, 500 for navigation, buttons, chips and large
  figures, 600 for small headings. Nothing is 700 or heavier.
- Figures use tabular numerals, so columns of numbers line up.

## No em dashes

Do not use em dashes in code, comments, or strings.

## Data facts that will bite you

These are not derivable from the code and have each caused a real failure.

- **There are two Neon databases.** Development is `ep-sweet-unit-aygqfu6j`
  (us-east-2) and is effectively empty. Production is `ep-small-mud-az5opu7m`
  (ap-southeast-1) and holds the real data. `vercel env pull` defaults to
  development, so a plain pull points you at the empty one. Use
  `--environment=production` for migrations and for any row count you intend to
  report, and say which database a number came from.
- **Use views, not reach.** Meta accepts `post_total_media_view_unique` for
  Facebook Page posts and returns 0 for every single one. Any cross-platform
  comparison built on reach shows Facebook as dead when it is not.
- **Meta retired impressions.** Instagram media created after 2024-07-02 report
  `views`. Facebook `post_impressions` became `post_media_view`.
- **Never discover the Page through `/me/accounts`.** It returns an empty array
  for this account because the Page sits inside a business portfolio. Address
  the Page directly by `META_PAGE_ID`.
- **A user token is not a Page token.** A user token reads Page fields and
  Instagram media fine, then fails `/{page-id}/posts` with OAuthException 190,
  subcode 2069032. Derive the Page token with
  `GET /<PAGE_ID>?fields=access_token`, or run `scripts/derive-page-token.mjs`.
- **`post_metrics` holds one snapshot per post per day.** Always read the
  latest snapshot per post. Never `SUM` across days, which looks correct while
  there is one snapshot and silently double counts from the second day onward.
- **GA4 revises recent days for up to 48 hours.** The sync re-reads a window and
  overwrites. Do not append yesterday once and trust it.
- **`utm_content` is `sessionManualAdContent`** in the GA4 Data API. Verified
  against the live property. `sessionAdContent` and `sessionContent` are both
  rejected. It carries the `/go/` slug, which is what joins a GA session to a
  link, a platform and a theme.
- **Manual audience rows are sacred.** `audience_snapshots` rows with
  `source = 'manual'` are the only record of the personal Facebook profile,
  which no API can read. Both sync upserts carry `WHERE source = 'api'`. Keep
  it that way.
- **Links with clicks cannot be deleted, on purpose.** `click_events.slug` is a
  foreign key to `links.slug` with no cascade rule. `deleteLink` counts the
  clicks first and refuses with the count rather than letting the constraint
  throw. Click history outlives the link. Do not add a cascade.
- **Count clicks from `human_clicks`, never from `click_events`.** Meta fetches
  every shared /go/ link with `facebookexternalhit` to build the preview, and
  those hits were 38 of the first 58 rows, which turned 13 real Instagram
  clicks into 35 and raised a false "traffic is not arriving" alert. Only
  `deleteLink` and the raw click log read the table, because the foreign key
  covers every row whatever its state.
- **A click has three states and a test flag, and the classifier lives in the
  database.** `classify_click(user_agent, referrer)` in migration 008 is the
  only place a click is judged, called by a BEFORE INSERT trigger and by the
  reclassify action. There is no copy in TypeScript. The previous design kept
  the list in `lib/bots.ts` and a second copy inlined in migration 005, and
  they drifted immediately. `human` needs positive evidence: an in-app browser
  token (`FBAN`, `FBAV`, `FB_IAB`, `FBCX`, `IABMV`, `Instagram <version>`), or
  an ordinary browser that did not arrive from a Meta domain. `crawler` is a
  self-declared agent, a missing user agent, or the exact pinned string
  `Chrome/74.0.3729.131`, which is Meta fetching while presenting as a browser.
  `uncertain` is a plain browser arriving from facebook.com or instagram.com,
  which Meta's own fetchers and a person on desktop web produce identically.
  Never classify on timing: same-second bursts are a hint, not evidence.
- **Not every crawler uses the word bot.** `Googlebot`, `AdsBot-Google` and
  `Storebot-Google` are caught by the generic `bot` token, but `GoogleOther`,
  `Google-InspectionTool`, `APIs-Google`, `FeedFetcher-Google` and
  `Mediapartners-Google` are not. A real `GoogleOther` hit on tt-bio-quiz on
  28 Sept 2026 presented as an ordinary Android Chrome string with the agent
  name in a trailing `(compatible; GoogleOther)` comment and no referrer, so it
  passed every check and would have counted as a person. Those tokens plus
  `vkShare`, `Iframely`, `Bytespider` and `YandexImages` are in the migration
  008 regex. When a new single click appears on a link that is not live
  anywhere, read its user agent before believing it.
- **Classification is derived, never authoritative.** The raw `user_agent` is
  the stored fact. `classification` and `rules_version` are recomputed from it,
  so a rule change rejudges history instead of splitting the totals into a
  before and an after. Migration 005 backfilled in place and silently rewrote
  the 16 Sept totals on 19 Sept. Both the Links page and the Click Log show the
  rules version date beside the figures so that can never happen unseen again.
- **`is_test` rows are Liz's own clicks and are excluded from every count.**
  Marked by browser cookie from the Click Log, not by row, because one test
  session is several clicks over several days from the same machine. The insert
  trigger carries the flag forward to later hits from a marked cookie. Six of
  the 21 clicks the dashboard once called people were hers.
- **A /go hit that misses the rewrite becomes a phantom GA4 page view.** The
  route lives in this repo but is reached through a rewrite in qylat-next's
  `next.config.ts`. When that rewrite does not match, the QYLAT site serves its
  own 404, which renders the normal layout and loads GA4, so the hit shows as a
  GA4 page view at the /go path with no click row and no error. That is what
  /go/fb-page-quiz did on 23 Aug 2026. The rewrite is `/go/:slug*` and the
  route is a catch-all so the two cannot disagree. Unknown slugs, malformed
  paths and failed inserts all land in `click_failures` and show on the Click
  Log. A failed insert never blocks the redirect and is never swallowed.
- **Count posts from `content_posts`, never from `posts`.** The Page `/posts`
  edge returns a row for every cover photo and profile picture change: no
  caption, a permalink carrying `substory_index=`, and 0 to 9 views. They were
  8 of the first 26 Facebook rows and dragged the Facebook median from 42 to
  24. `facebookPageUpdate` in `lib/meta.ts` stores Facebook's own reason in
  `posts.page_update`, the view excludes those rows, the overview lists them,
  and the admin posts screen shows them under Page updates. Nothing is
  deleted. The Page stories edge returned nothing while no Page Story
  existed; it is untested against a live one.
- **`page_follows` is a running total, not a daily gain.** The Page follower
  history once read it and stored 14, 14, 14 as three days of new followers, so
  a Page with 14 followers showed 90 new followers in a week and the
  overview's new follower tile read 108 when Instagram had gained about 10.
  Daily gains come from `page_daily_follows_unique`. Any figure that sums
  `audience_snapshots.new_followers` must name its platform in the query, not
  only in the label.
- **The server renders in UTC, the reader is in Chiang Mai.** Format every
  date and time through `shortDate` or `shortDateTime` in `lib/theme.ts`, which
  name `DASHBOARD_TZ`. A bare `toLocaleString` showed an 18:41 sync as 11:41 and
  dated a Reel published at 05:30 on the 15th as the 14th.
- **Instagram account insights are read one UTC day at a time.** Breakdowns
  such as followers against non-followers exist only on `metric_type=total_value`
  reads, which return one figure for the whole range, so a daily series is one
  request per day with `until = since + 86400`. An inclusive pair where `until`
  equals `since` returns an empty array, not an error, and so does the current
  incomplete day: the sync writes nothing for such a day rather than zeros.
  `total_interactions` by `follow_type` fails with Meta's "unknown error".
  **Reach is unique accounts within a day and must never be summed across
  days.** Views are additive. `page_impressions`, `page_impressions_unique`,
  `page_fans` and the `page_posts_impressions` family are refused as invalid
  now; the Page has no follower split at all.
- **Instagram `views` under-counts images and carousels against the app.**
  Checked side by side on 2026-09-19: reels matched (391 in the app, 391 from
  the API), but a 17 Sept image showed 430 in the app against 105 from the
  API, and a carousel 1,234 against 106, with API reach 49. The account level
  seven day totals agree with the per media figures, so the API is consistent
  with itself and does not expose the app's number for static posts. Any
  Instagram comparison across formats by views is biased against images and
  carousels; say so wherever it is shown, and prefer reach for that
  comparison. A cross posted carousel's insights screen in the app shows one
  combined Facebook plus Instagram figure (1,234 views, 53 reactions) that no
  API call returns either.
- **Instagram's insights screen adds the Facebook copy's views to a cross
  posted post, and the API does not.** Reconciled on 2026-10-12 for the
  carousel published 11 Oct ("What would you do if you sold everything and
  then couldn't go?"). The app showed 1,086 views, 47 likes and 15 comments.
  Meta's API returned 206 views, 15 likes and 0 comments for the Instagram
  media, read at 15:20 and again at 15:49 that day. The linked Facebook
  Profile copy, collected at 15:24, held 880 views, 32 reactions and 15
  comments. 206 + 880 = 1,086, 15 + 32 = 47 and 0 + 15 = 15: exact
  arithmetic, which is what is verified. The app's own per-account breakdown
  was not observed, so that the app adds exactly these two figures is
  inferred from the sums, not seen. The app's Viewers figure, 74, equals the
  API's Instagram reach, 74. The screen's note that its graph shows only
  Instagram views is about the graph and does not establish the scope of
  Viewers. So an Instagram figure shown by itself is labelled Instagram-only
  wherever the post is linked to a Facebook copy, with the combined views from
  `totalOf` in `lib/combined.ts` beside it. Views are the only figure
  combined. Likes, reactions, comments and interactions stay per account.
- **Instagram Stories live only on `/{ig-user-id}/stories`** and never
  appear in `/media`. The edge returns what is live right now, so the daily
  sync sees each story once, at whatever age it has then. Meta withholds
  every insight on media seen by too few people, code 10 "Not enough
  viewers", which the sync records as withheld rather than as a failure. Story
  views stay out of the platform median and the format alert, because one
  early snapshot is not comparable with a post measured at 72 hours.
- **Never compare cumulative views across posts of different age.** Views
  roughly double in the first 48 hours, so a post from yesterday against one
  from June measures age, not performance. Compare posts at the same age
  through `lib/cohort.ts`, which takes the latest snapshot at or before the
  target age and never a later one. Anything that shows lifetime totals for a
  window of posts must say "lifetime" in the label. The `?period=` window
  filters by `published_at` for post cohorts and by event timestamp for
  clicks, sessions and follower gains; the two are never mixed in one figure.
