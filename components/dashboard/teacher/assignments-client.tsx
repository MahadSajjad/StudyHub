"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import type { Assignment } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

interface PairOption {
  key: string;
  classId: string;
  subjectId: string;
  className: string;
  subjectCode: string;
  subjectName: string;
}

interface SubmissionItem {
  id: string;
  assignment_id: string;
  student_id: string;
  notes: string | null;
  file_path: string;
  file_name: string;
  status: "submitted" | "reviewed";
  marks: number | null;
  feedback: string | null;
  submitted_at: string;
  studentName: string;
  rollNumber: string | null;
  studentEmail: string;
}

export function AssignmentsClient({
  pairs,
  assignments,
  submissions,
}: {
  pairs: PairOption[];
  assignments: Assignment[];
  submissions: SubmissionItem[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [selectedPair, setSelectedPair] = useState(pairs[0]?.key || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [maxMarks, setMaxMarks] = useState("20");
  const [file, setFile] = useState<File | null>(null);

  const [activeAssignment, setActiveAssignment] = useState<Assignment | null>(null);
  const [reviewing, setReviewing] = useState<SubmissionItem | null>(null);
  const [reviewMarks, setReviewMarks] = useState("");
  const [reviewFeedback, setReviewFeedback] = useState("");

  const pairMap = useMemo(() => new Map(pairs.map((p) => [p.key, p])), [pairs]);
  const subsByAssignment = useMemo(() => {
    const map = new Map<string, SubmissionItem[]>();
    for (const s of submissions) {
      const arr = map.get(s.assignment_id) || [];
      arr.push(s);
      map.set(s.assignment_id, arr);
    }
    return map;
  }, [submissions]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const pair = pairMap.get(selectedPair);
    if (!pair) {
      toast.error("Select a class and subject");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.set("title", title);
      fd.set("description", description);
      fd.set("subjectId", pair.subjectId);
      fd.set("classId", pair.classId);
      fd.set("dueDate", dueDate);
      if (maxMarks) fd.set("maxMarks", maxMarks);
      if (file) fd.set("file", file);

      const res = await fetch("/api/teacher/assignments", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to create assignment");
        return;
      }
      setTitle("");
      setDescription("");
      setDueDate("");
      setFile(null);
      toast.success("Assignment published");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/teacher/assignments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: reviewing.id,
          marks: reviewMarks !== "" ? Number(reviewMarks) : null,
          feedback: reviewFeedback || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to review submission");
        return;
      }
      setReviewing(null);
      toast.success("Submission marked as reviewed");
      router.refresh();
    } catch {
      toast.error("Review failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/teacher/assignments?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Unable to delete assignment");
      return;
    }
    toast.success("Assignment deleted");
    router.refresh();
  }

  const activeSubs = activeAssignment
    ? subsByAssignment.get(activeAssignment.id) || []
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Assignments &amp; Submissions
        </h1>
        <p className="text-sm text-[#64748B]">
          Create coursework assignments, review student file submissions, and share feedback.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Create Assignment</CardTitle>
          </CardHeader>
          <CardContent>
            {pairs.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No assigned classes found.
              </p>
            ) : (
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Class &amp; Subject</Label>
                  <Select value={selectedPair} onValueChange={setSelectedPair}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose class & subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {pairs.map((p) => (
                        <SelectItem key={p.key} value={p.key}>
                          {p.subjectCode} — {p.subjectName} ({p.className})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Assignment Title</Label>
                  <Input
                    placeholder="Assignment 3: Graph Algorithms Implementation"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Due Date &amp; Time</Label>
                    <Input
                      type="datetime-local"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max Marks (optional)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={1000}
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Instructions</Label>
                  <Textarea
                    placeholder="Describe requirements and submission format..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Optional Attachment (PDF, DOCX, ZIP, TXT)</Label>
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx,.zip,.txt,.png,.jpg,.jpeg"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={saving}>
                  <Plus className="h-4 w-4" />
                  {saving ? "Publishing..." : "Publish Assignment"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {assignments.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No assignments published"
              description="Create an assignment to collect student submissions."
            />
          ) : (
            assignments.map((item) => {
              const pair = pairMap.get(`${item.class_id}::${item.subject_id}`);
              const subList = subsByAssignment.get(item.id) || [];
              const reviewedCount = subList.filter((s) => s.status === "reviewed").length;
              return (
                <Card key={item.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="default">{pair?.subjectCode}</Badge>
                          <Badge variant="outline">{pair?.className}</Badge>
                          {item.max_marks ? (
                            <Badge variant="secondary">
                              {item.max_marks} Marks
                            </Badge>
                          ) : null}
                        </div>
                        <h3 className="mt-2 text-base font-semibold text-[#0F172A]">
                          {item.title}
                        </h3>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>

                    <p className="text-sm text-[#475569]">{item.description}</p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-[#64748B]">
                        Due {formatDateTime(item.due_date)} · {subList.length} submissions ({reviewedCount} reviewed)
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {item.file_path ? (
                          <Button variant="outline" size="sm" asChild>
                            <a
                              href={`/api/files/download?bucket=assignment-attachments&id=${item.id}`}
                            >
                              <Download className="h-3.5 w-3.5" />
                              Brief
                            </a>
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          onClick={() => setActiveAssignment(item)}
                        >
                          <FileCheck className="h-3.5 w-3.5" />
                          View Submissions ({subList.length})
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Submissions Drawer/Modal */}
      <Dialog
        open={Boolean(activeAssignment)}
        onOpenChange={(o) => !o && setActiveAssignment(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{activeAssignment?.title}</DialogTitle>
            <DialogDescription>
              Student submissions and review status
            </DialogDescription>
          </DialogHeader>
          {activeSubs.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No submissions yet"
              description="Enrolled students have not submitted files for this assignment yet."
            />
          ) : (
            <div className="space-y-3">
              {activeSubs.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-lg border border-[#E2E8F0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#0F172A]">
                        {sub.studentName}
                      </span>
                      {sub.rollNumber ? (
                        <Badge variant="outline">{sub.rollNumber}</Badge>
                      ) : null}
                      <Badge
                        variant={
                          sub.status === "reviewed" ? "success" : "warning"
                        }
                      >
                        {sub.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      Submitted {formatDateTime(sub.submitted_at)} · {sub.file_name}
                    </p>
                    {sub.notes ? (
                      <p className="text-xs text-[#475569]">{sub.notes}</p>
                    ) : null}
                    {sub.status === "reviewed" ? (
                      <p className="text-xs font-medium text-emerald-700">
                        {sub.marks !== null ? `Marks: ${sub.marks}` : "Reviewed"}
                        {sub.feedback ? ` · Feedback: ${sub.feedback}` : ""}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`/api/files/download?bucket=student-submissions&id=${sub.id}`}
                      >
                        <Download className="h-3.5 w-3.5" />
                        File
                      </a>
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setReviewing(sub);
                        setReviewMarks(
                          sub.marks !== null && sub.marks !== undefined
                            ? String(sub.marks)
                            : ""
                        );
                        setReviewFeedback(sub.feedback || "");
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {sub.status === "reviewed" ? "Update Review" : "Review"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Review Modal */}
      <Dialog open={Boolean(reviewing)} onOpenChange={() => setReviewing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Review Submission</DialogTitle>
            <DialogDescription>
              {reviewing?.studentName} ({reviewing?.rollNumber || reviewing?.studentEmail})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReview} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Marks (optional)</Label>
              <Input
                type="number"
                step="0.5"
                min={0}
                value={reviewMarks}
                onChange={(e) => setReviewMarks(e.target.value)}
                placeholder="e.g., 18"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Written Feedback (optional)</Label>
              <Textarea
                value={reviewFeedback}
                onChange={(e) => setReviewFeedback(e.target.value)}
                placeholder="Provide constructive feedback for the student..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReviewing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Mark as Reviewed"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
