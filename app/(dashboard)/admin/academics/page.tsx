import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AcademicsClient } from "@/components/dashboard/admin/academics-client";

export const metadata = {
  title: "Academic Management",
};

export default async function AdminAcademicsPage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [
    departments,
    programs,
    classes,
    subjects,
    teachers,
    students,
    teacherAssignments,
    studentEnrollments,
  ] = await Promise.all([
    supabase
      .from("departments")
      .select("*")
      .eq("institution_id", instId)
      .order("name"),
    supabase
      .from("programs")
      .select("*")
      .eq("institution_id", instId)
      .order("name"),
    supabase
      .from("classes")
      .select("*")
      .eq("institution_id", instId)
      .order("name"),
    supabase
      .from("subjects")
      .select("*")
      .eq("institution_id", instId)
      .order("code"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("institution_id", instId)
      .eq("role", "teacher")
      .eq("status", "active")
      .order("full_name"),
    supabase
      .from("profiles")
      .select("id, full_name, roll_number, email")
      .eq("institution_id", instId)
      .eq("role", "student")
      .eq("status", "active")
      .order("full_name"),
    supabase
      .from("teacher_assignments")
      .select("*")
      .eq("institution_id", instId)
      .order("created_at", { ascending: false }),
    supabase
      .from("student_enrollments")
      .select("*")
      .eq("institution_id", instId)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <AcademicsClient
      departments={departments.data || []}
      programs={programs.data || []}
      classes={classes.data || []}
      subjects={subjects.data || []}
      teachers={teachers.data || []}
      students={students.data || []}
      teacherAssignments={teacherAssignments.data || []}
      studentEnrollments={studentEnrollments.data || []}
    />
  );
}
