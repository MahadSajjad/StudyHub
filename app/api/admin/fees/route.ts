import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import { removeStorageFile, uploadStorageFile } from "@/lib/storage";
import { formatPKR } from "@/lib/utils";
import { feeNoticeSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;

  const formData = await request.formData();
  const raw = {
    title: formData.get("title"),
    amountPkr: formData.get("amountPkr"),
    dueDate: formData.get("dueDate"),
    paymentInstructions: formData.get("paymentInstructions"),
    targetScope: formData.get("targetScope"),
    departmentId: formData.get("departmentId") || "",
    classId: formData.get("classId") || "",
    notes: formData.get("notes") || "",
  };

  const parsed = feeNoticeSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const file = formData.get("file");
  let uploaded: Awaited<ReturnType<typeof uploadStorageFile>> | null = null;

  if (file instanceof File && file.size > 0) {
    try {
      uploaded = await uploadStorageFile({
        bucket: "fee-attachments",
        institutionId,
        folderScope: "notices",
        file,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "File upload failed" },
        { status: 400 }
      );
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fee_notices")
    .insert({
      institution_id: institutionId,
      created_by: profile.id,
      title: input.title,
      amount_pkr: input.amountPkr,
      due_date: input.dueDate,
      payment_instructions: input.paymentInstructions,
      target_scope: input.targetScope,
      department_id:
        input.targetScope === "department" ? input.departmentId || null : null,
      class_id: input.targetScope === "class" ? input.classId || null : null,
      notes: input.notes || null,
      file_path: uploaded?.path ?? null,
      file_name: uploaded?.fileName ?? null,
      file_size: uploaded?.fileSize ?? null,
      mime_type: uploaded?.mimeType ?? null,
    })
    .select("*")
    .single();

  if (error) {
    if (uploaded) await removeStorageFile("fee-attachments", uploaded.path);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await createNotification({
    institutionId,
    createdBy: profile.id,
    type: "fee_notice",
    title: `Fee Notice: ${input.title} (${formatPKR(input.amountPkr)})`,
    message: `Due by ${input.dueDate}. ${input.paymentInstructions.slice(0, 120)}`,
    linkUrl: "/student/notifications",
    targetScope: input.targetScope,
    departmentId: input.departmentId || null,
    classId: input.classId || null,
  });

  return NextResponse.json({ ok: true, data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing fee notice id" }, { status: 400 });

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("fee_notices")
    .select("file_path")
    .eq("id", id)
    .eq("institution_id", institutionId)
    .maybeSingle();

  const { error } = await supabase
    .from("fee_notices")
    .delete()
    .eq("id", id)
    .eq("institution_id", institutionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (existing?.file_path) {
    await removeStorageFile("fee-attachments", existing.file_path);
  }

  return NextResponse.json({ ok: true });
}
