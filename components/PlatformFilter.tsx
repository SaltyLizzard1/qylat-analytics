'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { C, EYEBROW, RADIUS, platformColor } from '@/lib/theme';

/**
 * Which account the page shows. Sits beside the period control at the top, and
 * like it lives in the URL, so a filtered view can be bookmarked and survives
 * a click into a detail and back.
 *
 * The three accounts are named in full. "Facebook" alone would hide that the
 * Page and the personal profile are different audiences read in different ways.
 *
 * The selected account is filled with ink and marked aria-current. Each
 * account keeps its identity dot in both states, so the dot always means
 * which account and the fill always means selected.
 */
const CHOICES = [
  { value: 'all', label: 'All accounts' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook Page' },
  { value: 'facebook-personal', label: 'Facebook Profile' },
  { value: 'youtube', label: 'YouTube' },
] as const;

/** `platforms` names the accounts to offer. Without it, the three that always have data. */
export function PlatformFilter({
  current,
  platforms,
  toolbar = false,
}: {
  current: string;
  platforms?: readonly string[];
  /** Inside a toolbar FilterBar: sits second in its row. */
  toolbar?: boolean;
}) {
  const offered = CHOICES.filter((c) => c.value === 'all' || (platforms ? platforms.includes(c.value) : c.value !== 'youtube'));
  const pathname = usePathname();
  const params = useSearchParams();

  const hrefFor = (value: string) => {
    const q = new URLSearchParams(params.toString());
    if (value === 'all') q.delete('platform');
    else q.set('platform', value);
    const s = q.toString();
    return s ? `${pathname}?${s}` : pathname;
  };

  return (
    <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${toolbar ? 'order-2' : ''}`}>
      <span style={EYEBROW}>Account</span>
      <div
        className="flex flex-wrap gap-px p-0.5"
        role="group"
        aria-label="Account"
        style={{ background: C.page, border: `1px solid ${C.border}`, borderRadius: RADIUS.md }}
      >
        {offered.map((c) => {
          const active = current === c.value;
          return (
            <Link
              key={c.value}
              href={hrefFor(c.value)}
              aria-current={active ? 'true' : undefined}
              className="text-xs px-2.5 py-1 inline-flex items-center gap-1.5"
              style={{
                borderRadius: RADIUS.sm,
                background: active ? C.accentWash : 'transparent',
                color: active ? C.accent : C.muted,
                boxShadow: active ? `inset 0 0 0 1px rgba(114, 213, 239, 0.35)` : 'none',
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              {c.value !== 'all' && (
                <span
                  aria-hidden
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: RADIUS.pill,
                    background: platformColor(c.value),
                  }}
                />
              )}
              {c.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
