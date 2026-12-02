import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import { examScheduleSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = examScheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("exam_schedules")
    .insert({
      institution_id: institutionId,
      created_by: profile.id,
      exam_title: input.examTitle,
      subject_id: input.subjectId,
      class_id: input.classId,
      exam_date: input.examDate,
      start_time: input.startTime,
      end_time: input.endTime,
      room: input.room,
      instructions: input.instructions || null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await createNotification({
    institutionId,
    createdBy: profile.id,
    type: "exam_schedule",
    title: `Examination Scheduled: ${input.examTitle}`,
    message: `Exam on ${input.examDate} (${input.startTime} - ${input.endTime}) in ${input.room}.`,
    linkUrl: "/student/calendar",
    targetScope: "class",
    classId: input.classId,
  });

  return NextResponse.json({ ok: true, data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing schedule id" }, { status: 400 });

  const supabase = await createClient();
  const { error } = await supabase
    .from("exam_schedules")
    .delete()
    .eq("id", id)
    .eq("institution_id", institutionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
