import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { removeStorageFile, uploadStorageFile } from "@/lib/storage";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["student"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;
  const formData = await request.formData();

  const assignmentId = String(formData.get("assignmentId") || "");
  const notes = String(formData.get("notes") || "").trim();
  const file = formData.get("file");

  if (!assignmentId || !(file instanceof File) || file.size <= 0) {
    return NextResponse.json(
      { error: "Assignment ID and submission file are required." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: assignment } = await supabase
    .from("assignments")
    .select("id, class_id, institution_id")
    .eq("id", assignmentId)
    .eq("institution_id", institutionId)
    .maybeSingle();

  if (!assignment) {
    return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  }

  const { data: enrollment } = await supabase
    .from("student_enrollments")
    .select("id")
    .eq("student_id", profile.id)
    .eq("class_id", assignment.class_id)
    .eq("status", "active")
    .maybeSingle();

  if (!enrollment) {
    return NextResponse.json(
      { error: "You are not enrolled in this class." },
      { status: 403 }
    );
  }

  const { data: existingSub } = await supabase
    .from("assignment_submissions")
    .select("id, status, file_path")
    .eq("assignment_id", assignmentId)
    .eq("student_id", profile.id)
    .maybeSingle();

  if (existingSub?.status === "reviewed") {
    return NextResponse.json(
      { error: "Reviewed submissions cannot be overwritten." },
      { status: 400 }
    );
  }

  let uploaded: Awaited<ReturnType<typeof uploadStorageFile>>;
  try {
    uploaded = await uploadStorageFile({
      bucket: "student-submissions",
      institutionId,
      folderScope: `${assignmentId}/${profile.id}`,
      file,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "File upload failed" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("assignment_submissions")
    .upsert(
      {
        institution_id: institutionId,
        assignment_id: assignmentId,
        student_id: profile.id,
        notes: notes || null,
        file_path: uploaded.path,
        file_name: uploaded.fileName,
        file_size: uploaded.fileSize,
        mime_type: uploaded.mimeType,
        status: "submitted",
        submitted_at: new Date().toISOString(),
      },
      { onConflict: "assignment_id,student_id" }
    )
    .select("*")
    .single();

  if (error) {
    await removeStorageFile("student-submissions", uploaded.path);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (existingSub?.file_path && existingSub.file_path !== uploaded.path) {
    await removeStorageFile("student-submissions", existingSub.file_path);
  }

  return NextResponse.json({ ok: true, data });
}
