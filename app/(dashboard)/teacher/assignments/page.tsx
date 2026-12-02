import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AssignmentsClient } from "@/components/dashboard/teacher/assignments-client";

export const metadata = {
  title: "Assignments & Submissions",
};

export default async function TeacherAssignmentsPage() {
  const ctx = await requireRole(["teacher"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [{ data: ta }, { data: assignments }] = await Promise.all([
    supabase
      .from("teacher_assignments")
      .select("id, class_id, subject_id, classes(id, name), subjects(id, code, name)")
      .eq("teacher_id", ctx.profile.id)
      .eq("institution_id", instId),
    supabase
      .from("assignments")
      .select("*")
      .eq("teacher_id", ctx.profile.id)
      .eq("institution_id", instId)
      .order("due_date", { ascending: true }),
  ]);

  const assignmentIds = (assignments || []).map((a) => a.id);
  let submissions: {
    id: string;
    assignment_id: string;
    student_id: string;
    notes: string | null;
    file_path: string;
    file_name: string;
    status: "submitted" | "reviewed";
    marks: number | null;
    feedback: string | null;
    submitted_at: string;
    profiles:
      | { full_name: string; roll_number: string | null; email: string }
      | { full_name: string; roll_number: string | null; email: string }[]
      | null;
  }[] = [];

  if (assignmentIds.length > 0) {
    const { data } = await supabase
      .from("assignment_submissions")
      .select(
        "id, assignment_id, student_id, notes, file_path, file_name, status, marks, feedback, submitted_at, profiles!assignment_submissions_student_id_fkey(full_name, roll_number, email)"
      )
      .in("assignment_id", assignmentIds)
      .order("submitted_at", { ascending: false });
    submissions = data || [];
  }

  const pairs = (ta || []).map((a) => {
    const cls = Array.isArray(a.classes) ? a.classes[0] : a.classes;
    const subj = Array.isArray(a.subjects) ? a.subjects[0] : a.subjects;
    return {
      key: `${a.class_id}::${a.subject_id}`,
      classId: a.class_id,
      subjectId: a.subject_id,
      className: cls?.name || "Class",
      subjectCode: subj?.code || "",
      subjectName: subj?.name || "Subject",
    };
  });

  const normalizedSubs = submissions.map((s) => {
    const prof = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
    return {
      id: s.id,
      assignment_id: s.assignment_id,
      student_id: s.student_id,
      notes: s.notes,
      file_path: s.file_path,
      file_name: s.file_name,
      status: s.status,
      marks: s.marks,
      feedback: s.feedback,
      submitted_at: s.submitted_at,
      studentName: prof?.full_name || "Student",
      rollNumber: prof?.roll_number || null,
      studentEmail: prof?.email || "",
    };
  });

  return (
    <AssignmentsClient
      pairs={pairs}
      assignments={assignments || []}
      submissions={normalizedSubs}
    />
  );
}
