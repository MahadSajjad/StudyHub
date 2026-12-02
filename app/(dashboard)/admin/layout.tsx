import { requireRole } from "@/lib/auth/session";
import { getUnreadNotificationCount } from "@/lib/auth/unread-count";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireRole(["institution_admin"]);
  const unread = await getUnreadNotificationCount(ctx.profile.id);

  return (
    <DashboardShell
      profile={ctx.profile}
      institution={ctx.institution}
      unreadNotifications={unread}
    >
      {children}
    </DashboardShell>
  );
}
