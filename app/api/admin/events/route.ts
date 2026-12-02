import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import { getPublicBucketUrl, uploadStorageFile } from "@/lib/storage";
import { eventSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;

  const formData = await request.formData();
  const parsed = eventSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    eventDate: formData.get("eventDate"),
    endDate: formData.get("endDate") || "",
    location: formData.get("location"),
    audience: formData.get("audience"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const imageFile = formData.get("image");
  let imageUrl: string | null = null;

  if (imageFile instanceof File && imageFile.size > 0) {
    try {
      const uploaded = await uploadStorageFile({
        bucket: "event-images",
        institutionId,
        folderScope: "events",
        file: imageFile,
      });
      imageUrl = getPublicBucketUrl("event-images", uploaded.path);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Image upload failed" },
        { status: 400 }
      );
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .insert({
      institution_id: institutionId,
      created_by: profile.id,
      title: input.title,
      description: input.description,
      event_date: new Date(input.eventDate).toISOString(),
      end_date: input.endDate ? new Date(input.endDate).toISOString() : null,
      location: input.location,
      audience: input.audience,
      image_url: imageUrl,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await createNotification({
    institutionId,
    createdBy: profile.id,
    type: "event",
    title: `Upcoming Event: ${input.title}`,
    message: `${input.location} · Audience: ${input.audience}`,
    linkUrl: "/student/calendar",
    targetScope: "institution",
  });

  return NextResponse.json({ ok: true, data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(["institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing event id" }, { status: 400 });

  const supabase = await createClient();
  const { error } = await supabase
    .from("events")
    .delete()
    .eq("id", id)
    .eq("institution_id", institutionId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
