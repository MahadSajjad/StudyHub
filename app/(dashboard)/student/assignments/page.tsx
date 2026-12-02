import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentContextData } from "@/lib/student/queries";
import {
  StudentAssignmentsClient,
  type StudentAssignmentItem,
} from "@/components/dashboard/student/assignments-client";

export const metadata = {
  title: "My Assignments",
};

export default async function StudentAssignmentsPage() {
  const ctx = await requireRole(["student"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const { classIds } = await getStudentContextData(ctx.profile.id, instId);

  const [assignmentsRes, submissionsRes] = await Promise.all([
    classIds.length > 0
      ? supabase
          .from("assignments")
          .select("*, subjects(code, name)")
          .in("class_id", classIds)
          .order("due_date", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      .from("assignment_submissions")
      .select("*")
      .eq("student_id", ctx.profile.id),
  ]);

  const subByAssignment = new Map(
    (submissionsRes.data || []).map((s) => [s.assignment_id, s])
  );

  const items: StudentAssignmentItem[] = (assignmentsRes.data || []).map(
    (a) => {
      const subj = Array.isArray(a.subjects) ? a.subjects[0] : a.subjects;
      return {
        ...a,
        subjectCode: subj?.code || "Course",
        subjectName: subj?.name || "Subject",
        submission: subByAssignment.get(a.id) || null,
      };
    }
  );

  return <StudentAssignmentsClient assignments={items} />;
}
