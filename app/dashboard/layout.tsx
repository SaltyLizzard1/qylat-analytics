import { AppShell } from '@/components/AppShell';

/** The dashboard sits in the shared frame: sidebar navigation beside the content. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
