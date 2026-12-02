"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ANNOUNCEMENT_CATEGORY_LABELS, formatDateTime } from "@/lib/utils";
import type { Announcement, AnnouncementCategory } from "@/types/database";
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

interface SimpleOption {
  id: string;
  name: string;
}

export function AnnouncementsClient({
  announcements,
  departments,
  classes,
  mode,
  currentUserId,
}: {
  announcements: (Announcement & { authorName?: string })[];
  departments: SimpleOption[];
  classes: SimpleOption[];
  mode: "admin" | "teacher";
  currentUserId: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "academic" as AnnouncementCategory,
    targetScope: (mode === "teacher" ? "class" : "institution") as
      | "institution"
      | "department"
      | "class",
    departmentId: "",
    classId: mode === "teacher" && classes[0] ? classes[0].id : "",
  });

  const deptMap = useMemo(
    () => new Map(departments.map((d) => [d.id, d.name])),
    [departments]
  );
  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to publish announcement");
        return;
      }
      setForm({
        title: "",
        content: "",
        category: "academic",
        targetScope: mode === "teacher" ? "class" : "institution",
        departmentId: "",
        classId: mode === "teacher" && classes[0] ? classes[0].id : "",
      });
      toast.success("Announcement published");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/announcements?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const json = await res.json();
      toast.error(json.error || "Unable to delete announcement");
      return;
    }
    toast.success("Announcement deleted");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          {mode === "admin" ? "Campus Announcements" : "Class Announcements"}
        </h1>
        <p className="text-sm text-[#64748B]">
          {mode === "admin"
            ? "Broadcast official updates across the entire institution, a department, or a specific class."
            : "Share academic updates and reminders with students in your assigned classes."}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Publish Announcement</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input
                  placeholder="Announcement headline"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select
                    value={form.category}
                    onValueChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        category: v as AnnouncementCategory,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General</SelectItem>
                      <SelectItem value="academic">Academic</SelectItem>
                      <SelectItem value="important">Important</SelectItem>
                      <SelectItem value="holiday">Holiday</SelectItem>
                      <SelectItem value="examination">Examination</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Audience Scope</Label>
                  <Select
                    value={form.targetScope}
                    onValueChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        targetScope: v as typeof form.targetScope,
                      }))
                    }
                    disabled={mode === "teacher"}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {mode === "admin" ? (
                        <>
                          <SelectItem value="institution">
                            Entire Institution
                          </SelectItem>
                          <SelectItem value="department">
                            Specific Department
                          </SelectItem>
                        </>
                      ) : null}
                      <SelectItem value="class">Specific Class</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {form.targetScope === "department" && mode === "admin" ? (
                <div className="space-y-1.5">
                  <Label>Select Department</Label>
                  <Select
                    value={form.departmentId}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, departmentId: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {form.targetScope === "class" ? (
                <div className="space-y-1.5">
                  <Label>Select Class</Label>
                  <Select
                    value={form.classId}
                    onValueChange={(v) => setForm((p) => ({ ...p, classId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose class" />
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
              ) : null}

              <div className="space-y-1.5">
                <Label>Message</Label>
                <Textarea
                  placeholder="Write the full announcement details..."
                  value={form.content}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, content: e.target.value }))
                  }
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={
                  saving ||
                  (form.targetScope === "class" && !form.classId) ||
                  (form.targetScope === "department" && !form.departmentId)
                }
              >
                <Plus className="h-4 w-4" />
                {saving ? "Publishing..." : "Publish Announcement"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {announcements.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No announcements yet"
              description="Published announcements will appear here."
            />
          ) : (
            announcements.map((item) => {
              const scopeLabel =
                item.target_scope === "institution"
                  ? "Entire Institution"
                  : item.target_scope === "department"
                    ? deptMap.get(item.department_id || "") || "Department"
                    : classMap.get(item.class_id || "") || "Class";
              const canDelete =
                mode === "admin" || item.author_id === currentUserId;
              return (
                <Card key={item.id}>
                  <CardContent className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            item.category === "important" ||
                            item.category === "examination"
                              ? "accent"
                              : "default"
                          }
                        >
                          {ANNOUNCEMENT_CATEGORY_LABELS[item.category]}
                        </Badge>
                        <Badge variant="outline">{scopeLabel}</Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#64748B]">
                          {formatDateTime(item.published_at)}
                        </span>
                        {canDelete ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(item.id)}
                            title="Delete announcement"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#475569] whitespace-pre-line leading-relaxed">
                      {item.content}
                    </p>
                    {item.authorName ? (
                      <p className="text-xs text-[#64748B]">
                        Posted by {item.authorName}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
