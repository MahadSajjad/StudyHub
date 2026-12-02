"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  cn,
  formatDate,
  formatFileSize,
  MATERIAL_CATEGORY_LABELS,
} from "@/lib/utils";
import type { StudyMaterial, StudyMaterialCategory } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { FilePreviewDialog } from "@/components/shared/file-preview-dialog";

export type StudentMaterialItem = StudyMaterial & {
  subjectCode: string;
  subjectName: string;
  teacherName: string;
};

export function StudentMaterialsClient({
  materials,
  savedIds,
  showHeader = true,
  savedOnlyTitle = false,
}: {
  materials: StudentMaterialItem[];
  savedIds: string[];
  showHeader?: boolean;
  savedOnlyTitle?: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [bookmarked, setBookmarked] = useState<Set<string>>(new Set(savedIds));
  const [previewItem, setPreviewItem] = useState<StudentMaterialItem | null>(
    null
  );

  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of materials) {
      map.set(m.subject_id, `${m.subjectCode} — ${m.subjectName}`);
    }
    return Array.from(map.entries());
  }, [materials]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((m) => {
      if (subjectFilter !== "all" && m.subject_id !== subjectFilter) return false;
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.description || "").toLowerCase().includes(q) ||
        m.subjectName.toLowerCase().includes(q) ||
        m.subjectCode.toLowerCase().includes(q)
      );
    });
  }, [materials, search, subjectFilter, categoryFilter]);

  async function toggleBookmark(materialId: string) {
    try {
      const res = await fetch("/api/student/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studyMaterialId: materialId }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to update bookmark");
        return;
      }
      setBookmarked((prev) => {
        const next = new Set(prev);
        if (json.saved) next.add(materialId);
        else next.delete(materialId);
        return next;
      });
      toast.success(json.saved ? "Saved to bookmarks" : "Removed from bookmarks");
      router.refresh();
    } catch {
      toast.error("Request failed");
    }
  }

  return (
    <div className="space-y-5">
      {showHeader ? (
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            {savedOnlyTitle ? "Saved Resources" : "Study Materials"}
          </h1>
          <p className="text-sm text-[#64748B]">
            {savedOnlyTitle
              ? "Your bookmarked lecture notes, slides, past papers, and reference links."
              : "Search, preview, bookmark, and securely download course materials published for your enrolled classes."}
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
          <Input
            placeholder="Search by title or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={subjectFilter} onValueChange={setSubjectFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All Subjects" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Subjects</SelectItem>
            {subjectOptions.map(([id, label]) => (
              <SelectItem key={id} value={id}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {Object.entries(MATERIAL_CATEGORY_LABELS).map(([k, lbl]) => (
              <SelectItem key={k} value={k}>
                {lbl}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={
            savedOnlyTitle
              ? "No saved resources yet"
              : "No study materials found"
          }
          description={
            savedOnlyTitle
              ? "Bookmark important materials from the Study Materials library for instant access."
              : "No published materials match your current filters."
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((mat) => {
            const isSaved = bookmarked.has(mat.id);
            return (
              <Card key={mat.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">{mat.subjectCode}</Badge>
                      <Badge variant="outline">
                        {
                          MATERIAL_CATEGORY_LABELS[
                            mat.category as StudyMaterialCategory
                          ]
                        }
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleBookmark(mat.id)}
                      title={isSaved ? "Remove bookmark" : "Save resource"}
                    >
                      <Bookmark
                        className={cn(
                          "h-4 w-4",
                          isSaved
                            ? "fill-[#F97316] text-[#F97316]"
                            : "text-[#64748B]"
                        )}
                      />
                    </Button>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      {mat.title}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {mat.subjectName} · {mat.teacherName} · Published{" "}
                      {formatDate(mat.published_at)}
                      {mat.file_size
                        ? ` · ${formatFileSize(mat.file_size)}`
                        : ""}
                    </p>
                  </div>

                  {mat.description ? (
                    <p className="text-sm text-[#475569] line-clamp-2">
                      {mat.description}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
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
                        <Button size="sm" asChild>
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
                          Open Resource
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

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
