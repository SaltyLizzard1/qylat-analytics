'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PERIOD_CHOICES, PERIOD_COOKIE, applyPeriod, type Period, type PeriodKind } from '@/lib/period';
import { C, CARD, EYEBROW, RADIUS, shortDateTime } from '@/lib/theme';

/**
 * The comparison window, in the URL.
 *
 * Writing to the query string rather than to local state is what makes a view
 * reproducible and shareable, and it is what lets every page read one period
 * instead of each keeping its own.
 *
 * Three ways to pick a window: rolling presets, calendar months, and a custom
 * date range. All three resolve in lib/period.ts, so this component only
 * writes parameters and never does date arithmetic of its own.
 *
 * The choices sit in one segmented track. The selected one is filled with ink,
 * and is also marked aria-pressed, so the state does not rest on the fill.
 * With `bare` the control draws no surface of its own, for use inside a
 * filter bar that already has one.
 */
export function PeriodPicker({
  period,
  bare = false,
  toolbar = false,
}: {
  period: Period;
  bare?: boolean;
  /**
   * Inside a toolbar FilterBar: the controls join the toolbar's single row
   * (see `order` below) and the window description runs under it as one
   * thin line, instead of the picker laying out its own block.
   */
  toolbar?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [customOpen, setCustomOpen] = useState(period.custom);
  const [from, setFrom] = useState(period.startDate);
  const [to, setTo] = useState(period.endDate);

  function push(next: Partial<Pick<Period, 'kind' | 'days' | 'compare' | 'startDate' | 'endDate'>>) {
    const q = new URLSearchParams(params.toString());
    applyPeriod(q, {
      kind: period.kind,
      days: period.days,
      compare: period.compare,
      startDate: period.startDate,
      endDate: period.endDate,
      ...next,
    });
    remember(q);
    router.push(`${pathname}?${q.toString()}`);
  }

  function applyCustom() {
    if (!from || !to) return;
    push({ kind: 'custom', startDate: from, endDate: to });
  }

  const calendar: { kind: PeriodKind; label: string }[] = [
    { kind: 'this-month', label: 'This month' },
    { kind: 'last-month', label: 'Last month' },
  ];
  const comparing = period.compare === 'previous';

  return (
    <div
      className={toolbar ? 'contents' : `flex flex-wrap items-center gap-x-3 gap-y-2 ${bare ? '' : 'px-4 py-3'}`}
      style={bare || toolbar ? undefined : CARD}
    >
      <span className="order-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <span style={EYEBROW}>Period</span>

      <div
        className="flex flex-wrap gap-px p-0.5"
        role="group"
        aria-label="Period"
        style={{ background: C.page, border: `1px solid ${C.border}`, borderRadius: RADIUS.md }}
      >
        {PERIOD_CHOICES.map((d) => (
          <Segment
            key={d}
            active={period.kind === 'rolling' && period.days === d}
            onClick={() => {
              setCustomOpen(false);
              push({ kind: 'rolling', days: d });
            }}
          >
            {d === 1 ? '24h' : `${d}d`}
          </Segment>
        ))}
        {calendar.map((c) => (
          <Segment
            key={c.kind}
            active={period.kind === c.kind}
            onClick={() => {
              setCustomOpen(false);
              push({ kind: c.kind });
            }}
          >
            {c.label}
          </Segment>
        ))}
        <Segment active={period.custom} onClick={() => setCustomOpen((v) => !v)}>
          Custom
        </Segment>
      </div>
      </span>

      {customOpen && (
        <span className="order-1 flex flex-wrap items-center gap-1.5">
          <DateInput value={from} onChange={setFrom} label="From" />
          <span className="text-xs" style={{ color: C.muted }}>
            to
          </span>
          <DateInput value={to} onChange={setTo} label="To" />
          <button
            type="button"
            onClick={applyCustom}
            className="text-xs px-3 py-1.5"
            style={{ background: C.ink, color: C.onInk, borderRadius: RADIUS.sm, fontWeight: 600, cursor: 'pointer' }}
          >
            Apply
          </button>
        </span>
      )}

      {/* The window is never implicit. */}
      <span className={`text-xs ${toolbar ? 'order-last basis-full pt-2' : ''}`} style={{ color: C.muted, borderTop: toolbar ? `1px solid ${C.border}` : undefined }}>
        <span style={{ color: C.text, fontWeight: 500 }}>{period.label}</span>
        {comparing ? ` against ${period.compareLabel}` : ', no comparison'}
        {period.kind === 'rolling' && (
          <>
            {' · rolling '}
            <span className="num">{period.days * 24} hours</span>
            {', from '}
            <span className="num">{shortDateTime(period.start)}</span>
          </>
        )}
      </span>

      <button
        type="button"
        onClick={() => push({ compare: comparing ? 'none' : 'previous' })}
        className={`text-xs pl-1 pr-2.5 py-1 ml-auto inline-flex items-center gap-2 ${toolbar ? 'order-3' : ''}`}
        style={{ background: 'transparent', border: `1px solid ${C.border}`, borderRadius: RADIUS.md, color: C.text, fontWeight: 500, cursor: 'pointer' }}
      >
        {/* A small switch. The words beside it name the action, as before. */}
        <span
          aria-hidden
          style={{
            width: 24,
            height: 14,
            borderRadius: RADIUS.pill,
            background: comparing ? C.accent : C.border,
            position: 'relative',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: 2,
              left: comparing ? 12 : 2,
              width: 10,
              height: 10,
              borderRadius: RADIUS.pill,
              background: comparing ? C.onInk : C.muted,
            }}
          />
        </span>
        {comparing ? 'Hide comparison' : 'Show comparison'}
      </button>
    </div>
  );
}

function Segment({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="text-xs px-2.5 py-1"
      style={{
        borderRadius: RADIUS.sm,
        background: active ? C.accentWash : 'transparent',
        color: active ? C.accent : C.muted,
        boxShadow: active ? `inset 0 0 0 1px rgba(114, 213, 239, 0.35)` : 'none',
        fontWeight: 500,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}

/**
 * Keeps the chosen period for a year, so the Overview can open on it when the
 * address names no period. Only the period is kept, never the account or
 * anything else, and an address that names a period always wins.
 */
function remember(q: URLSearchParams) {
  const kept = new URLSearchParams();
  for (const key of ['period', 'from', 'to', 'compare']) {
    const value = q.get(key);
    if (value) kept.set(key, value);
  }
  try {
    document.cookie = `${PERIOD_COOKIE}=${encodeURIComponent(kept.toString())}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // A browser that refuses cookies just opens on the default next time.
  }
}

/** Native date input. No library: the browser's own picker is enough and weighs nothing. */
function DateInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <input
      type="date"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: RADIUS.sm,
        color: C.text,
        fontSize: '0.875rem',
        padding: '0.25rem 0.5rem',
      }}
    />
  );
}
