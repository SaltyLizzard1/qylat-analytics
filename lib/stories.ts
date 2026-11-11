/**
 * The one definition of "not a story", for every query that counts, ranks or
 * benchmarks posts.
 *
 * Stories sit in `posts` beside feed posts, but a story is read while it is
 * live, at whatever age the sync catches it, and gets a fraction of a feed
 * post's views. Counted with posts, it lowered medians and made the same
 * figure differ from page to page: on 18 Oct 2026 the Recent page's 72 hour
 * median read 59 where the feed posts alone gave 116, and the Platforms page
 * said Instagram had 128 posts where the Overview said 96.
 *
 * `IS DISTINCT FROM` rather than `<>`, because Facebook Profile feed posts
 * carry a NULL format and `<>` would drop them.
 *
 * Kept as a function of the table alias so every query, prefixed or not,
 * shares this one string. Copies drift.
 */
export function notStory(alias: string | null = 'p'): string {
  return `${alias ? `${alias}.` : ''}format IS DISTINCT FROM 'story'`;
}
