'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { C, RADIUS } from '@/lib/theme';

export type NavItem = { href: string; label: string };
export type NavGroup = { label: string; items: NavItem[] };

/**
 * Every parameter that defines the selected window. A custom range lives in
 * `from` and `to`, not in `period`, and an earlier version carried only
 * `period` and `compare`, so a custom range vanished the moment a tab was
 * clicked. Kept as one list so a new period parameter has one place to go.
 */
const PERIOD_PARAMS = ['period', 'from', 'to', 'compare', 'platform'] as const;

const STORE = 'qylat.sidebar';

/**
 * Reads the query string and hands it up. On its own, inside Suspense, because
 * a statically rendered screen (the new link form) cannot read search params
 * while it is prerendered, and the whole sidebar should not wait for them.
 */
function QueryWatcher({ onChange }: { onChange: (q: string) => void }) {
  const params = useSearchParams();
  const q = params.toString();
  useEffect(() => onChange(q), [q, onChange]);
  return null;
}

type Saved = { collapsed: boolean; closed: string[] };

/**
 * The navigation, grouped by the question each page answers.
 *
 * On a wide screen it is a column beside the content that can be folded away
 * to give the charts the full width. On a narrow screen it is a drawer under a
 * top bar. Each group folds on its own. What is folded is remembered in this
 * browser only.
 *
 * The current page is marked by the accent bar, a raised fill and heavier
 * text, and also by aria-current, so it does not rest on colour alone.
 */
