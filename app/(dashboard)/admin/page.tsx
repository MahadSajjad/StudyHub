import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Megaphone,
  Receipt,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  ANNOUNCEMENT_CATEGORY_LABELS,
  formatDate,
  formatDateTime,
  formatPKR,
  formatTime,
} from "@/lib/utils";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Institution Admin Overview",
};

export default async function AdminDashboardPage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const todayStr = new Date().toISOString().slice(0, 10);

  const [
    studentsRes,
    teachersRes,
    classesRes,
    subjectsRes,
    examsRes,
    eventsRes,
    announcementsRes,
    materialsRes,
    feesRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("institution_id", instId)
      .eq("role", "student"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("institution_id", instId)
      .eq("role", "teacher"),
    supabase
      .from("classes")
      .select("id", { count: "exact", head: true })
      .eq("institution_id", instId)
      .eq("is_active", true),
    supabase
      .from("subjects")
      .select("id", { count: "exact", head: true })
      .eq("institution_id", instId),
    supabase
      .from("exam_schedules")
      .select("id, exam_title, exam_date, start_time, room, subjects(name, code), classes(name)")
      .eq("institution_id", instId)
      .gte("exam_date", todayStr)
      .order("exam_date", { ascending: true })
      .limit(5),
    supabase
      .from("events")
      .select("id, title, event_date, location, audience")
      .eq("institution_id", instId)
      .order("event_date", { ascending: true })
      .limit(4),
    supabase
      .from("announcements")
      .select("id, title, category, target_scope, published_at")
      .eq("institution_id", instId)
      .order("published_at", { ascending: false })
      .limit(5),
    supabase
      .from("study_materials")
      .select("id, title, created_at, subjects(code), profiles(full_name)")
      .eq("institution_id", instId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("fee_notices")
      .select("id, title, amount_pkr, due_date")
      .eq("institution_id", instId)
      .order("due_date", { ascending: true })
      .limit(3),
  ]);

  const upcomingExams = examsRes.data || [];
  const upcomingEvents = eventsRes.data || [];
  const recentAnnouncements = announcementsRes.data || [];
  const recentMaterials = materialsRes.data || [];
  const feeNotices = feesRes.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            {ctx.institution?.name || "Institution Overview"}
          </h1>
          <p className="text-sm text-[#64748B]">
            Academic operations overview, quick actions, and live institutional metrics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild size="sm">
            <Link href="/admin/academics">Manage Academics</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/students">Add Students</Link>
          </Button>
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Students"
          value={studentsRes.count ?? 0}
          icon={GraduationCap}
          accent="blue"
        />
        <StatCard
          label="Total Teachers"
          value={teachersRes.count ?? 0}
          icon={Users}
          accent="orange"
        />
        <StatCard
          label="Active Classes"
          value={classesRes.count ?? 0}
          icon={Layers}
          accent="emerald"
        />
        <StatCard
          label="Total Subjects"
          value={subjectsRes.count ?? 0}
          icon={BookOpen}
          accent="slate"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upcoming Examinations */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#2563EB]" />
              Upcoming Examinations
            </CardTitle>
            <Link
              href="/admin/exams"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingExams.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4">
                No upcoming examinations scheduled yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {upcomingExams.map((exam) => {
                  const subj = Array.isArray(exam.subjects)
                    ? exam.subjects[0]
                    : exam.subjects;
                  const cls = Array.isArray(exam.classes)
                    ? exam.classes[0]
                    : exam.classes;
                  return (
                    <div
                      key={exam.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#0F172A]">
                          {subj?.code ? `${subj.code} · ` : ""}
                          {subj?.name || exam.exam_title}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {cls?.name} · {exam.room}
                        </p>
                      </div>
                      <div className="text-xs font-medium text-[#0F172A] sm:text-right">
                        <p>{formatDate(exam.exam_date)}</p>
                        <p className="text-[#64748B]">{formatTime(exam.start_time)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Announcements */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#F97316]" />
              Recent Announcements
            </CardTitle>
            <Link
              href="/admin/announcements"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentAnnouncements.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4">
                No announcements published yet.
              </p>
            ) : (
              <div className="space-y-3">
                {recentAnnouncements.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="default">
                        {ANNOUNCEMENT_CATEGORY_LABELS[
                          item.category as keyof typeof ANNOUNCEMENT_CATEGORY_LABELS
                        ] || item.category}
                      </Badge>
                      <span className="text-[11px] text-[#64748B]">
                        {formatDate(item.published_at)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#0F172A] line-clamp-1">
                      {item.title}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Events */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#2563EB]" />
              Upcoming Events
            </CardTitle>
            <Link
              href="/admin/events"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4">No events scheduled.</p>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[#E2E8F0] p-3"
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
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Fee Notices & Recent Academic Activity */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#F97316]" />
              Recent Academic &amp; Fee Activity
            </CardTitle>
            <Link
              href="/admin/fees"
              className="text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              Fee Notices <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {feeNotices.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Active Fee Notices
                </p>
                {feeNotices.map((fee) => (
                  <div
                    key={fee.id}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-orange-50/40 px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-[#0F172A] truncate">
                      {fee.title}
                    </span>
                    <span className="font-semibold text-[#EA580C] shrink-0 ml-2">
                      {formatPKR(fee.amount_pkr)}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Recently Published Study Materials
              </p>
              {recentMaterials.length === 0 ? (
                <p className="text-sm text-[#64748B]">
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
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#0F172A] truncate">
                            {mat.title}
                          </p>
                          <p className="text-[#64748B]">
                            {subj?.code} · {prof?.full_name}
                          </p>
                        </div>
                        <span className="text-[#64748B] shrink-0">
                          {formatDate(mat.created_at)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
