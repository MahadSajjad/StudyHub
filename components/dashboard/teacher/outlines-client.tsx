"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Download, Eye, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { CourseOutline } from "@/types/database";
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
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { FilePreviewDialog } from "@/components/shared/file-preview-dialog";

interface PairOption {
  key: string;
  classId: string;
  subjectId: string;
  className: string;
  subjectCode: string;
  subjectName: string;
}

export function OutlinesClient({
  pairs,
  outlines,
}: {
  pairs: PairOption[];
  outlines: CourseOutline[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [selectedPair, setSelectedPair] = useState(pairs[0]?.key || "");
  const [courseTitle, setCourseTitle] = useState("");
  const [description, setDescription] = useState("");
  const [objectivesText, setObjectivesText] = useState("");
  const [topicsText, setTopicsText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewItem, setPreviewItem] = useState<CourseOutline | null>(null);

  const pairMap = useMemo(() => new Map(pairs.map((p) => [p.key, p])), [pairs]);

  function loadExistingOutline(outline: CourseOutline) {
    setSelectedPair(`${outline.class_id}::${outline.subject_id}`);
    setCourseTitle(outline.course_title);
    setDescription(outline.description || "");
    setObjectivesText((outline.learning_objectives || []).join("\n"));
    setTopicsText(
      (outline.weekly_topics || [])
        .map((t) => `${t.title}${t.summary ? ` | ${t.summary}` : ""}`)
        .join("\n")
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const pair = pairMap.get(selectedPair);
    if (!pair) {
      toast.error("Select an assigned class and subject");
      return;
    }

    const learningObjectives = objectivesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const weeklyTopics = topicsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const [title, summary] = line.split("|").map((s) => s.trim());
        return {
          week: index + 1,
          title: title || `Week ${index + 1}`,
          summary: summary || "",
        };
      });

    setSaving(true);
    try {
      const fd = new FormData();
      fd.set("subjectId", pair.subjectId);
      fd.set("classId", pair.classId);
      fd.set("courseTitle", courseTitle);
      fd.set("description", description);
      fd.set("learningObjectives", JSON.stringify(learningObjectives));
      fd.set("weeklyTopics", JSON.stringify(weeklyTopics));
      if (file) fd.set("file", file);

      const res = await fetch("/api/teacher/outlines", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to save outline");
        return;
      }
      setFile(null);
      toast.success("Course outline saved");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/teacher/outlines?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Unable to delete outline");
      return;
    }
    toast.success("Course outline deleted");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Course Outlines
        </h1>
        <p className="text-sm text-[#64748B]">
          Define course descriptions, learning objectives, weekly topics, and syllabus attachments for your assigned subjects.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Create or Update Outline</CardTitle>
          </CardHeader>
          <CardContent>
            {pairs.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                You must be assigned to a class and subject by your administrator first.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Assigned Subject &amp; Class</Label>
                  <Select value={selectedPair} onValueChange={setSelectedPair}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose subject & class" />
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
                  <Label>Course Outline Title</Label>
                  <Input
                    placeholder="CS-301: Design and Analysis of Algorithms"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Course Description</Label>
                  <Textarea
                    placeholder="Overview of topics, grading expectations, and textbook references..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Learning Objectives (one per line)</Label>
                  <Textarea
                    placeholder={"Understand asymptotic analysis\nDesign dynamic programming solutions"}
                    value={objectivesText}
                    onChange={(e) => setObjectivesText(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Weekly Topics (one per line: Topic | Optional Summary)</Label>
                  <Textarea
                    placeholder={"Asymptotic Notation | Big-O, Theta, Omega\nDivide & Conquer | Merge sort and Master Theorem"}
                    value={topicsText}
                    onChange={(e) => setTopicsText(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Syllabus Document (PDF / DOCX, optional)</Label>
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={saving}>
                  <Plus className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Course Outline"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {outlines.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No course outlines published"
              description="Publish a course outline so enrolled students can view weekly topics and learning objectives."
            />
          ) : (
            outlines.map((outline) => {
              const pair = pairMap.get(`${outline.class_id}::${outline.subject_id}`);
              return (
                <Card key={outline.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="default">
                            {pair?.subjectCode || "Course"}
                          </Badge>
                          <Badge variant="outline">{pair?.className}</Badge>
                        </div>
                        <h3 className="mt-2 text-base font-semibold text-[#0F172A]">
                          {outline.course_title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => loadExistingOutline(outline)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(outline.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>

                    {outline.description ? (
                      <p className="text-sm text-[#475569]">{outline.description}</p>
                    ) : null}

                    {outline.learning_objectives?.length > 0 ? (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                          Learning Objectives
                        </p>
                        <ul className="list-disc pl-5 text-xs text-[#475569] space-y-1">
                          {outline.learning_objectives.map((obj, idx) => (
                            <li key={idx}>{obj}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {outline.weekly_topics?.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                          Weekly Topics
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {outline.weekly_topics.map((wk) => (
                            <div
                              key={wk.week}
                              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs"
                            >
                              <p className="font-semibold text-[#0F172A]">
                                Week {wk.week}: {wk.title}
                              </p>
                              {wk.summary ? (
                                <p className="text-[#64748B] mt-0.5">{wk.summary}</p>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {outline.file_path ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewItem(outline)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Preview Syllabus
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <a
                            href={`/api/files/download?bucket=course-outlines&id=${outline.id}`}
                          >
                            <Download className="h-3.5 w-3.5" />
                            {outline.file_name || "Download"}
                          </a>
                        </Button>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {previewItem ? (
        <FilePreviewDialog
          open={Boolean(previewItem)}
          onOpenChange={(o) => !o && setPreviewItem(null)}
          title={previewItem.course_title}
          bucket="course-outlines"
          recordId={previewItem.id}
          fileName={previewItem.file_name}
          mimeType={previewItem.mime_type}
        />
      ) : null}
    </div>
  );
}