export function Sidebar({
  groups,
  footer,
  children,
}: {
  groups: NavGroup[];
  /** Controls pinned under the navigation: sync and sign out. */
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const params = new URLSearchParams(query);
  const [collapsed, setCollapsed] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const [drawer, setDrawer] = useState(false);

  // Read the saved state after mount, so the server and first client render agree.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Saved | null;
      if (saved) {
        setCollapsed(!!saved.collapsed);
        setClosed(Array.isArray(saved.closed) ? saved.closed : []);
      }
    } catch {
      /* A broken entry just means the default layout. */
    }
  }, []);

  const save = (next: Saved) => {
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* Private mode: the layout still works, it is just not remembered. */
    }
  };

  // Moving to another page closes the drawer.
  useEffect(() => setDrawer(false), [pathname]);

  /*
   * The selected period travels with you. Without this, changing the window on
   * Overview and then clicking Formats silently reverted to the default, which
   * is the single most confusing thing a period control can do.
   */
  const carry = (href: string) => {
    if (!href.startsWith('/dashboard')) return href;
    const q = new URLSearchParams();
    for (const key of PERIOD_PARAMS) {
      const value = params.get(key);
      if (value) q.set(key, value);
    }
    const s = q.toString();
    return s ? `${href}?${s}` : href;
  };

  // The longest matching href is the current page, so /admin/links/new does
  // not also light /admin/links.
  const all = groups.flatMap((g) => g.items);
  const current = all
    .filter((i) => (i.href === '/dashboard' ? pathname === '/dashboard' : pathname === i.href || pathname.startsWith(i.href + '/')))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const toggleGroup = (label: string) => {
    const next = closed.includes(label) ? closed.filter((l) => l !== label) : [...closed, label];
    setClosed(next);
    save({ collapsed, closed: next });
  };
  const toggleCollapsed = () => {
    setCollapsed(!collapsed);
    save({ collapsed: !collapsed, closed });
  };

  const brand = (
    <Link href={carry('/dashboard')} className="flex items-baseline gap-2" style={{ color: C.text, textDecoration: 'none' }}>
      <span style={{ fontWeight: 600, fontSize: '1.0625rem', letterSpacing: '0.04em' }}>QYLAT</span>
      <span className="uppercase" style={{ color: C.muted, fontSize: '0.75rem', letterSpacing: '0.14em', fontWeight: 500 }}>
        Analytics
      </span>
    </Link>
  );

  const nav = (
    <nav aria-label="Dashboard sections" className="flex flex-col gap-2.5">
      {groups.map((g) => {
        const open = !closed.includes(g.label) || g.items.some((i) => i.href === current);
        const id = `nav-${g.label.toLowerCase().replace(/[^a-z]+/g, '-')}`;
        return (
          <div key={g.label}>
            <button
              type="button"
              onClick={() => toggleGroup(g.label)}
              aria-expanded={open}
              aria-controls={id}
              className="w-full flex items-center justify-between px-2.5 py-0.5 uppercase"
              style={{ color: C.muted, fontSize: '0.75rem', letterSpacing: '0.1em', fontWeight: 600, background: 'transparent', cursor: 'pointer' }}
            >
              {g.label}
              <span aria-hidden style={{ fontSize: '0.6rem', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 120ms ease' }}>
                ▶
              </span>
            </button>
            {open && (
              <ul id={id} className="flex flex-col mt-0.5">
                {g.items.map((item) => {
                  const active = item.href === current;
                  return (
                    <li key={item.href}>
                      <Link
                        href={carry(item.href)}
                        aria-current={active ? 'page' : undefined}
                        className="shell-nav-link flex items-center text-sm px-2.5 py-1"
                        style={{
                          borderRadius: RADIUS.md,
                          textDecoration: 'none',
                          color: active ? C.text : C.muted,
                          background: active ? C.neutral : 'transparent',
                          boxShadow: active ? `inset 2px 0 0 ${C.accent}` : 'none',
                          fontWeight: active ? 600 : 500,
                          lineHeight: 1.4,
                        }}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  const iconButton = {
    color: C.muted,
    background: 'transparent',
    border: `1px solid ${C.border}`,
    borderRadius: RADIUS.md,
    cursor: 'pointer',
    lineHeight: 1,
  } as const;

  return (
    <div className="lg:flex" style={{ minHeight: '100vh' }}>
      <Suspense fallback={null}>
        <QueryWatcher onChange={setQuery} />
      </Suspense>
      {/* Narrow screens: a top bar and a drawer. */}
      <div
        className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-2.5"
        style={{ background: C.sidebar, borderBottom: `1px solid ${C.border}` }}
      >
        {brand}
        <button
          type="button"
          onClick={() => setDrawer(!drawer)}
          aria-expanded={drawer}
          aria-controls="nav-drawer"
          className="text-xs px-3 py-1.5"
          style={{ ...iconButton, color: C.text, fontWeight: 500 }}
        >
          {drawer ? 'Close' : 'Menu'}
        </button>
      </div>
      {drawer && (
        <div className="lg:hidden fixed inset-0 z-20" style={{ top: 53 }}>
          <button
            type="button"
            aria-label="Close the menu"
            onClick={() => setDrawer(false)}
            className="absolute inset-0"
            style={{ background: 'rgba(5, 8, 12, 0.6)', cursor: 'default' }}
          />
          <div
            id="nav-drawer"
            className="absolute left-0 top-0 bottom-0 overflow-y-auto px-3 py-4 flex flex-col gap-5"
            style={{ width: 'min(280px, 85vw)', background: C.sidebar, borderRight: `1px solid ${C.border}` }}
          >
            {nav}
            <div className="pt-3 flex flex-col gap-1.5" style={{ borderTop: `1px solid ${C.border}` }}>
              {footer}
            </div>
          </div>
        </div>
      )}

      {/* Wide screens: a column beside the content. */}
      {!collapsed && (
        <aside
          className="hidden lg:flex flex-col sticky top-0 h-screen flex-shrink-0"
          style={{ width: 232, background: C.sidebar, borderRight: `1px solid ${C.border}` }}
        >
          <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2.5">
            {brand}
            <button type="button" onClick={toggleCollapsed} aria-label="Hide the sidebar" title="Hide the sidebar" className="px-2 py-1 text-xs" style={iconButton}>
              «
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-2.5 pb-4 pt-1">{nav}</div>
          <div className="px-3 py-2.5 grid grid-cols-2 gap-1.5" style={{ borderTop: `1px solid ${C.border}` }}>
            {footer}
          </div>
        </aside>
      )}

      <div className="flex-1 min-w-0">
        {collapsed && (
          <div className="hidden lg:flex items-center gap-3 px-6 pt-4">
            <button type="button" onClick={toggleCollapsed} aria-label="Show the sidebar" title="Show the sidebar" className="px-2.5 py-1 text-xs" style={iconButton}>
              »
            </button>
            {brand}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
