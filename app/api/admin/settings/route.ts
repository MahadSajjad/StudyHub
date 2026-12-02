import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getPublicBucketUrl, uploadStorageFile } from "@/lib/storage";
import { institutionSettingsSchema } from "@/lib/validations/schemas";

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  const formData = await request.formData();

  const parsed = institutionSettingsSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    officialEmail: formData.get("officialEmail"),
    contactPerson: formData.get("contactPerson"),
    phone: formData.get("phone"),
    city: formData.get("city"),
    address: formData.get("address") || "",
    website: formData.get("website") || "",
    description: formData.get("description") || "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const logoFile = formData.get("logo");
  let logoUrl: string | undefined;

  if (logoFile instanceof File && logoFile.size > 0) {
    try {
      const uploaded = await uploadStorageFile({
        bucket: "institution-logos",
        institutionId,
        folderScope: "branding",
        file: logoFile,
      });
      logoUrl = getPublicBucketUrl("institution-logos", uploaded.path);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Logo upload failed" },
        { status: 400 }
      );
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("institutions")
    .update({
      name: input.name,
      type: input.type,
      official_email: input.officialEmail,
      contact_person: input.contactPerson,
      phone: input.phone,
      city: input.city,
      address: input.address || null,
      website: input.website || null,
      description: input.description || null,
      ...(logoUrl ? { logo_url: logoUrl } : {}),
    })
    .eq("id", institutionId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, data });
}
