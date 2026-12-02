"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDate, formatTime } from "@/lib/utils";
import type { ExamSchedule } from "@/types/database";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

export function ExamsClient({
  exams,
  subjects,
  classes,
}: {
  exams: ExamSchedule[];
  subjects: { id: string; code: string; name: string }[];
  classes: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    examTitle: "Fall 2026 Final Examination",
    subjectId: "",
    classId: "",
    examDate: "",
    startTime: "09:00",
    endTime: "12:00",
    room: "",
    instructions: "",
  });

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );
  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c])),
    [classes]
  );

  const groupedByDate = useMemo(() => {
    const map = new Map<string, ExamSchedule[]>();
    for (const ex of exams) {
      const list = map.get(ex.exam_date) || [];
      list.push(ex);
      map.set(ex.exam_date, list);
    }
    return Array.from(map.entries());
  }, [exams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to create schedule");
        return;
      }
      setForm((p) => ({
        ...p,
        subjectId: "",
        classId: "",
        examDate: "",
        room: "",
        instructions: "",
      }));
      toast.success("Examination scheduled");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/exams?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Unable to delete examination");
      return;
    }
    toast.success("Removed");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Examination Management
        </h1>
        <p className="text-sm text-[#64748B]">
          Create date sheets with exam dates, timings, room allocations, and candidate instructions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4 h-fit">
          <CardHeader>
            <CardTitle>Schedule Examination</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <Label>Exam Title</Label>
                <Input
                  value={form.examTitle}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, examTitle: e.target.value }))
                  }
                  required
                />
              </div>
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
                <Label>Exam Date</Label>
                <Input
                  type="date"
                  value={form.examDate}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, examDate: e.target.value }))
                  }
                  required
                />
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
                <Label>Room / Hall</Label>
                <Input
                  placeholder="Block C — Hall 201"
                  value={form.room}
                  onChange={(e) => setForm((p) => ({ ...p, room: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Instructions (optional)</Label>
                <Textarea
                  placeholder="Bring ID card, calculators permitted/disallowed..."
                  value={form.instructions}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, instructions: e.target.value }))
                  }
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={saving || !form.classId || !form.subjectId}
              >
                <Plus className="h-4 w-4" />
                {saving ? "Scheduling..." : "Add to Date Sheet"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-8">
          <Tabs defaultValue="datesheet">
            <TabsList>
              <TabsTrigger value="datesheet">Date-Sheet View</TabsTrigger>
              <TabsTrigger value="table">Table View</TabsTrigger>
            </TabsList>

            <TabsContent value="datesheet" className="space-y-4">
              {groupedByDate.length === 0 ? (
                <EmptyState
                  icon={ClipboardCheck}
                  title="No examinations scheduled"
                  description="Add examination entries to generate the campus date sheet."
                />
              ) : (
                groupedByDate.map(([date, list]) => (
                  <Card key={date}>
                    <CardHeader className="py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                      <CardTitle className="text-sm font-semibold text-[#2563EB]">
                        {formatDate(date)}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="divide-y divide-[#E2E8F0] p-0">
                      {list.map((ex) => {
                        const subj = subjectMap.get(ex.subject_id);
                        const cls = classMap.get(ex.class_id);
                        return (
                          <div
                            key={ex.id}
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
                                {cls?.name} · {ex.exam_title}
                              </p>
                              {ex.instructions ? (
                                <p className="text-xs text-[#475569]">
                                  {ex.instructions}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="sm:text-right text-xs">
                                <p className="font-medium text-[#0F172A]">
                                  {formatTime(ex.start_time)} – {formatTime(ex.end_time)}
                                </p>
                                <p className="text-[#64748B]">{ex.room}</p>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(ex.id)}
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
            </TabsContent>

            <TabsContent value="table">
              <Card>
                <CardContent className="p-5">
                  {exams.length === 0 ? (
                    <EmptyState
                      icon={ClipboardCheck}
                      title="No examination records"
                      description="Schedule an exam using the form."
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date &amp; Time</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead>Class</TableHead>
                          <TableHead>Room</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {exams.map((ex) => {
                          const subj = subjectMap.get(ex.subject_id);
                          return (
                            <TableRow key={ex.id}>
                              <TableCell>
                                <div className="font-medium text-xs">
                                  {formatDate(ex.exam_date)}
                                </div>
                                <div className="text-xs text-[#64748B]">
                                  {formatTime(ex.start_time)} – {formatTime(ex.end_time)}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="font-medium text-xs">
                                  {subj?.code} · {subj?.name}
                                </div>
                                <div className="text-xs text-[#64748B]">
                                  {ex.exam_title}
                                </div>
                              </TableCell>
                              <TableCell className="text-xs">
                                {classMap.get(ex.class_id)?.name}
                              </TableCell>
                              <TableCell className="text-xs">{ex.room}</TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDelete(ex.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-red-600" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
