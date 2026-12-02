import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  StudentMaterialsClient,
  type StudentMaterialItem,
} from "@/components/dashboard/student/materials-client";

export const metadata = {
  title: "Saved Resources",
};

export default async function StudentSavedResourcesPage() {
  const ctx = await requireRole(["student"]);
  const supabase = await createClient();

  const { data: saved } = await supabase
    .from("saved_resources")
    .select(
      "study_material_id, study_materials!inner(*, subjects(code, name), profiles(full_name))"
    )
    .eq("user_id", ctx.profile.id)
    .order("created_at", { ascending: false });

  const materials: StudentMaterialItem[] = (saved || [])
    .map((row) => {
      const m = Array.isArray(row.study_materials)
        ? row.study_materials[0]
        : row.study_materials;
      if (!m) return null;
      const subj = Array.isArray(m.subjects) ? m.subjects[0] : m.subjects;
      const teacher = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      return {
        ...m,
        subjectCode: subj?.code || "Course",
        subjectName: subj?.name || "Subject",
        teacherName: teacher?.full_name || "Instructor",
      };
    })
    .filter(Boolean) as StudentMaterialItem[];

  return (
    <StudentMaterialsClient
      materials={materials}
      savedIds={materials.map((m) => m.id)}
      savedOnlyTitle
    />
  );
}
