import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { MaterialsClient } from "@/components/dashboard/teacher/materials-client";

export const metadata = {
  title: "Study Materials",
};

export default async function TeacherMaterialsPage() {
  const ctx = await requireRole(["teacher"]);
  const supabase = await createClient();

  const [{ data: assignments }, { data: materials }] = await Promise.all([
    supabase
      .from("teacher_assignments")
      .select("id, class_id, subject_id, classes(id, name), subjects(id, code, name)")
      .eq("teacher_id", ctx.profile.id)
      .eq("institution_id", ctx.profile.institution_id!),
    supabase
      .from("study_materials")
      .select("*")
      .eq("teacher_id", ctx.profile.id)
      .eq("institution_id", ctx.profile.institution_id!)
      .order("created_at", { ascending: false }),
  ]);

  const pairs = (assignments || []).map((a) => {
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

  return <MaterialsClient pairs={pairs} materials={materials || []} />;
}
