import Link from 'next/link';
import localFont from 'next/font/local';
import { logout } from '@/app/login/actions';
import { Sidebar, type NavGroup } from '@/components/Sidebar';
import { C, RADIUS } from '@/lib/theme';

/**
 * Every screen, grouped by the question it answers. Nothing that was reachable
 * from the old header or the admin bar is missing: the old "Admin" button is
 * the Links entry and "Sync now" is the sync entry and the footer button.
 */
const NAV: NavGroup[] = [
  { label: 'Summary', items: [{ href: '/dashboard', label: 'Overview', icon: 'overview' }] },
  {
    label: 'Content',
    items: [
      { href: '/dashboard/recent', label: 'Recent', icon: 'recent' },
      { href: '/dashboard/leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
      { href: '/dashboard/content', label: 'Content', icon: 'content' },
      { href: '/dashboard/formats', label: 'Formats', icon: 'formats' },
      { href: '/dashboard/themes', label: 'Themes', icon: 'themes' },
    ],
  },
  {
    label: 'Accounts',
    items: [
      { href: '/dashboard/platforms', label: 'Platforms', icon: 'platforms' },
      { href: '/dashboard/audience', label: 'Audience', icon: 'audience' },
      { href: '/dashboard/growth', label: 'Growth', icon: 'growth' },
      { href: '/dashboard/profile', label: 'Profile', icon: 'profile' },
    ],
  },
  {
    label: 'Traffic',
    items: [
      { href: '/dashboard/ctas', label: 'CTAs', icon: 'ctas' },
      { href: '/dashboard/funnel', label: 'Funnel', icon: 'funnel' },
      { href: '/admin/links', label: 'Links', icon: 'links' },
      { href: '/admin/clicks', label: 'Click Log', icon: 'clicks' },
    ],
  },
  {
    label: 'Manage',
    items: [
      { href: '/admin/links/new', label: 'New Link', icon: 'new-link' },
      { href: '/admin/posts', label: 'Posts', icon: 'posts' },
      { href: '/admin/sync', label: 'Sync', icon: 'sync' },
      { href: '/admin/audience', label: 'Audience entry', icon: 'audience-entry' },
      { href: '/admin/youtube', label: 'YouTube', icon: 'youtube' },
      { href: '/admin/inbox', label: 'I2P Inbox', icon: 'inbox' },
    ],
  },
];

/*
 * Three faces, each from its own files in app/fonts. Nothing is fetched from
 * Google, at build time or in the browser: next/font/local only reads the
 * files here. `swap` shows the fallback until a face arrives.
 */
const inter = localFont({
  src: [
    { path: '../app/fonts/inter-latin-wght-normal.woff2', weight: '100 900', style: 'normal' },
    { path: '../app/fonts/inter-latin-ext-wght-normal.woff2', weight: '100 900', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-inter',
});

const display = localFont({
  src: [
    { path: '../app/fonts/space-grotesk-latin-wght-normal.woff2', weight: '300 700', style: 'normal' },
    { path: '../app/fonts/space-grotesk-latin-ext-wght-normal.woff2', weight: '300 700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-display',
});

const mono = localFont({
  src: [
    { path: '../app/fonts/ibm-plex-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../app/fonts/ibm-plex-mono-latin-500-normal.woff2', weight: '500', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-mono',
});

/**
 * Set QYLAT_DEMO_DATA=1 on a preview that reads the synthetic demo database,
 * and every screen says so, in the sidebar and above the content. Unset in
 * production, where nothing is shown. It exists so a portfolio capture can
 * never be mistaken for real figures.
 */
const DEMO = process.env.QYLAT_DEMO_DATA === '1';

/** The frame shared by the dashboard and the admin screens. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const footer = (
    <>
      <Link
        href="/admin/sync"
        className="text-xs px-3 py-1.5 text-center"
        style={{ color: C.text, border: `1px solid ${C.border}`, borderRadius: RADIUS.md, textDecoration: 'none', fontWeight: 500 }}
        title="Open the sync screen"
      >
        Sync now
      </Link>
      <form action={logout}>
        <button
          type="submit"
          className="w-full text-xs px-3 py-1.5"
          style={{ background: 'transparent', color: C.muted, borderRadius: RADIUS.md, cursor: 'pointer', fontWeight: 500 }}
        >
          Sign out
        </button>
      </form>
    </>
  );

  return (
    <div className={`${inter.variable} ${display.variable} ${mono.variable} dash`} style={{ minHeight: '100vh', background: C.page, color: C.text }}>
      <Sidebar groups={NAV} footer={footer}>
        {DEMO && (
          <div
            role="note"
            className="flex flex-wrap items-center justify-center gap-x-2 px-4 py-1.5 text-xs"
            style={{ borderBottom: `1px solid ${C.border}`, color: C.muted, background: C.sidebar }}
          >
            <span className="uppercase" style={{ color: C.accent, fontWeight: 600, letterSpacing: '0.1em', fontSize: '0.6875rem' }}>
              Demo data
            </span>
            Synthetic figures from a local database, not real QYLAT results
          </div>
        )}
        <main className="px-4 sm:px-6 lg:px-8 py-5 lg:py-7 max-w-[1200px] mx-auto">{children}</main>
      </Sidebar>
    </div>
  );
}
