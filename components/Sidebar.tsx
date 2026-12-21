'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { C, FONT, RADIUS } from '@/lib/theme';
import { Icon } from '@/components/icons';

export type NavItem = { href: string; label: string; icon: string };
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
    <Link href={carry('/dashboard')} className="flex items-center gap-2" style={{ color: C.text, textDecoration: 'none' }}>
      <span
        aria-hidden
        className="inline-flex items-center justify-center"
        style={{ width: 22, height: 22, borderRadius: RADIUS.sm, border: `1px solid ${C.accent}`, color: C.accent, fontFamily: FONT.display, fontSize: '0.75rem', fontWeight: 600 }}
      >
        Q
      </span>
      <span style={{ fontFamily: FONT.display, fontWeight: 600, fontSize: '0.9375rem', letterSpacing: '0.06em' }}>QYLAT</span>
      <span style={{ color: C.muted, fontFamily: FONT.display, fontSize: '0.9375rem', fontWeight: 400 }}>Analytics</span>
    </Link>
  );

  /** One page link. In the rail only the icon shows; the label is its name. */
  const link = (item: NavItem, rail = false) => {
    const active = item.href === current;
    return (
      <Link
        href={carry(item.href)}
        aria-current={active ? 'page' : undefined}
        aria-label={rail ? item.label : undefined}
        title={rail ? item.label : undefined}
        className={`shell-nav-link flex items-center gap-2.5 ${rail ? 'justify-center px-0 py-2' : 'px-2.5 py-[5px]'}`}
        style={{
          borderRadius: RADIUS.md,
          textDecoration: 'none',
          color: active ? C.text : C.muted,
          background: active ? C.neutral : 'transparent',
          boxShadow: active ? `inset 2px 0 0 ${C.accent}` : 'none',
          fontWeight: active ? 500 : 400,
          fontSize: '0.84375rem',
          lineHeight: 1.35,
        }}
      >
        <span style={{ color: active ? C.accent : 'inherit', display: 'inline-flex' }}>
          <Icon name={item.icon} />
        </span>
        {!rail && item.label}
      </Link>
    );
  };

  const nav = (
    <nav aria-label="Dashboard sections" className="flex flex-col gap-3">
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
              style={{ color: C.muted, fontSize: '0.6875rem', letterSpacing: '0.1em', fontWeight: 500, background: 'transparent', cursor: 'pointer' }}
            >
              {g.label}
              <span aria-hidden style={{ display: 'inline-flex', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 120ms ease' }}>
                <Icon name="chevron" size={12} />
              </span>
            </button>
            {open && (
              <ul id={id} className="flex flex-col gap-px mt-1">
                {g.items.map((item) => (
                  <li key={item.href}>{link(item)}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  /** The collapsed sidebar: every page as an icon, groups split by a hairline. */
  const rail = (
    <nav aria-label="Dashboard sections" className="flex flex-col gap-1">
      {groups.map((g, i) => (
        <ul key={g.label} className="flex flex-col gap-px" style={{ borderTop: i ? `1px solid ${C.border}` : 'none', paddingTop: i ? 4 : 0 }}>
          {g.items.map((item) => (
            <li key={item.href}>{link(item, true)}</li>
          ))}
        </ul>
      ))}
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
        className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-2"
        style={{ background: C.sidebar, borderBottom: `1px solid ${C.border}` }}
      >
        {brand}
        <button
          type="button"
          onClick={() => setDrawer(!drawer)}
          aria-expanded={drawer}
          aria-controls="nav-drawer"
          className="text-xs px-2.5 py-1.5 inline-flex items-center gap-1.5"
          style={{ ...iconButton, color: C.text, fontWeight: 500 }}
        >
          <Icon name={drawer ? 'close' : 'menu'} size={14} />
          {drawer ? 'Close' : 'Menu'}
        </button>
      </div>
      {drawer && (
        <div className="lg:hidden fixed inset-0 z-20" style={{ top: 47 }}>
          <button
            type="button"
            aria-label="Close the menu"
            onClick={() => setDrawer(false)}
            className="absolute inset-0"
            style={{ background: 'rgba(4, 7, 12, 0.65)', cursor: 'default' }}
          />
          <div
            id="nav-drawer"
            className="absolute left-0 top-0 bottom-0 overflow-y-auto px-3 py-4 flex flex-col gap-5"
            style={{ width: 'min(280px, 85vw)', background: C.sidebar, borderRight: `1px solid ${C.border}` }}
          >
            {nav}
            <div className="pt-3 grid grid-cols-2 gap-1.5" style={{ borderTop: `1px solid ${C.border}` }}>
              {footer}
            </div>
          </div>
        </div>
      )}

      {/* Wide screens: a column beside the content, or a rail of icons. */}
      <aside
        className="hidden lg:flex flex-col sticky top-0 h-screen flex-shrink-0"
        style={{ width: collapsed ? 56 : 224, background: C.sidebar, borderRight: `1px solid ${C.border}` }}
      >
        <div className={`flex items-center gap-2 pt-4 pb-3 ${collapsed ? 'flex-col px-2' : 'justify-between px-4'}`}>
          {collapsed ? (
            <Link href={carry('/dashboard')} aria-label="QYLAT Analytics overview" title="QYLAT Analytics" style={{ textDecoration: 'none' }}>
              <span
                aria-hidden
                className="inline-flex items-center justify-center"
                style={{ width: 24, height: 24, borderRadius: RADIUS.sm, border: `1px solid ${C.accent}`, color: C.accent, fontFamily: FONT.display, fontSize: '0.8125rem', fontWeight: 600 }}
              >
                Q
              </span>
            </Link>
          ) : (
            brand
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}
            title={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}
            className="p-1"
            style={{ ...iconButton, border: 'none' }}
          >
            <Icon name={collapsed ? 'expand' : 'collapse'} size={14} />
          </button>
        </div>
        <div className={`flex-1 overflow-y-auto pb-4 pt-1 ${collapsed ? 'px-2' : 'px-2.5'}`}>{collapsed ? rail : nav}</div>
        {!collapsed && (
          <div className="px-3 py-2.5 grid grid-cols-2 gap-1.5" style={{ borderTop: `1px solid ${C.border}` }}>
            {footer}
          </div>
        )}
      </aside>

      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
