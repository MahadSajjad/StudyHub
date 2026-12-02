import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  classSchema,
  departmentSchema,
  programSchema,
  studentEnrollmentSchema,
  subjectSchema,
  teacherAssignmentSchema,
} from "@/lib/validations/schemas";

type ResourceType =
  | "department"
  | "program"
  | "class"
  | "subject"
  | "teacher_assignment"
  | "student_enrollment";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  let body: { resource?: ResourceType; payload?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const supabase = await createClient();
  const { resource, payload } = body;

  switch (resource) {
    case "department": {
      const parsed = departmentSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("departments")
        .insert({
          institution_id: institutionId,
          name: parsed.data.name,
          code: parsed.data.code,
          description: parsed.data.description || null,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    case "program": {
      const parsed = programSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("programs")
        .insert({
          institution_id: institutionId,
          department_id: parsed.data.departmentId,
          name: parsed.data.name,
          code: parsed.data.code,
          duration_semesters: parsed.data.durationSemesters,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    case "class": {
      const parsed = classSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("classes")
        .insert({
          institution_id: institutionId,
          department_id: parsed.data.departmentId,
          program_id: parsed.data.programId || null,
          name: parsed.data.name,
          semester: parsed.data.semester,
          section: parsed.data.section,
          academic_year: parsed.data.academicYear,
          is_active: parsed.data.isActive,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    case "subject": {
      const parsed = subjectSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("subjects")
        .insert({
          institution_id: institutionId,
          department_id: parsed.data.departmentId,
          code: parsed.data.code,
          name: parsed.data.name,
          credit_hours: parsed.data.creditHours,
          description: parsed.data.description || null,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    case "teacher_assignment": {
      const parsed = teacherAssignmentSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("teacher_assignments")
        .insert({
          institution_id: institutionId,
          teacher_id: parsed.data.teacherId,
          class_id: parsed.data.classId,
          subject_id: parsed.data.subjectId,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    case "student_enrollment": {
      const parsed = studentEnrollmentSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("student_enrollments")
        .insert({
          institution_id: institutionId,
          student_id: parsed.data.studentId,
          class_id: parsed.data.classId,
          status: "active",
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    default:
      return NextResponse.json({ error: "Unsupported academic resource" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const resource = searchParams.get("resource") as ResourceType | null;
  const id = searchParams.get("id");

  if (!resource || !id) {
    return NextResponse.json({ error: "Missing resource or id" }, { status: 400 });
  }

  const tableMap: Record<ResourceType, string> = {
    department: "departments",
    program: "programs",
    class: "classes",
    subject: "subjects",
    teacher_assignment: "teacher_assignments",
    student_enrollment: "student_enrollments",
  };

  const table = tableMap[resource];
  if (!table) {
    return NextResponse.json({ error: "Invalid resource type" }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id)
    .eq("institution_id", institutionId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
