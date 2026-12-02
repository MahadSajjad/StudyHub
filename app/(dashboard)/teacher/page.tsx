import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  FileText,
  Megaphone,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { DAY_NAMES, formatDate, formatTime } from "@/lib/utils";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Teacher Overview",
};

export default async function TeacherDashboardPage() {
  const ctx = await requireRole(["teacher"]);
  const teacherId = ctx.profile.id;
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const [assignmentsRes, materialsRes, timetableRes, announcementsRes] =
    await Promise.all([
      supabase
        .from("teacher_assignments")
        .select("class_id, subject_id, classes(name), subjects(code, name)")
        .eq("teacher_id", teacherId)
        .eq("institution_id", instId),
      supabase
        .from("study_materials")
        .select("id", { count: "exact", head: true })
        .eq("teacher_id", teacherId)
        .eq("institution_id", instId),
      supabase
        .from("class_timetables")
        .select("id, day_of_week, start_time, end_time, classroom, classes(name), subjects(code, name)")
        .eq("teacher_id", teacherId)
        .eq("institution_id", instId)
        .order("day_of_week")
        .order("start_time")
        .limit(6),
      supabase
        .from("announcements")
        .select("id, title, category, published_at")
        .eq("institution_id", instId)
        .order("published_at", { ascending: false })
        .limit(5),
    ]);

  const taList = assignmentsRes.data || [];
  const uniqueClassIds = Array.from(new Set(taList.map((t) => t.class_id)));
  const uniqueSubjectIds = Array.from(new Set(taList.map((t) => t.subject_id)));

  let accessibleStudents = 0;
  if (uniqueClassIds.length > 0) {
    const { data: enrollments } = await supabase
      .from("student_enrollments")
      .select("student_id")
      .in("class_id", uniqueClassIds)
      .eq("status", "active");
    accessibleStudents = new Set((enrollments || []).map((e) => e.student_id)).size;
  }

  const lectures = timetableRes.data || [];
  const announcements = announcementsRes.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Welcome, {ctx.profile.full_name}
          </h1>
          <p className="text-sm text-[#64748B]">
            {ctx.profile.designation || "Faculty"} · Manage your classes, outlines, materials, and assignments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild size="sm">
            <Link href="/teacher/assignments">Review Assignments</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/teacher/materials">Upload Study Material</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Assigned Classes"
          value={uniqueClassIds.length}
          icon={Users}
          accent="blue"
        />
        <StatCard
          label="Assigned Subjects"
          value={uniqueSubjectIds.length}
          icon={BookOpen}
          accent="emerald"
        />
        <StatCard
          label="Accessible Students"
          value={accessibleStudents}
          icon={ClipboardList}
          accent="orange"
        />
        <StatCard
          label="Uploaded Resources"
          value={materialsRes.count ?? 0}
          icon={FileText}
          accent="slate"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#2563EB]" />
              Weekly Lecture Schedule
            </CardTitle>
            <Link
              href="/teacher/classes"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              My Classes <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {lectures.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4">
                No timetable lectures assigned yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {lectures.map((lec) => {
                  const subj = Array.isArray(lec.subjects)
                    ? lec.subjects[0]
                    : lec.subjects;
                  const cls = Array.isArray(lec.classes)
                    ? lec.classes[0]
                    : lec.classes;
                  return (
                    <div
                      key={lec.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#0F172A]">
                          {subj?.code} · {subj?.name}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {cls?.name} · {lec.classroom}
                        </p>
                      </div>
                      <div className="sm:text-right text-xs">
                        <Badge variant="outline">
                          {DAY_NAMES[lec.day_of_week]}
                        </Badge>
                        <p className="text-[#64748B] mt-1">
                          {formatTime(lec.start_time)} – {formatTime(lec.end_time)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#F97316]" />
              Recent Announcements
            </CardTitle>
            <Link
              href="/teacher/announcements"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              Post Update <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {announcements.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4">No announcements yet.</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                      <Badge variant="default" className="capitalize">
                        {a.category}
                      </Badge>
                      <span>{formatDate(a.published_at)}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-[#0F172A] line-clamp-1">
                      {a.title}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
