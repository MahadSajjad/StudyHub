import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ExamsClient } from "@/components/dashboard/admin/exams-client";

export const metadata = {
  title: "Examination Schedules",
};

export default async function AdminExamsPage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [{ data: exams }, { data: subjects }, { data: classes }] =
    await Promise.all([
      supabase
        .from("exam_schedules")
        .select("*")
        .eq("institution_id", instId)
        .order("exam_date", { ascending: true })
        .order("start_time", { ascending: true }),
      supabase
        .from("subjects")
        .select("id, code, name")
        .eq("institution_id", instId)
        .order("code"),
      supabase
        .from("classes")
        .select("id, name")
        .eq("institution_id", instId)
        .order("name"),
    ]);

  return (
    <ExamsClient
      exams={exams || []}
      subjects={subjects || []}
      classes={classes || []}
    />
  );
}
