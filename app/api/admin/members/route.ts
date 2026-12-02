import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAppUrl } from "@/lib/supabase/env";
import {
  createMemberSchema,
  updateMemberSchema,
} from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = createMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid form data" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createAdminClient();

  if (input.departmentId) {
    const { data: dept } = await admin
      .from("departments")
      .select("id")
      .eq("id", input.departmentId)
      .eq("institution_id", institutionId)
      .maybeSingle();
    if (!dept) {
      return NextResponse.json({ error: "Department not found in your institution" }, { status: 400 });
    }
  }

  if (input.classId) {
    const { data: cls } = await admin
      .from("classes")
      .select("id")
      .eq("id", input.classId)
      .eq("institution_id", institutionId)
      .maybeSingle();
    if (!cls) {
      return NextResponse.json({ error: "Class not found in your institution" }, { status: 400 });
    }
  }

  if (input.subjectId) {
    const { data: subj } = await admin
      .from("subjects")
      .select("id")
      .eq("id", input.subjectId)
      .eq("institution_id", institutionId)
      .maybeSingle();
    if (!subj) {
      return NextResponse.json({ error: "Subject not found in your institution" }, { status: 400 });
    }
  }

  let userId: string;
  let generatedPassword: string | null = null;

  if (input.provisioningMode === "invite") {
    const { data: invited, error: inviteErr } =
      await admin.auth.admin.inviteUserByEmail(input.email, {
        redirectTo: `${getAppUrl()}/auth/callback?next=/auth/set-password`,
        data: { full_name: input.fullName },
      });

    if (inviteErr || !invited.user) {
      return NextResponse.json(
        { error: inviteErr?.message || "Could not send user invitation." },
        { status: 400 }
      );
    }
    userId = invited.user.id;
  } else {
    const password =
      input.temporaryPassword && input.temporaryPassword.length >= 8
        ? input.temporaryPassword
        : `Sh#${Math.random().toString(36).slice(2, 8)}A9!`;

    const { data: created, error: createErr } =
      await admin.auth.admin.createUser({
        email: input.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: input.fullName },
      });

    if (createErr || !created.user) {
      return NextResponse.json(
        { error: createErr?.message || "Could not provision user account." },
        { status: 400 }
      );
    }
    userId = created.user.id;
    generatedPassword = password;
  }

  const { data: profile, error: profErr } = await admin
    .from("profiles")
    .insert({
      id: userId,
      institution_id: institutionId,
      role: input.role,
      full_name: input.fullName,
      email: input.email,
      phone: input.phone || null,
      department_id: input.departmentId || null,
      registration_number:
        input.role === "student" ? input.registrationNumber || null : null,
      roll_number: input.role === "student" ? input.rollNumber || null : null,
      semester: input.role === "student" ? input.semester || null : null,
      employee_id: input.role === "teacher" ? input.employeeId || null : null,
      designation: input.role === "teacher" ? input.designation || null : null,
      status: "active",
    })
    .select("*")
    .single();

  if (profErr || !profile) {
    // Roll back orphaned auth user on profile failure
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: profErr?.message || "Could not save member profile." },
      { status: 400 }
    );
  }

  if (input.role === "student" && input.classId) {
    await admin.from("student_enrollments").upsert(
      {
        institution_id: institutionId,
        student_id: userId,
        class_id: input.classId,
        status: "active",
      },
      { onConflict: "student_id,class_id" }
    );
  }

  if (input.role === "teacher" && input.classId && input.subjectId) {
    await admin.from("teacher_assignments").upsert(
      {
        institution_id: institutionId,
        teacher_id: userId,
        class_id: input.classId,
        subject_id: input.subjectId,
      },
      { onConflict: "institution_id,teacher_id,class_id,subject_id" }
    );
  }

  return NextResponse.json({
    ok: true,
    profile,
    provisioningMode: input.provisioningMode,
    temporaryPassword: generatedPassword,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = updateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation error" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createAdminClient();

  const { data: target } = await admin
    .from("profiles")
    .select("id, role, institution_id")
    .eq("id", input.id)
    .eq("institution_id", institutionId)
    .maybeSingle();

  if (!target || !["teacher", "student"].includes(target.role)) {
    return NextResponse.json(
      { error: "Member not found in your institution." },
      { status: 404 }
    );
  }

  const { data: updated, error: updateErr } = await admin
    .from("profiles")
    .update({
      full_name: input.fullName,
      phone: input.phone || null,
      department_id: input.departmentId || null,
      status: input.status,
      registration_number:
        target.role === "student" ? input.registrationNumber || null : null,
      roll_number: target.role === "student" ? input.rollNumber || null : null,
      semester: target.role === "student" ? input.semester || null : null,
      employee_id: target.role === "teacher" ? input.employeeId || null : null,
      designation: target.role === "teacher" ? input.designation || null : null,
    })
    .eq("id", input.id)
    .eq("institution_id", institutionId)
    .select("*")
    .single();

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }

  if (target.role === "student" && input.classId) {
    await admin.from("student_enrollments").upsert(
      {
        institution_id: institutionId,
        student_id: target.id,
        class_id: input.classId,
        status: "active",
      },
      { onConflict: "student_id,class_id" }
    );
  }

  return NextResponse.json({ ok: true, profile: updated });
}
