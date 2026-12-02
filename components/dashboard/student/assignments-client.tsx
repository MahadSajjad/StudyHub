"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import type { Assignment, AssignmentSubmission } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

export type StudentAssignmentItem = Assignment & {
  subjectCode: string;
  subjectName: string;
  submission: AssignmentSubmission | null;
};

export function StudentAssignmentsClient({
  assignments,
  showHeader = true,
}: {
  assignments: StudentAssignmentItem[];
  showHeader?: boolean;
}) {
  const router = useRouter();
  const [submittingFor, setSubmittingFor] =
    useState<StudentAssignmentItem | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!submittingFor || !file) {
      toast.error("Please select a file to upload.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("assignmentId", submittingFor.id);
      fd.set("notes", notes);
      fd.set("file", file);

      const res = await fetch("/api/student/submissions", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to upload submission");
        return;
      }

      setSubmittingFor(null);
      setFile(null);
      setNotes("");
      toast.success("Assignment submitted successfully");
      router.refresh();
    } catch {
      toast.error("Network error during upload");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-5">
      {showHeader ? (
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            My Assignments
          </h1>
          <p className="text-sm text-[#64748B]">
            Track deadlines, upload completed assignment files, and view faculty feedback.
          </p>
        </div>
      ) : null}

      {assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments posted"
          description="Assignments posted by your course instructors will appear here."
        />
      ) : (
        <div className="space-y-4">
          {assignments.map((item) => {
            const sub = item.submission;
            const status = sub ? sub.status : "pending";
            return (
              <Card key={item.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default">{item.subjectCode}</Badge>
                        {item.max_marks ? (
                          <Badge variant="outline">
                            Max Marks: {item.max_marks}
                          </Badge>
                        ) : null}
                        {status === "reviewed" ? (
                          <Badge variant="success">Reviewed</Badge>
                        ) : status === "submitted" ? (
                          <Badge variant="default">Submitted</Badge>
                        ) : (
                          <Badge variant="accent">Pending Submission</Badge>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-[#0F172A] pt-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#64748B] flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Due {formatDateTime(item.due_date)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.file_path ? (
                        <Button variant="outline" size="sm" asChild>
                          <a
                            href={`/api/files/download?bucket=assignment-attachments&id=${item.id}`}
                          >
                            <Download className="h-3.5 w-3.5" />
                            Instructions File
                          </a>
                        </Button>
                      ) : null}
                      {status !== "reviewed" ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSubmittingFor(item);
                            setNotes(sub?.notes || "");
                          }}
                        >
                          <Upload className="h-3.5 w-3.5" />
                          {sub ? "Replace Submission" : "Submit File"}
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <p className="text-sm text-[#475569]">{item.description}</p>

                  {sub ? (
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#0F172A] flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          Submitted: {sub.file_name}
                        </span>
                        <a
                          href={`/api/files/download?bucket=student-submissions&id=${sub.id}`}
                          className="font-medium text-[#2563EB] hover:underline"
                        >
                          Download my file
                        </a>
                      </div>
                      {sub.status === "reviewed" ? (
                        <div className="border-t border-[#E2E8F0] pt-2 text-[#0F172A] space-y-1">
                          {sub.marks !== null && sub.marks !== undefined ? (
                            <p className="font-semibold text-emerald-700">
                              Marks Awarded: {sub.marks}
                              {item.max_marks ? ` / ${item.max_marks}` : ""}
                            </p>
                          ) : null}
                          {sub.feedback ? (
                            <p className="text-[#475569]">
                              Faculty Feedback: {sub.feedback}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(submittingFor)}
        onOpenChange={(o) => !o && setSubmittingFor(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Assignment Submission</DialogTitle>
            <DialogDescription>{submittingFor?.title}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Submission File (PDF, DOCX, ZIP, TXT, PNG/JPG)</Label>
              <Input
                type="file"
                accept=".pdf,.doc,.docx,.zip,.txt,.png,.jpg,.jpeg"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Notes for Instructor (optional)</Label>
              <Textarea
                placeholder="Any remarks about your submission..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSubmittingFor(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={uploading || !file}>
                {uploading ? "Uploading..." : "Submit Assignment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
