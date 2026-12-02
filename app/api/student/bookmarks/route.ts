import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const toggleSchema = z.object({
  studyMaterialId: z.string().uuid(),
});

export async function POST(request: Request) {
  const auth = await requireApiAuth(["student"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid material ID" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: material } = await supabase
    .from("study_materials")
    .select("id")
    .eq("id", parsed.data.studyMaterialId)
    .eq("institution_id", institutionId)
    .eq("is_published", true)
    .maybeSingle();

  if (!material) {
    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }

  const { data: existing } = await supabase
    .from("saved_resources")
    .select("id")
    .eq("user_id", profile.id)
    .eq("study_material_id", parsed.data.studyMaterialId)
    .maybeSingle();

  if (existing) {
    await supabase.from("saved_resources").delete().eq("id", existing.id);
    return NextResponse.json({ ok: true, saved: false });
  }

  const { error } = await supabase.from("saved_resources").insert({
    institution_id: institutionId,
    user_id: profile.id,
    study_material_id: parsed.data.studyMaterialId,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, saved: true });
}
