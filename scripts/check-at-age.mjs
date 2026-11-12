/**
 * Holds the SQL rule for "a post's figure at an age" against the plain code
 * version in lib/at-age.ts, on every feed post in the database. Read-only.
 *
 *   node scripts/check-at-age.mjs
 *
 * Reads DATABASE_URL from .env.production.local in the working directory, as
 * scripts/baselines.mjs does, and prints which database it read.
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import { neon } from '@neondatabase/serverless';

dotenv.config({ path: '.env.production.local', quiet: true });
const here = (f) => pathToFileURL(path.resolve(import.meta.dirname, '..', f)).href;
const { pickAtAge } = await import(here('lib/at-age.ts'));
const { ageTolerance } = await import(here('lib/status.ts'));

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set. Run from a folder holding .env.production.local.');
const sql = neon(url);
console.log(`database: ${new URL(url).hostname.split('.')[0]}`);

const AGE = 'EXTRACT(EPOCH FROM (m.recorded_at - p.published_at)) / 3600.0';
const readings = await sql(`
  SELECT m.post_id, ${AGE} AS age, m.views
  FROM post_metrics m JOIN content_posts p ON p.id = m.post_id
  WHERE p.published_at IS NOT NULL AND p.format IS DISTINCT FROM 'story'
`);
const byPost = new Map();
for (const r of readings) {
  if (!byPost.has(r.post_id)) byPost.set(r.post_id, []);
  byPost.get(r.post_id).push({ age: Number(r.age), views: r.views === null ? null : Number(r.views) });
}

let failed = 0;
for (const target of [24, 72, 168]) {
  const tol = ageTolerance(target);
  const chosen = await sql(`
    SELECT DISTINCT ON (m.post_id) m.post_id, ${AGE} AS age, m.views
    FROM post_metrics m JOIN content_posts p ON p.id = m.post_id
    WHERE p.published_at IS NOT NULL AND p.format IS DISTINCT FROM 'story'
      AND m.views IS NOT NULL
      AND ${AGE} >= ${target - tol} AND ${AGE} <= ${target + tol}
    ORDER BY m.post_id, ABS(${AGE} - ${target}), m.recorded_at
  `);
  const bySql = new Map(chosen.map((c) => [c.post_id, { age: Number(c.age), views: Number(c.views) }]));
  let agree = 0;
  for (const [post, list] of byPost) {
    const want = pickAtAge(list, target, tol);
    const got = bySql.get(post) ?? null;
    const same = (want === null && got === null) || (want && got && Math.abs(want.age - got.age) < 1e-6 && want.views === got.views);
    if (same) agree += 1;
    else {
      failed += 1;
      console.log(`  MISMATCH post ${post} at ${target}h: code ${JSON.stringify(want)}, sql ${JSON.stringify(got)}`);
    }
  }
  const ages = [...bySql.values()].map((v) => v.age);
  console.log(
    `${target}h, plus or minus ${tol}h: ${bySql.size} of ${byPost.size} posts have a reading, ` +
      `read between ${ages.length ? Math.min(...ages).toFixed(1) : '--'}h and ${ages.length ? Math.max(...ages).toFixed(1) : '--'}h. ` +
      `SQL and code agree on ${agree} of ${byPost.size}.`
  );
}
if (failed) {
  console.log(`\n${failed} mismatches`);
  process.exit(1);
}
console.log('\nSQL and code agree on every post');
