import { requireRole } from "@/lib/auth/session";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireRole(["platform_owner"]);

  return (
    <DashboardShell
      profile={ctx.profile}
      institution={ctx.institution}
      unreadNotifications={0}
    >
      {children}
    </DashboardShell>
  );
}
