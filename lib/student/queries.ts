import { createClient } from "@/lib/supabase/server";

export interface StudentCourseEntry {
  classId: string;
  className: string;
  semester: string;
  section: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  creditHours: number;
  subjectDescription: string | null;
  teacherId: string;
  teacherName: string;
  teacherDesignation: string | null;
}

export async function getStudentContextData(
  studentId: string,
  institutionId: string
) {
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("student_enrollments")
    .select("class_id, classes(id, name, semester, section, department_id)")
    .eq("student_id", studentId)
    .eq("institution_id", institutionId)
    .eq("status", "active");

  const classRows = (enrollments || [])
    .map((e) => (Array.isArray(e.classes) ? e.classes[0] : e.classes))
    .filter(Boolean) as {
    id: string;
    name: string;
    semester: string;
    section: string;
    department_id: string;
  }[];

  const classIds = classRows.map((c) => c.id);
  const classMap = new Map(classRows.map((c) => [c.id, c]));

  let courses: StudentCourseEntry[] = [];
  if (classIds.length > 0) {
    const { data: taRows } = await supabase
      .from("teacher_assignments")
      .select(
        "class_id, subject_id, teacher_id, subjects(id, code, name, credit_hours, description), profiles(full_name, designation)"
      )
      .in("class_id", classIds)
      .eq("institution_id", institutionId);

    courses = (taRows || []).map((row) => {
      const cls = classMap.get(row.class_id);
      const subj = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
      const teacher = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      return {
        classId: row.class_id,
        className: cls?.name || "Class",
        semester: cls?.semester || "",
        section: cls?.section || "",
        subjectId: row.subject_id,
        subjectCode: subj?.code || "",
        subjectName: subj?.name || "Subject",
        creditHours: subj?.credit_hours || 3,
        subjectDescription: subj?.description || null,
        teacherId: row.teacher_id,
        teacherName: teacher?.full_name || "Faculty",
        teacherDesignation: teacher?.designation || null,
      };
    });
  }

  return { classRows, classIds, courses };
}
