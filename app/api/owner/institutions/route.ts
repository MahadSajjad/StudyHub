import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

const statusSchema = z.object({
  institutionId: z.string().uuid(),
  status: z.enum(["active", "suspended"]),
});

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(["platform_owner"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid institution update" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("institutions")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.institutionId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, data });
}
