import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { StudentsClient } from "@/components/dashboard/admin/students-client";

export const metadata = {
  title: "Student Management",
};

export default async function AdminStudentsPage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [{ data: students }, { data: departments }, { data: classes }, { data: enrollments }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("institution_id", instId)
        .eq("role", "student")
        .order("created_at", { ascending: false }),
      supabase
        .from("departments")
        .select("id, name, code")
        .eq("institution_id", instId)
        .order("name"),
      supabase
        .from("classes")
        .select("id, name, department_id, semester")
        .eq("institution_id", instId)
        .order("name"),
      supabase
        .from("student_enrollments")
        .select("id, student_id, class_id, status")
        .eq("institution_id", instId)
        .eq("status", "active"),
    ]);

  return (
    <StudentsClient
      initialStudents={students || []}
      departments={departments || []}
      classes={classes || []}
      enrollments={enrollments || []}
    />
  );
}
