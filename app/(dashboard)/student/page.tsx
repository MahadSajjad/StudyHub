import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Megaphone,
  Receipt,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentContextData } from "@/lib/student/queries";
import {
  DAY_NAMES,
  formatDate,
  formatDateTime,
  formatPKR,
  formatTime,
  MATERIAL_CATEGORY_LABELS,
} from "@/lib/utils";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Student Overview",
};

export default async function StudentDashboardPage() {
  const ctx = await requireRole(["student"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const { classRows, classIds, courses } = await getStudentContextData(
    ctx.profile.id,
    instId
  );

  // Convert JS getDay() (0=Sun..6=Sat) to ISO 1=Mon..7=Sun
  const jsDay = new Date().getDay();
  const todayIsoDay = jsDay === 0 ? 7 : jsDay;
  const todayStr = new Date().toISOString().slice(0, 10);

  const [
    timetableRes,
    examsRes,
    assignmentsRes,
    submissionsRes,
    materialsRes,
    feesRes,
    eventsRes,
    announcementsRes,
  ] = await Promise.all([
    classIds.length > 0
      ? supabase
          .from("class_timetables")
          .select("*, subjects(code, name), profiles(full_name)")
          .in("class_id", classIds)
          .eq("day_of_week", todayIsoDay)
          .order("start_time")
      : Promise.resolve({ data: [] }),
    classIds.length > 0
      ? supabase
          .from("exam_schedules")
          .select("*, subjects(code, name)")
          .in("class_id", classIds)
          .gte("exam_date", todayStr)
          .order("exam_date")
          .limit(4)
      : Promise.resolve({ data: [] }),
    classIds.length > 0
      ? supabase
          .from("assignments")
          .select("*, subjects(code, name)")
          .in("class_id", classIds)
          .order("due_date")
      : Promise.resolve({ data: [] }),
    supabase
      .from("assignment_submissions")
      .select("assignment_id, status")
      .eq("student_id", ctx.profile.id),
    classIds.length > 0
      ? supabase
          .from("study_materials")
          .select("*, subjects(code, name), profiles(full_name)")
          .in("class_id", classIds)
          .eq("is_published", true)
          .order("published_at", { ascending: false })
          .limit(4)
      : Promise.resolve({ data: [] }),
    supabase
      .from("fee_notices")
      .select("*")
      .eq("institution_id", instId)
      .order("due_date")
      .limit(3),
    supabase
      .from("events")
      .select("*")
      .eq("institution_id", instId)
      .order("event_date")
      .limit(3),
    supabase
      .from("announcements")
      .select("*")
      .eq("institution_id", instId)
      .order("published_at", { ascending: false })
      .limit(4),
  ]);

  const submittedIds = new Set(
    (submissionsRes.data || []).map((s) => s.assignment_id)
  );
  const pendingAssignments = (assignmentsRes.data || []).filter(
    (a) => !submittedIds.has(a.id)
  );
  const todaysClasses = timetableRes.data || [];
  const upcomingExams = examsRes.data || [];
  const recentMaterials = materialsRes.data || [];
  const feeReminders = feesRes.data || [];
  const upcomingEvents = eventsRes.data || [];
  const latestAnnouncements = announcementsRes.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Welcome back, {ctx.profile.full_name}
          </h1>
          <p className="text-sm text-[#64748B]">
            {classRows[0]?.name || "Student Portal"}
            {ctx.profile.roll_number ? ` · Roll No: ${ctx.profile.roll_number}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild size="sm">
            <Link href="/student/calendar">Academic Calendar</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/student/materials">Browse Materials</Link>
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Enrolled Subjects"
          value={courses.length}
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          label={`Today's Classes (${DAY_NAMES[todayIsoDay]})`}
          value={todaysClasses.length}
          icon={CalendarClock}
          accent="emerald"
        />
        <StatCard
          label="Pending Assignments"
          value={pendingAssignments.length}
          icon={ClipboardList}
          accent="orange"
        />
        <StatCard
          label="Upcoming Exams"
          value={upcomingExams.length}
          icon={ClipboardCheck}
          accent="slate"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's Classes */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#2563EB]" />
              Today&apos;s Classes ({DAY_NAMES[todayIsoDay]})
            </CardTitle>
            <Link
              href="/student/calendar"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              Full Schedule <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {todaysClasses.length === 0 ? (
              <p className="text-sm text-[#64748B] py-3">
                No classes scheduled for today. Check the weekly timetable in your Academic Calendar.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {todaysClasses.map((slot) => {
                  const subj = Array.isArray(slot.subjects)
                    ? slot.subjects[0]
                    : slot.subjects;
                  const teacher = Array.isArray(slot.profiles)
                    ? slot.profiles[0]
                    : slot.profiles;
                  return (
                    <div
                      key={slot.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#0F172A]">
                          {subj?.code} · {subj?.name}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {teacher?.full_name} · {slot.classroom}
                        </p>
                      </div>
                      <Badge variant="outline">
                        {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Assignments */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#F97316]" />
              Pending Assignments
            </CardTitle>
            <Link
              href="/student/assignments"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              Submit Work <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {pendingAssignments.length === 0 ? (
              <p className="text-sm text-[#64748B] py-3">
                All caught up! You have no pending assignments.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingAssignments.slice(0, 4).map((a) => {
                  const subj = Array.isArray(a.subjects)
                    ? a.subjects[0]
                    : a.subjects;
                  return (
                    <div
                      key={a.id}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <Badge variant="default">{subj?.code}</Badge>
                        <p className="mt-1 text-sm font-medium text-[#0F172A] truncate">
                          {a.title}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#EA580C] shrink-0">
                        Due {formatDate(a.due_date)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Study Materials */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#2563EB]" />
              Recent Study Materials
            </CardTitle>
            <Link
              href="/student/materials"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              All Materials <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentMaterials.length === 0 ? (
              <p className="text-sm text-[#64748B] py-3">
                No study materials uploaded yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {recentMaterials.map((mat) => {
                  const subj = Array.isArray(mat.subjects)
                    ? mat.subjects[0]
                    : mat.subjects;
                  const prof = Array.isArray(mat.profiles)
                    ? mat.profiles[0]
                    : mat.profiles;
                  return (
                    <div
                      key={mat.id}
                      className="py-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] truncate">
                          {mat.title}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {subj?.code} ·{" "}
                          {MATERIAL_CATEGORY_LABELS[
                            mat.category as keyof typeof MATERIAL_CATEGORY_LABELS
                          ] || mat.category}{" "}
                          · {prof?.full_name}
                        </p>
                      </div>
                      <span className="text-xs text-[#64748B] shrink-0">
                        {formatDate(mat.published_at)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Fee Reminders & Upcoming Exams */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#F97316]" />
              Fee Reminders &amp; Exams
            </CardTitle>
            <Link
              href="/student/notifications"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              View Fees <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {feeReminders.length > 0 ? (
              <div className="space-y-2">
                {feeReminders.map((fee) => (
                  <div
                    key={fee.id}
                    className="rounded-lg border border-orange-200 bg-orange-50/50 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">
                        {fee.title}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Due {formatDate(fee.due_date)}
                      </p>
                    </div>
                    <Badge variant="accent">{formatPKR(fee.amount_pkr)}</Badge>
                  </div>
                ))}
              </div>
            ) : null}

            {upcomingExams.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Upcoming Exams
                </p>
                {upcomingExams.slice(0, 2).map((ex) => {
                  const subj = Array.isArray(ex.subjects)
                    ? ex.subjects[0]
                    : ex.subjects;
                  return (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between text-xs border-b border-[#E2E8F0] pb-2 last:border-0"
                    >
                      <div>
                        <p className="font-medium text-[#0F172A]">
                          {subj?.code} · {subj?.name}
                        </p>
                        <p className="text-[#64748B]">{ex.room}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatDate(ex.exam_date)}</p>
                        <p className="text-[#64748B]">{formatTime(ex.start_time)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Latest Announcements */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#2563EB]" />
              Latest Announcements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {latestAnnouncements.length === 0 ? (
              <p className="text-sm text-[#64748B]">No announcements yet.</p>
            ) : (
              latestAnnouncements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg border border-[#E2E8F0] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <Badge variant="default" className="capitalize">
                      {a.category}
                    </Badge>
                    <span className="text-[#64748B]">
                      {formatDate(a.published_at)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#0F172A]">{a.title}</p>
                  <p className="text-xs text-[#64748B] line-clamp-2">{a.content}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Upcoming Campus Events */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#F97316]" />
              Upcoming Events
            </CardTitle>
            <Link
              href="/student/calendar"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              Calendar <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-[#64748B]">No upcoming events.</p>
            ) : (
              upcomingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg border border-[#E2E8F0] p-3 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">
                      {ev.title}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {ev.location} · {ev.audience}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#2563EB] shrink-0">
                    {formatDateTime(ev.event_date)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
