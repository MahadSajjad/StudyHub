import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AnnouncementsClient } from "@/components/dashboard/shared/announcements-client";

export const metadata = {
  title: "Announcements",
};

export default async function AdminAnnouncementsPage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [{ data: announcements }, { data: departments }, { data: classes }] =
    await Promise.all([
      supabase
        .from("announcements")
        .select("*, profiles(full_name)")
        .eq("institution_id", instId)
        .order("published_at", { ascending: false }),
      supabase
        .from("departments")
        .select("id, name")
        .eq("institution_id", instId)
        .order("name"),
      supabase
        .from("classes")
        .select("id, name")
        .eq("institution_id", instId)
        .order("name"),
    ]);

  const formatted = (announcements || []).map((a) => {
    const author = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
    return {
      ...a,
      authorName: author?.full_name,
    };
  });

  return (
    <AnnouncementsClient
      announcements={formatted}
      departments={departments || []}
      classes={classes || []}
      mode="admin"
      currentUserId={ctx.profile.id}
    />
  );
}
