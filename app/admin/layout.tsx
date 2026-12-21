import { AppShell } from '@/components/AppShell';

/**
 * The admin screens share the dashboard's frame, so links, sync and the inbox
 * sit in the same sidebar as the analysis and nothing needs a second header.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
