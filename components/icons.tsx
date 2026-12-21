/**
 * Line icons for the navigation: one 16px grid, a 1.5px stroke in the
 * current text colour, no fills. Drawn here rather than taken from a library,
 * so no dependency is added. Every icon is decorative: the label beside it
 * names the page, so each is hidden from assistive technology.
 */
const PATHS: Record<string, React.ReactNode> = {
  overview: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </>
  ),
  recent: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.5V8l2.5 1.5" />
    </>
  ),
  leaderboard: <path d="M3 13.5V9M8 13.5V3.5M13 13.5V6.5M2 13.5h12" />,
  content: (
    <>
      <rect x="2.5" y="2.5" width="7" height="7" rx="1" />
      <path d="M6.5 13.5h6a1 1 0 0 0 1-1v-6" />
    </>
  ),
  formats: (
    <>
      <rect x="2" y="3" width="12" height="10" rx="1" />
      <path d="M6.5 6.2v3.6L9.6 8z" />
    </>
  ),
  themes: (
    <>
      <path d="M2.5 8.6V3a.5.5 0 0 1 .5-.5h5.6l5 5-6 6z" />
      <circle cx="5.5" cy="5.5" r="1" />
    </>
  ),
  platforms: (
    <>
      <rect x="2" y="2.5" width="12" height="4" rx="1" />
      <rect x="2" y="9.5" width="12" height="4" rx="1" />
    </>
  ),
  audience: (
    <>
      <circle cx="6" cy="5.5" r="2.5" />
      <path d="M1.8 13.5a4.2 4.2 0 0 1 8.4 0M10.5 3.2a2.5 2.5 0 0 1 0 4.6M12 9.8a4.2 4.2 0 0 1 2.2 3.7" />
    </>
  ),
  growth: <path d="M2 12l4-4 3 3 5-6M10 5h4v4" />,
  profile: (
    <>
      <circle cx="8" cy="5.5" r="3" />
      <path d="M2.5 14a5.5 5.5 0 0 1 11 0" />
    </>
  ),
  ctas: (
    <>
      <circle cx="8" cy="8" r="6" />
      <circle cx="8" cy="8" r="3" />
      <circle cx="8" cy="8" r=".6" />
    </>
  ),
  funnel: <path d="M2 2.5h12L9.5 8v5l-3 1.5V8z" />,
  links: <path d="M6.8 9.2a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.8.8M9.2 6.8a3 3 0 0 0-4.2 0l-2 2A3 3 0 0 0 7.2 13l.8-.8" />,
  clicks: <path d="M3 4h10M3 8h10M3 12h6" />,
  'new-link': <path d="M8 3v10M3 8h10" />,
  posts: (
    <>
      <rect x="2.5" y="2" width="11" height="12" rx="1" />
      <path d="M5 5.5h6M5 8h6M5 10.5h3.5" />
    </>
  ),
  sync: <path d="M13.2 6A5.5 5.5 0 0 0 3 5M2.8 10a5.5 5.5 0 0 0 10.2 1M13.5 2.5V6H10M2.5 13.5V10H6" />,
  'audience-entry': (
    <>
      <path d="M2.5 13.5h3l7.3-7.3a1.4 1.4 0 0 0-2-2L3.5 11.5z" />
      <path d="M9.5 5.5l1 1" />
    </>
  ),
  youtube: (
    <>
      <rect x="1.8" y="3.5" width="12.4" height="9" rx="2" />
      <path d="M6.8 6.2v3.6L9.8 8z" />
    </>
  ),
  inbox: <path d="M2 9.5l1.8-6h8.4L14 9.5v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1zM2 9.5h3.5l1 1.5h3l1-1.5H14" />,
  collapse: <path d="M10 3.5L5.5 8l4.5 4.5" />,
  expand: <path d="M6 3.5L10.5 8 6 12.5" />,
  menu: <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />,
  close: <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />,
  chevron: <path d="M6 4l4 4-4 4" />,
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const path = PATHS[name];
  if (!path) return null;
  return (
    <svg
      aria-hidden
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      {path}
    </svg>
  );
}
