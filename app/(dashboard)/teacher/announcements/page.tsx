import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AnnouncementsClient } from "@/components/dashboard/shared/announcements-client";

export const metadata = {
  title: "Class Announcements",
};

export default async function TeacherAnnouncementsPage() {
  const ctx = await requireRole(["teacher"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [{ data: ta }, { data: announcements }] = await Promise.all([
    supabase
      .from("teacher_assignments")
      .select("class_id, classes(id, name)")
      .eq("teacher_id", ctx.profile.id)
      .eq("institution_id", instId),
    supabase
      .from("announcements")
      .select("*, profiles(full_name)")
      .eq("institution_id", instId)
      .order("published_at", { ascending: false }),
  ]);

  const classMap = new Map<string, { id: string; name: string }>();
  for (const row of ta || []) {
    const cls = Array.isArray(row.classes) ? row.classes[0] : row.classes;
    if (cls) classMap.set(cls.id, cls);
  }

  const formatted = (announcements || []).map((a) => {
    const author = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
    return { ...a, authorName: author?.full_name };
  });

  return (
    <AnnouncementsClient
      announcements={formatted}
      departments={[]}
      classes={Array.from(classMap.values())}
      mode="teacher"
      currentUserId={ctx.profile.id}
    />
  );
}
