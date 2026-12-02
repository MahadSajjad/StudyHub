import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { TeachersClient } from "@/components/dashboard/admin/teachers-client";

export const metadata = {
  title: "Teacher Management",
};

export default async function AdminTeachersPage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [
    { data: teachers },
    { data: departments },
    { data: classes },
    { data: subjects },
    { data: assignments },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("institution_id", instId)
      .eq("role", "teacher")
      .order("created_at", { ascending: false }),
    supabase
      .from("departments")
      .select("id, name, code")
      .eq("institution_id", instId)
      .order("name"),
    supabase
      .from("classes")
      .select("id, name")
      .eq("institution_id", instId)
      .order("name"),
    supabase
      .from("subjects")
      .select("id, name, code")
      .eq("institution_id", instId)
      .order("code"),
    supabase
      .from("teacher_assignments")
      .select("id, teacher_id, class_id, subject_id")
      .eq("institution_id", instId),
  ]);

  return (
    <TeachersClient
      initialTeachers={teachers || []}
      departments={departments || []}
      classes={classes || []}
      subjects={subjects || []}
      assignments={assignments || []}
    />
  );
}
