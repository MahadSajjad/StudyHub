import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { FeesClient } from "@/components/dashboard/admin/fees-client";

export const metadata = {
  title: "Fee Notifications",
};

export default async function AdminFeesPage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [{ data: notices }, { data: departments }, { data: classes }] =
    await Promise.all([
      supabase
        .from("fee_notices")
        .select("*")
        .eq("institution_id", instId)
        .order("due_date", { ascending: true }),
      supabase
        .from("departments")
        .select("id, name")
        .eq("institution_id", instId)
        .order("name"),
      supabase
        .from("classes")
        .select("id, name")
        .eq("institution_id", instId)
        .order("name"),
    ]);

  return (
    <FeesClient
      notices={notices || []}
      departments={departments || []}
      classes={classes || []}
    />
  );
}
