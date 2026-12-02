"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DAY_NAMES, formatTime } from "@/lib/utils";
import type { ClassTimetable } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";

export function TimetableClient({
  slots,
  classes,
  subjects,
  teachers,
}: {
  slots: ClassTimetable[];
  classes: { id: string; name: string }[];
  subjects: { id: string; code: string; name: string }[];
  teachers: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [classFilter, setClassFilter] = useState("all");
  const [form, setForm] = useState({
    classId: "",
    subjectId: "",
    teacherId: "",
    dayOfWeek: "1",
    startTime: "09:00",
    endTime: "10:30",
    classroom: "",
  });

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const subjMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);

  const filtered = useMemo(() => {
    return slots.filter((s) => classFilter === "all" || s.class_id === classFilter);
  }, [slots, classFilter]);

  const groupedByDay = useMemo(() => {
    const map = new Map<number, ClassTimetable[]>();
    for (const slot of filtered) {
      const arr = map.get(slot.day_of_week) || [];
      arr.push(slot);
      map.set(slot.day_of_week, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filtered]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to add timetable slot");
        return;
      }
      setForm((p) => ({ ...p, classroom: "" }));
      toast.success("Timetable slot added");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/timetable?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Unable to delete slot");
      return;
    }
    toast.success("Slot removed");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Weekly Class Timetable
          </h1>
          <p className="text-sm text-[#64748B]">
            Organize weekly lecture schedules across classes, subjects, faculty, and classrooms.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by class" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4 h-fit">
          <CardHeader>
            <CardTitle>Add Lecture Slot</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <Label>Class</Label>
                <Select
                  value={form.classId}
                  onValueChange={(v) => setForm((p) => ({ ...p, classId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Select
                  value={form.subjectId}
                  onValueChange={(v) => setForm((p) => ({ ...p, subjectId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Teacher</Label>
                <Select
                  value={form.teacherId}
                  onValueChange={(v) => setForm((p) => ({ ...p, teacherId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select teacher" />
                  </SelectTrigger>
                  <SelectContent>
                    {teachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Day of Week</Label>
                <Select
                  value={form.dayOfWeek}
                  onValueChange={(v) => setForm((p) => ({ ...p, dayOfWeek: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6].map((day) => (
                      <SelectItem key={day} value={String(day)}>
                        {DAY_NAMES[day]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Start Time</Label>
                  <Input
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, startTime: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>End Time</Label>
                  <Input
                    type="time"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, endTime: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Classroom</Label>
                <Input
                  placeholder="Block C — Room 204"
                  value={form.classroom}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, classroom: e.target.value }))
                  }
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={
                  saving || !form.classId || !form.subjectId || !form.teacherId
                }
              >
                <Plus className="h-4 w-4" />
                {saving ? "Saving..." : "Add Timetable Slot"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-8 space-y-4">
          {groupedByDay.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No timetable slots added"
              description="Add weekly lecture slots to publish class schedules."
            />
          ) : (
            groupedByDay.map(([day, list]) => (
              <Card key={day}>
                <CardHeader className="py-3 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <CardTitle className="text-sm font-semibold text-[#2563EB]">
                    {DAY_NAMES[day]}
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-[#E2E8F0] p-0">
                  {list.map((slot) => {
                    const subj = subjMap.get(slot.subject_id);
                    const cls = classMap.get(slot.class_id);
                    const teacher = teacherMap.get(slot.teacher_id);
                    return (
                      <div
                        key={slot.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="default">{subj?.code}</Badge>
                            <span className="font-semibold text-sm text-[#0F172A]">
                              {subj?.name}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B]">
                            {cls?.name} · {teacher?.full_name}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="sm:text-right text-xs">
                            <p className="font-medium text-[#0F172A]">
                              {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                            </p>
                            <p className="text-[#64748B]">{slot.classroom}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(slot.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
