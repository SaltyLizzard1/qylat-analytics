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
  { label: 'Summary', items: [{ href: '/dashboard', label: 'Overview' }] },
  {
    label: 'Content',
    items: [
      { href: '/dashboard/recent', label: 'Recent' },
      { href: '/dashboard/leaderboard', label: 'Leaderboard' },
      { href: '/dashboard/content', label: 'Content' },
      { href: '/dashboard/formats', label: 'Formats' },
      { href: '/dashboard/themes', label: 'Themes' },
    ],
  },
  {
    label: 'Accounts',
    items: [
      { href: '/dashboard/platforms', label: 'Platforms' },
      { href: '/dashboard/audience', label: 'Audience' },
      { href: '/dashboard/growth', label: 'Growth' },
      { href: '/dashboard/profile', label: 'Profile' },
    ],
  },
  {
    label: 'Traffic',
    items: [
      { href: '/dashboard/ctas', label: 'CTAs' },
      { href: '/dashboard/funnel', label: 'Funnel' },
      { href: '/admin/links', label: 'Links' },
      { href: '/admin/clicks', label: 'Click Log' },
    ],
  },
  {
    label: 'Manage',
    items: [
      { href: '/admin/links/new', label: 'New Link' },
      { href: '/admin/posts', label: 'Posts' },
      { href: '/admin/sync', label: 'Sync' },
      { href: '/admin/audience', label: 'Audience entry' },
      { href: '/admin/youtube', label: 'YouTube' },
      { href: '/admin/inbox', label: 'I2P Inbox' },
    ],
  },
];

/**
 * Inter, from the two files in app/fonts. Nothing is fetched from Google,
 * at build time or in the browser: next/font/local only reads the files
 * here. `swap` shows the system font until it arrives.
 */
const inter = localFont({
  src: [
    { path: '../app/fonts/inter-latin-wght-normal.woff2', weight: '100 900', style: 'normal' },
    { path: '../app/fonts/inter-latin-ext-wght-normal.woff2', weight: '100 900', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-inter',
});

/** The frame shared by the dashboard and the admin screens. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const footer = (
    <>
      <Link
        href="/admin/sync"
        className="text-xs px-3 py-1.5 text-center"
        style={{ color: C.text, border: `1px solid ${C.border}`, borderRadius: RADIUS.md, textDecoration: 'none', fontWeight: 500 }}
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
    <div className={`${inter.variable} dash`} style={{ minHeight: '100vh', background: C.page, color: C.text }}>
      <Sidebar groups={NAV} footer={footer}>
        <main className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-6xl mx-auto">{children}</main>
      </Sidebar>
    </div>
  );
}
