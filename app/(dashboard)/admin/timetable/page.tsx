import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { TimetableClient } from "@/components/dashboard/admin/timetable-client";

export const metadata = {
  title: "Class Timetable",
};

export default async function AdminTimetablePage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [{ data: slots }, { data: classes }, { data: subjects }, { data: teachers }] =
    await Promise.all([
      supabase
        .from("class_timetables")
        .select("*")
        .eq("institution_id", instId)
        .order("day_of_week")
        .order("start_time"),
      supabase
        .from("classes")
        .select("id, name")
        .eq("institution_id", instId)
        .order("name"),
      supabase
        .from("subjects")
        .select("id, code, name")
        .eq("institution_id", instId)
        .order("code"),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("institution_id", instId)
        .eq("role", "teacher")
        .eq("status", "active")
        .order("full_name"),
    ]);

  return (
    <TimetableClient
      slots={slots || []}
      classes={classes || []}
      subjects={subjects || []}
      teachers={teachers || []}
    />
  );
}
