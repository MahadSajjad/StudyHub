import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import { removeStorageFile, uploadStorageFile } from "@/lib/storage";
import {
  assignmentSchema,
  reviewSubmissionSchema,
} from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;
  const formData = await request.formData();

  const parsed = assignmentSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    subjectId: formData.get("subjectId"),
    classId: formData.get("classId"),
    dueDate: formData.get("dueDate"),
    maxMarks: formData.get("maxMarks") || undefined,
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

  const file = formData.get("file");
  let uploaded: Awaited<ReturnType<typeof uploadStorageFile>> | null = null;
  if (file instanceof File && file.size > 0) {
    try {
      uploaded = await uploadStorageFile({
        bucket: "assignment-attachments",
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
    .from("assignments")
    .insert({
      institution_id: institutionId,
      subject_id: input.subjectId,
      class_id: input.classId,
      teacher_id: profile.id,
      title: input.title,
      description: input.description,
      due_date: new Date(input.dueDate).toISOString(),
      max_marks: input.maxMarks ?? null,
      file_path: uploaded?.path ?? null,
      file_name: uploaded?.fileName ?? null,
      file_size: uploaded?.fileSize ?? null,
      mime_type: uploaded?.mimeType ?? null,
    })
    .select("*")
    .single();

  if (error) {
    if (uploaded) await removeStorageFile("assignment-attachments", uploaded.path);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await createNotification({
    institutionId,
    createdBy: profile.id,
    type: "assignment",
    title: `New Assignment: ${input.title}`,
    message: `Due on ${new Date(input.dueDate).toLocaleDateString()}. View instructions and submit your work.`,
    linkUrl: "/student/assignments",
    targetScope: "class",
    classId: input.classId,
  });

  return NextResponse.json({ ok: true, data });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(["teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = reviewSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data: submission } = await supabase
    .from("assignment_submissions")
    .select("id, student_id, assignment_id, assignments!inner(title, teacher_id, class_id, subject_id)")
    .eq("id", input.submissionId)
    .eq("institution_id", institutionId)
    .maybeSingle();

  if (!submission) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  const assignmentInfo = Array.isArray(submission.assignments)
    ? submission.assignments[0]
    : submission.assignments;

  if (!assignmentInfo) {
    return NextResponse.json({ error: "Assignment metadata missing" }, { status: 404 });
  }

  const { data: assigned } = await supabase
    .from("teacher_assignments")
    .select("id")
    .eq("teacher_id", profile.id)
    .eq("class_id", assignmentInfo.class_id)
    .eq("subject_id", assignmentInfo.subject_id)
    .maybeSingle();

  if (!assigned && assignmentInfo.teacher_id !== profile.id) {
    return NextResponse.json(
      { error: "You do not have permission to review this submission." },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("assignment_submissions")
    .update({
      status: "reviewed",
      marks: input.marks ?? null,
      feedback: input.feedback || null,
      reviewed_by: profile.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", input.submissionId)
    .eq("institution_id", institutionId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await createNotification({
    institutionId,
    createdBy: profile.id,
    type: "assignment",
    title: `Assignment Reviewed: ${assignmentInfo.title}`,
    message:
      input.marks !== null && input.marks !== undefined
        ? `Your submission was reviewed (${input.marks} marks).`
        : "Your submission has been marked as reviewed.",
    linkUrl: "/student/assignments",
    targetScope: "user",
    targetUserId: submission.student_id,
  });

  return NextResponse.json({ ok: true, data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing assignment id" }, { status: 400 });

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("assignments")
    .select("file_path")
    .eq("id", id)
    .eq("teacher_id", profile.id)
    .eq("institution_id", institutionId)
    .maybeSingle();

  const { error } = await supabase
    .from("assignments")
    .delete()
    .eq("id", id)
    .eq("teacher_id", profile.id)
    .eq("institution_id", institutionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (existing?.file_path) {
    await removeStorageFile("assignment-attachments", existing.file_path);
  }

  return NextResponse.json({ ok: true });
}
