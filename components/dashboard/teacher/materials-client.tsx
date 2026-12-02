"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatDate,
  formatFileSize,
  MATERIAL_CATEGORY_LABELS,
} from "@/lib/utils";
import type { StudyMaterial, StudyMaterialCategory } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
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
import { Switch } from "@/components/ui/switch";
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

export function MaterialsClient({
  pairs,
  materials,
}: {
  pairs: PairOption[];
  materials: StudyMaterial[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [selectedPair, setSelectedPair] = useState(pairs[0]?.key || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<StudyMaterialCategory>("lecture_notes");
  const [externalUrl, setExternalUrl] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [file, setFile] = useState<File | null>(null);

  const [editing, setEditing] = useState<StudyMaterial | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    category: "lecture_notes" as StudyMaterialCategory,
    externalUrl: "",
    isPublished: true,
  });
  const [previewItem, setPreviewItem] = useState<StudyMaterial | null>(null);

  const pairMap = useMemo(() => new Map(pairs.map((p) => [p.key, p])), [pairs]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const pair = pairMap.get(selectedPair);
    if (!pair) {
      toast.error("Select an assigned class and subject");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.set("title", title);
      fd.set("description", description);
      fd.set("subjectId", pair.subjectId);
      fd.set("classId", pair.classId);
      fd.set("category", category);
      if (externalUrl) fd.set("externalUrl", externalUrl);
      fd.set("isPublished", String(isPublished));
      if (file) fd.set("file", file);

      const res = await fetch("/api/teacher/materials", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to upload material");
        return;
      }
      setTitle("");
      setDescription("");
      setExternalUrl("");
      setFile(null);
      toast.success("Study material uploaded");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/teacher/materials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          subjectId: editing.subject_id,
          classId: editing.class_id,
          ...editForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to update material");
        return;
      }
      setEditing(null);
      toast.success("Material updated");
      router.refresh();
    } catch {
      toast.error("Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/teacher/materials?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Unable to delete material");
      return;
    }
    toast.success("Study material removed");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Study Materials
        </h1>
        <p className="text-sm text-[#64748B]">
          Upload lecture notes, presentations, past papers, or curated links for your assigned classes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Upload Resource</CardTitle>
          </CardHeader>
          <CardContent>
            {pairs.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No subject assignments found yet.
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
                  <Label>Title</Label>
                  <Input
                    placeholder="Week 4: Graph Shortest Path Algorithms"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select
                    value={category}
                    onValueChange={(v) => setCategory(v as StudyMaterialCategory)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(MATERIAL_CATEGORY_LABELS).map(([k, lbl]) => (
                        <SelectItem key={k} value={k}>
                          {lbl}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Notes about this material..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Attach File (PDF, PPT/PPTX, DOC/DOCX, TXT, PNG/JPG)</Label>
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg,.jpeg"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>External Link (optional or for Reference Links)</Label>
                  <Input
                    type="url"
                    placeholder="https://..."
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
                  <Label htmlFor="publish-switch" className="text-xs font-medium">
                    Publish immediately to enrolled students
                  </Label>
                  <Switch
                    id="publish-switch"
                    checked={isPublished}
                    onCheckedChange={setIsPublished}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={saving}>
                  <Plus className="h-4 w-4" />
                  {saving ? "Uploading..." : "Upload Study Material"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {materials.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No materials uploaded yet"
              description="Uploaded notes, slides, and references will appear here."
            />
          ) : (
            materials.map((mat) => {
              const pair = pairMap.get(`${mat.class_id}::${mat.subject_id}`);
              return (
                <Card key={mat.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="default">
                            {MATERIAL_CATEGORY_LABELS[mat.category]}
                          </Badge>
                          <Badge variant="outline">
                            {pair?.subjectCode} · {pair?.className}
                          </Badge>
                          <Badge variant={mat.is_published ? "success" : "secondary"}>
                            {mat.is_published ? "Published" : "Draft"}
                          </Badge>
                        </div>
                        <h3 className="mt-2 text-base font-semibold text-[#0F172A]">
                          {mat.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditing(mat);
                            setEditForm({
                              title: mat.title,
                              description: mat.description || "",
                              category: mat.category,
                              externalUrl: mat.external_url || "",
                              isPublished: mat.is_published,
                            });
                          }}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(mat.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>

                    {mat.description ? (
                      <p className="text-sm text-[#475569]">{mat.description}</p>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[#64748B]">
                        Posted {formatDate(mat.published_at)}
                        {mat.file_size ? ` · ${formatFileSize(mat.file_size)}` : ""}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {mat.file_path ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setPreviewItem(mat)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                              <a
                                href={`/api/files/download?bucket=study-materials&id=${mat.id}`}
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download
                              </a>
                            </Button>
                          </>
                        ) : null}
                        {mat.external_url ? (
                          <Button variant="outline" size="sm" asChild>
                            <a
                              href={mat.external_url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Open Link
                            </a>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Edit Modal */}
      <Dialog open={Boolean(editing)} onOpenChange={() => setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Study Material</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input
                value={editForm.title}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, title: e.target.value }))
                }
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={editForm.category}
                onValueChange={(v) =>
                  setEditForm((p) => ({
                    ...p,
                    category: v as StudyMaterialCategory,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(MATERIAL_CATEGORY_LABELS).map(([k, lbl]) => (
                    <SelectItem key={k} value={k}>
                      {lbl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>External Link</Label>
              <Input
                value={editForm.externalUrl}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, externalUrl: e.target.value }))
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Published</Label>
              <Switch
                checked={editForm.isPublished}
                onCheckedChange={(v) =>
                  setEditForm((p) => ({ ...p, isPublished: v }))
                }
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {previewItem ? (
        <FilePreviewDialog
          open={Boolean(previewItem)}
          onOpenChange={(o) => !o && setPreviewItem(null)}
          title={previewItem.title}
          bucket="study-materials"
          recordId={previewItem.id}
          fileName={previewItem.file_name}
          mimeType={previewItem.mime_type}
        />
      ) : null}
    </div>
  );
}
