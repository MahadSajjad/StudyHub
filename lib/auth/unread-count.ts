import { createClient } from "@/lib/supabase/server";

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  try {
    const supabase = await createClient();
    const [{ data: notifs }, { data: reads }] = await Promise.all([
      supabase.from("notifications").select("id"),
      supabase
        .from("notification_reads")
        .select("notification_id")
        .eq("user_id", userId),
    ]);

    if (!notifs?.length) return 0;
    const readSet = new Set((reads || []).map((r) => r.notification_id));
    return notifs.filter((n) => !readSet.has(n.id)).length;
  } catch {
    return 0;
  }
}
