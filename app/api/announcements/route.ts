import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import { announcementSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["institution_admin", "teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createClient();

  if (profile.role === "teacher") {
    if (input.targetScope !== "class" || !input.classId) {
      return NextResponse.json(
        { error: "Teachers can only publish announcements for their assigned classes." },
        { status: 403 }
      );
    }

    const { data: assigned } = await supabase
      .from("teacher_assignments")
      .select("id")
      .eq("teacher_id", profile.id)
      .eq("class_id", input.classId)
      .eq("institution_id", institutionId)
      .limit(1)
      .maybeSingle();

    if (!assigned) {
      return NextResponse.json(
        { error: "You are not assigned to the selected class." },
        { status: 403 }
      );
    }
  }

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      institution_id: institutionId,
      author_id: profile.id,
      title: input.title,
      content: input.content,
      category: input.category,
      target_scope: input.targetScope,
      department_id:
        input.targetScope === "department" ? input.departmentId || null : null,
      class_id: input.targetScope === "class" ? input.classId || null : null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await createNotification({
    institutionId,
    createdBy: profile.id,
    type: "announcement",
    title: `Announcement: ${input.title}`,
    message: input.content.slice(0, 160),
    linkUrl: "/student/notifications",
    targetScope: input.targetScope,
    departmentId: input.departmentId || null,
    classId: input.classId || null,
  });

  return NextResponse.json({ ok: true, data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["institution_admin", "teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing announcement id" }, { status: 400 });
  }

  const supabase = await createClient();
  let query = supabase
    .from("announcements")
    .delete()
    .eq("id", id)
    .eq("institution_id", institutionId);

  if (profile.role === "teacher") {
    query = query.eq("author_id", profile.id);
  }

  const { error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
