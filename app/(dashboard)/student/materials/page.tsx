import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentContextData } from "@/lib/student/queries";
import {
  StudentMaterialsClient,
  type StudentMaterialItem,
} from "@/components/dashboard/student/materials-client";

export const metadata = {
  title: "Study Materials",
};

export default async function StudentMaterialsPage() {
  const ctx = await requireRole(["student"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const { classIds } = await getStudentContextData(ctx.profile.id, instId);

  const [materialsRes, savedRes] = await Promise.all([
    classIds.length > 0
      ? supabase
          .from("study_materials")
          .select("*, subjects(code, name), profiles(full_name)")
          .in("class_id", classIds)
          .eq("is_published", true)
          .order("published_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      .from("saved_resources")
      .select("study_material_id")
      .eq("user_id", ctx.profile.id),
  ]);

  const materials: StudentMaterialItem[] = (materialsRes.data || []).map(
    (m) => {
      const subj = Array.isArray(m.subjects) ? m.subjects[0] : m.subjects;
      const teacher = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      return {
        ...m,
        subjectCode: subj?.code || "Course",
        subjectName: subj?.name || "Subject",
        teacherName: teacher?.full_name || "Instructor",
      };
    }
  );

  const savedIds = (savedRes.data || []).map((s) => s.study_material_id);

  return <StudentMaterialsClient materials={materials} savedIds={savedIds} />;
}
