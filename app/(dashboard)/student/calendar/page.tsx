import { CalendarClock, CalendarDays, ClipboardCheck, ClipboardList, MapPin } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentContextData } from "@/lib/student/queries";
import { DAY_NAMES, formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "Academic Calendar",
};

export default async function StudentCalendarPage() {
  const ctx = await requireRole(["student"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const { classIds } = await getStudentContextData(ctx.profile.id, instId);

  const [timetableRes, examsRes, assignmentsRes, eventsRes] = await Promise.all([
    classIds.length > 0
      ? supabase
          .from("class_timetables")
          .select("*, subjects(code, name), profiles(full_name)")
          .in("class_id", classIds)
          .order("day_of_week")
          .order("start_time")
      : Promise.resolve({ data: [] }),
    classIds.length > 0
      ? supabase
          .from("exam_schedules")
          .select("*, subjects(code, name), classes(name)")
          .in("class_id", classIds)
          .order("exam_date")
          .order("start_time")
      : Promise.resolve({ data: [] }),
    classIds.length > 0
      ? supabase
          .from("assignments")
          .select("*, subjects(code, name)")
          .in("class_id", classIds)
          .order("due_date")
      : Promise.resolve({ data: [] }),
    supabase
      .from("events")
      .select("*")
      .eq("institution_id", instId)
      .order("event_date"),
  ]);

  const timetable = timetableRes.data || [];
  const exams = examsRes.data || [];
  const assignments = assignmentsRes.data || [];
  const events = eventsRes.data || [];

  const timetableByDay = new Map<number, typeof timetable>();
  for (const slot of timetable) {
    const arr = timetableByDay.get(slot.day_of_week) || [];
    arr.push(slot);
    timetableByDay.set(slot.day_of_week, arr);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Academic Calendar
        </h1>
        <p className="text-sm text-[#64748B]">
          Weekly class schedules, examination date sheets, assignment deadlines, and campus events.
        </p>
      </div>

      <Tabs defaultValue="timetable">
        <TabsList>
          <TabsTrigger value="timetable">
            Class Timetable ({timetable.length})
          </TabsTrigger>
          <TabsTrigger value="exams">
            Examinations ({exams.length})
          </TabsTrigger>
          <TabsTrigger value="deadlines">
            Assignment Deadlines ({assignments.length})
          </TabsTrigger>
          <TabsTrigger value="events">
            University Events ({events.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="timetable" className="space-y-4">
          {timetable.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No timetable published"
              description="Your class timetable will appear here once added by your institution."
            />
          ) : (
            Array.from(timetableByDay.entries()).map(([day, slots]) => (
              <Card key={day}>
                <CardHeader className="py-3 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <CardTitle className="text-sm font-semibold text-[#2563EB]">
                    {DAY_NAMES[day]}
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-[#E2E8F0] p-0">
                  {slots.map((slot) => {
                    const subj = Array.isArray(slot.subjects)
                      ? slot.subjects[0]
                      : slot.subjects;
                    const teacher = Array.isArray(slot.profiles)
                      ? slot.profiles[0]
                      : slot.profiles;
                    return (
                      <div
                        key={slot.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-sm text-[#0F172A]">
                            {subj?.code} · {subj?.name}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {teacher?.full_name}
                          </p>
                        </div>
                        <div className="sm:text-right text-xs">
                          <p className="font-medium text-[#0F172A]">
                            {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                          </p>
                          <p className="text-[#64748B]">{slot.classroom}</p>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="exams" className="space-y-3">
          {exams.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No upcoming exams"
              description="Scheduled examinations for your class will appear here."
            />
          ) : (
            exams.map((ex) => {
              const subj = Array.isArray(ex.subjects)
                ? ex.subjects[0]
                : ex.subjects;
              return (
                <Card key={ex.id}>
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="default">{subj?.code}</Badge>
                        <span className="font-semibold text-sm text-[#0F172A]">
                          {subj?.name}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B]">{ex.exam_title}</p>
                      {ex.instructions ? (
                        <p className="text-xs text-[#475569]">
                          {ex.instructions}
                        </p>
                      ) : null}
                    </div>
                    <div className="sm:text-right text-xs shrink-0">
                      <p className="font-semibold text-[#2563EB]">
                        {formatDate(ex.exam_date)}
                      </p>
                      <p className="text-[#0F172A]">
                        {formatTime(ex.start_time)} – {formatTime(ex.end_time)}
                      </p>
                      <p className="text-[#64748B]">{ex.room}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="deadlines" className="space-y-3">
          {assignments.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No assignment deadlines"
              description="Coursework deadlines will appear here."
            />
          ) : (
            assignments.map((a) => {
              const subj = Array.isArray(a.subjects)
                ? a.subjects[0]
                : a.subjects;
              return (
                <Card key={a.id}>
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <Badge variant="default">{subj?.code}</Badge>
                      <p className="mt-1 font-medium text-sm text-[#0F172A]">
                        {a.title}
                      </p>
                    </div>
                    <Badge variant="accent">
                      Due {formatDateTime(a.due_date)}
                    </Badge>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="events" className="space-y-3">
          {events.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No university events"
              description="Campus events and symposiums will appear here."
            />
          ) : (
            events.map((ev) => (
              <Card key={ev.id}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="default">
                      {formatDateTime(ev.event_date)}
                    </Badge>
                    <Badge variant="outline">{ev.audience}</Badge>
                  </div>
                  <h3 className="text-base font-semibold text-[#0F172A]">
                    {ev.title}
                  </h3>
                  <p className="text-sm text-[#475569]">{ev.description}</p>
                  <p className="text-xs text-[#64748B] flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#F97316]" />
                    {ev.location}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
