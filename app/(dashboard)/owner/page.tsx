import { Building2, CheckCircle2, GraduationCap, Users } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { StatCard } from "@/components/shared/stat-card";
import { OwnerInstitutionsClient } from "@/components/dashboard/owner/owner-institutions-client";

export const metadata = {
  title: "Platform Owner Console",
};

export default async function OwnerDashboardPage() {
  await requireRole(["platform_owner"]);
  const admin = createAdminClient();

  const [{ data: institutions }, { data: profiles }] = await Promise.all([
    admin
      .from("institutions")
      .select("*")
      .order("created_at", { ascending: false }),
    admin.from("profiles").select("id, institution_id, role"),
  ]);

  const instList = institutions || [];
  const profList = profiles || [];

  const activeCount = instList.filter((i) => i.status === "active").length;
  const totalStudents = profList.filter((p) => p.role === "student").length;
  const totalTeachers = profList.filter((p) => p.role === "teacher").length;

  const countsByInst = new Map<string, { students: number; teachers: number }>();
  for (const p of profList) {
    if (!p.institution_id) continue;
    const entry = countsByInst.get(p.institution_id) || {
      students: 0,
      teachers: 0,
    };
    if (p.role === "student") entry.students += 1;
    if (p.role === "teacher") entry.teachers += 1;
    countsByInst.set(p.institution_id, entry);
  }

  const enriched = instList.map((inst) => ({
    ...inst,
    studentCount: countsByInst.get(inst.id)?.students ?? 0,
    teacherCount: countsByInst.get(inst.id)?.teachers ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Platform Overview
        </h1>
        <p className="text-sm text-[#64748B]">
          Manage registered institutions, inspect tenant activity, and control platform status.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Institutions"
          value={instList.length}
          icon={Building2}
          accent="blue"
        />
        <StatCard
          label="Active Institutions"
          value={activeCount}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Total Students"
          value={totalStudents}
          icon={GraduationCap}
          accent="orange"
        />
        <StatCard
          label="Total Teachers"
          value={totalTeachers}
          icon={Users}
          accent="slate"
        />
      </div>

      <OwnerInstitutionsClient initialInstitutions={enriched} />
    </div>
  );
}
