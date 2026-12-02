import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { removeStorageFile, uploadStorageFile } from "@/lib/storage";
import { courseOutlineSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;
  const formData = await request.formData();

  let objectives: unknown = [];
  let topics: unknown = [];
  try {
    objectives = JSON.parse(String(formData.get("learningObjectives") || "[]"));
    topics = JSON.parse(String(formData.get("weeklyTopics") || "[]"));
  } catch {
    return NextResponse.json({ error: "Invalid outline structure" }, { status: 400 });
  }

  const parsed = courseOutlineSchema.safeParse({
    subjectId: formData.get("subjectId"),
    classId: formData.get("classId"),
    courseTitle: formData.get("courseTitle"),
    description: formData.get("description") || "",
    learningObjectives: objectives,
    weeklyTopics: topics,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data: assigned } = await supabase
    .from("teacher_assignments")
    .select("id")
    .eq("teacher_id", profile.id)
    .eq("class_id", input.classId)
    .eq("subject_id", input.subjectId)
    .eq("institution_id", institutionId)
    .maybeSingle();

  if (!assigned) {
    return NextResponse.json(
      { error: "You are not assigned to this class and subject." },
      { status: 403 }
    );
  }

  const { data: existing } = await supabase
    .from("course_outlines")
    .select("id, file_path, file_name, file_size, mime_type")
    .eq("class_id", input.classId)
    .eq("subject_id", input.subjectId)
    .eq("institution_id", institutionId)
    .maybeSingle();

  const file = formData.get("file");
  let uploaded: Awaited<ReturnType<typeof uploadStorageFile>> | null = null;

  if (file instanceof File && file.size > 0) {
    try {
      uploaded = await uploadStorageFile({
        bucket: "course-outlines",
        institutionId,
        folderScope: input.subjectId,
        file,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "File upload failed" },
        { status: 400 }
      );
    }
  }

  const { data, error } = await supabase
    .from("course_outlines")
    .upsert(
      {
        institution_id: institutionId,
        subject_id: input.subjectId,
        class_id: input.classId,
        teacher_id: profile.id,
        course_title: input.courseTitle,
        description: input.description || null,
        learning_objectives: input.learningObjectives,
        weekly_topics: input.weeklyTopics,
        file_path: uploaded ? uploaded.path : (existing?.file_path ?? null),
        file_name: uploaded ? uploaded.fileName : (existing?.file_name ?? null),
        file_size: uploaded ? uploaded.fileSize : (existing?.file_size ?? null),
        mime_type: uploaded ? uploaded.mimeType : (existing?.mime_type ?? null),
      },
      { onConflict: "class_id,subject_id" }
    )
    .select("*")
    .single();

  if (error) {
    if (uploaded) await removeStorageFile("course-outlines", uploaded.path);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (uploaded && existing?.file_path) {
    await removeStorageFile("course-outlines", existing.file_path);
  }

  return NextResponse.json({ ok: true, data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing outline id" }, { status: 400 });

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("course_outlines")
    .select("file_path")
    .eq("id", id)
    .eq("teacher_id", profile.id)
    .eq("institution_id", institutionId)
    .maybeSingle();

  const { error } = await supabase
    .from("course_outlines")
    .delete()
    .eq("id", id)
    .eq("teacher_id", profile.id)
    .eq("institution_id", institutionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (existing?.file_path) {
    await removeStorageFile("course-outlines", existing.file_path);
  }

  return NextResponse.json({ ok: true });
}
