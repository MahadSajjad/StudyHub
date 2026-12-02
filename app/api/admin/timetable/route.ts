import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { timetableSchema } from "@/lib/validations/schemas";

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

  const parsed = timetableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("class_timetables")
    .insert({
      institution_id: institutionId,
      class_id: input.classId,
      subject_id: input.subjectId,
      teacher_id: input.teacherId,
      day_of_week: input.dayOfWeek,
      start_time: input.startTime,
      end_time: input.endTime,
      classroom: input.classroom,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing timetable id" }, { status: 400 });

  const supabase = await createClient();
  const { error } = await supabase
    .from("class_timetables")
    .delete()
    .eq("id", id)
    .eq("institution_id", institutionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
