import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { NotificationsClient } from "@/components/dashboard/student/notifications-client";

export const metadata = {
  title: "Notifications & Fee Notices",
};

export default async function StudentNotificationsPage() {
  const ctx = await requireRole(["student"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [{ data: notifications }, { data: reads }, { data: feeNotices }] =
    await Promise.all([
      supabase
        .from("notifications")
        .select("*")
        .eq("institution_id", instId)
        .order("created_at", { ascending: false })
        .limit(60),
      supabase
        .from("notification_reads")
        .select("notification_id")
        .eq("user_id", ctx.profile.id),
      supabase
        .from("fee_notices")
        .select("*")
        .eq("institution_id", instId)
        .order("due_date", { ascending: true }),
    ]);

  const readSet = new Set((reads || []).map((r) => r.notification_id));
  const enriched = (notifications || []).map((n) => ({
    ...n,
    isRead: readSet.has(n.id),
  }));

  return (
    <NotificationsClient
      notifications={enriched}
      feeNotices={feeNotices || []}
    />
  );
}
