import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentContextData } from "@/lib/student/queries";
import { StudentProfileClient } from "@/components/dashboard/student/profile-client";

export const metadata = {
  title: "My Profile",
};

export default async function StudentProfilePage() {
  const ctx = await requireRole(["student"]);
  const supabase = await createClient();

  const [{ classRows }, deptRes] = await Promise.all([
    getStudentContextData(ctx.profile.id, ctx.profile.institution_id!),
    ctx.profile.department_id
      ? supabase
          .from("departments")
          .select("name")
          .eq("id", ctx.profile.department_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <StudentProfileClient
      profile={ctx.profile}
      institution={ctx.institution}
      departmentName={deptRes.data?.name || null}
      classNames={classRows.map((c) => c.name)}
    />
  );
}
