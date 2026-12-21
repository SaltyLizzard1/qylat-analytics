'use client';

import { useState } from 'react';
import { severityGood } from '@/lib/severity';
import { C } from '@/lib/theme';

export function CopyButton({
  text,
  label = 'Copy',
  compact = false,
}: {
  text: string;
  label?: string;
  /** A quiet, small button for a table row. `text` is still copied in full. */
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={copy}
      title={`Copy ${text}`}
      className={`text-xs rounded font-medium transition-colors flex-shrink-0 ${compact ? 'px-2 py-0.5' : 'px-3 py-1.5'}`}
      style={
        copied
          ? severityGood
          : compact
            ? { background: 'transparent', color: C.muted, border: `1px solid ${C.border}`, cursor: 'pointer' }
            : { background: C.neutral, color: C.text, border: `1px solid ${C.border}` }
      }
    >
      {copied ? 'Copied!' : label}
    </button>
  );
}
