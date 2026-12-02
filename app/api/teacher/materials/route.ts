import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import { removeStorageFile, uploadStorageFile } from "@/lib/storage";
import { studyMaterialSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;
  const formData = await request.formData();

  const parsed = studyMaterialSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || "",
    subjectId: formData.get("subjectId"),
    classId: formData.get("classId"),
    category: formData.get("category"),
    externalUrl: formData.get("externalUrl") || "",
    isPublished: formData.get("isPublished") !== "false",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const file = formData.get("file");

  if (!(file instanceof File && file.size > 0) && !input.externalUrl) {
    return NextResponse.json(
      { error: "Attach a document or provide an external reference link." },
      { status: 400 }
    );
  }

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

  let uploaded: Awaited<ReturnType<typeof uploadStorageFile>> | null = null;
  if (file instanceof File && file.size > 0) {
    try {
      uploaded = await uploadStorageFile({
        bucket: "study-materials",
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
    .from("study_materials")
    .insert({
      institution_id: institutionId,
      subject_id: input.subjectId,
      class_id: input.classId,
      teacher_id: profile.id,
      title: input.title,
      description: input.description || null,
      category: input.category,
      file_path: uploaded?.path ?? null,
      file_name: uploaded?.fileName ?? null,
      file_size: uploaded?.fileSize ?? null,
      mime_type: uploaded?.mimeType ?? null,
      external_url: input.externalUrl || null,
      is_published: input.isPublished,
      published_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error) {
    if (uploaded) await removeStorageFile("study-materials", uploaded.path);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (input.isPublished) {
    await createNotification({
      institutionId,
      createdBy: profile.id,
      type: "study_material",
      title: `New Study Material: ${input.title}`,
      message: `${profile.full_name} uploaded new ${input.category.replace("_", " ")} resources.`,
      linkUrl: "/student/materials",
      targetScope: "class",
      classId: input.classId,
    });
  }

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

  const parsed = studyMaterialSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json(
      { error: "Valid material ID and fields are required" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("study_materials")
    .update({
      title: input.title,
      description: input.description || null,
      category: input.category,
      external_url: input.externalUrl || null,
      is_published: input.isPublished,
    })
    .eq("id", input.id!)
    .eq("teacher_id", profile.id)
    .eq("institution_id", institutionId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["teacher"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing material id" }, { status: 400 });

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("study_materials")
    .select("file_path")
    .eq("id", id)
    .eq("teacher_id", profile.id)
    .eq("institution_id", institutionId)
    .maybeSingle();

  const { error } = await supabase
    .from("study_materials")
    .delete()
    .eq("id", id)
    .eq("teacher_id", profile.id)
    .eq("institution_id", institutionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (existing?.file_path) {
    await removeStorageFile("study-materials", existing.file_path);
  }

  return NextResponse.json({ ok: true });
}
