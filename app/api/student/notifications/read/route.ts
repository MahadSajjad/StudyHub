import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const readSchema = z.object({
  notificationId: z.string().uuid().optional(),
  notificationIds: z.array(z.string().uuid()).optional(),
  markAs: z.enum(["read", "unread"]).default("read"),
});

export async function POST(request: Request) {
  const auth = await requireApiAuth([
    "institution_admin",
    "teacher",
    "student",
  ]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = readSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notification payload" }, { status: 400 });
  }

  const ids = parsed.data.notificationIds?.length
    ? parsed.data.notificationIds
    : parsed.data.notificationId
      ? [parsed.data.notificationId]
      : [];

  if (ids.length === 0) {
    return NextResponse.json({ ok: true });
  }

  const supabase = await createClient();

  if (parsed.data.markAs === "unread") {
    const { error } = await supabase
      .from("notification_reads")
      .delete()
      .eq("user_id", profile.id)
      .in("notification_id", ids);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  const rows = ids.map((id) => ({
    institution_id: institutionId,
    notification_id: id,
    user_id: profile.id,
  }));

  const { error } = await supabase
    .from("notification_reads")
    .upsert(rows, { onConflict: "notification_id,user_id" });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
