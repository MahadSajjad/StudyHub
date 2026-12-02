import { Users } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "My Classes",
};

export default async function TeacherClassesPage() {
  const ctx = await requireRole(["teacher"]);
  const supabase = await createClient();

  const { data: assignments } = await supabase
    .from("teacher_assignments")
    .select("id, class_id, subject_id, classes(id, name, semester, section, academic_year), subjects(id, code, name, credit_hours)")
    .eq("teacher_id", ctx.profile.id)
    .eq("institution_id", ctx.profile.institution_id!);

  const list = assignments || [];
  const classIds = Array.from(new Set(list.map((a) => a.class_id)));

  let enrollments: {
    class_id: string;
    profiles:
      | { id: string; full_name: string; email: string; roll_number: string | null; registration_number: string | null }
      | { id: string; full_name: string; email: string; roll_number: string | null; registration_number: string | null }[]
      | null;
  }[] = [];

  if (classIds.length > 0) {
    const { data } = await supabase
      .from("student_enrollments")
      .select("class_id, profiles!inner(id, full_name, email, roll_number, registration_number)")
      .in("class_id", classIds)
      .eq("status", "active");
    enrollments = data || [];
  }

  const studentsByClass = new Map<
    string,
    { id: string; full_name: string; email: string; roll_number: string | null; registration_number: string | null }[]
  >();

  for (const en of enrollments) {
    const prof = Array.isArray(en.profiles) ? en.profiles[0] : en.profiles;
    if (!prof) continue;
    const arr = studentsByClass.get(en.class_id) || [];
    arr.push(prof);
    studentsByClass.set(en.class_id, arr);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          My Assigned Classes
        </h1>
        <p className="text-sm text-[#64748B]">
          View your assigned subjects and enrolled student rosters.
        </p>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No classes assigned yet"
          description="Your institution administrator will assign your classes and subjects."
        />
      ) : (
        <div className="space-y-6">
          {list.map((item) => {
            const cls = Array.isArray(item.classes) ? item.classes[0] : item.classes;
            const subj = Array.isArray(item.subjects) ? item.subjects[0] : item.subjects;
            const roster = studentsByClass.get(item.class_id) || [];

            return (
              <Card key={item.id}>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">{subj?.code}</Badge>
                      <CardTitle>{subj?.name}</CardTitle>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">
                      {cls?.name} · {cls?.academic_year}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    {roster.length} Enrolled Students
                  </Badge>
                </CardHeader>
                <CardContent className="p-5">
                  {roster.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      No students enrolled in this class yet.
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Student Name</TableHead>
                          <TableHead>Roll Number</TableHead>
                          <TableHead>Registration No.</TableHead>
                          <TableHead>Email</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {roster.map((st) => (
                          <TableRow key={st.id}>
                            <TableCell className="font-medium">
                              {st.full_name}
                            </TableCell>
                            <TableCell className="text-xs">
                              {st.roll_number || "—"}
                            </TableCell>
                            <TableCell className="text-xs text-[#64748B]">
                              {st.registration_number || "—"}
                            </TableCell>
                            <TableCell className="text-xs text-[#64748B]">
                              {st.email}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
