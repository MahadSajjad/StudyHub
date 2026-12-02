"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FilePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  bucket:
    | "study-materials"
    | "course-outlines"
    | "assignment-attachments"
    | "student-submissions"
    | "fee-attachments";
  recordId: string;
  fileName?: string | null;
  mimeType?: string | null;
}

export function FilePreviewDialog({
  open,
  onOpenChange,
  title,
  bucket,
  recordId,
  fileName,
  mimeType,
}: FilePreviewDialogProps) {
  const requestKey = open && recordId ? `${bucket}:${recordId}` : null;
  const [result, setResult] = useState<{
    key: string;
    url: string | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!requestKey) return;
    let active = true;

    fetch(
      `/api/files/download?bucket=${encodeURIComponent(bucket)}&id=${encodeURIComponent(
        recordId
      )}&preview=1&format=json`
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load file preview");
        if (active) {
          setResult({ key: requestKey, url: data.url, error: null });
        }
      })
      .catch((err) => {
        if (active) {
          setResult({
            key: requestKey,
            url: null,
            error: err instanceof Error ? err.message : "Preview unavailable",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [requestKey, bucket, recordId]);

  const loading = Boolean(requestKey && result?.key !== requestKey);
  const url = result?.key === requestKey ? result.url : null;
  const error = result?.key === requestKey ? result.error : null;

  const isPdf = mimeType?.includes("pdf") || fileName?.toLowerCase().endsWith(".pdf");
  const isImage = mimeType?.startsWith("image/");
  const isText = mimeType === "text/plain" || fileName?.toLowerCase().endsWith(".txt");

  const downloadHref = `/api/files/download?bucket=${encodeURIComponent(
    bucket
  )}&id=${encodeURIComponent(recordId)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="truncate">{title}</DialogTitle>
          <DialogDescription className="truncate">
            {fileName || "Document preview"}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-[380px] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center overflow-hidden">
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-[#64748B]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading secure preview...
            </div>
          ) : error ? (
            <div className="p-6 text-center text-sm text-red-600">{error}</div>
          ) : url && (isPdf || isText) ? (
            <iframe
              src={url}
              title={title}
              className="h-[65vh] w-full bg-white"
            />
          ) : url && isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={title}
              className="max-h-[65vh] w-auto object-contain"
            />
          ) : (
            <div className="p-8 text-center space-y-3">
              <FileText className="mx-auto h-10 w-10 text-[#64748B]" />
              <p className="text-sm text-[#475569]">
                Inline browser preview is not supported for this file format. Download the file directly to view it.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          {url ? (
            <Button variant="outline" asChild>
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                Open in Tab
              </a>
            </Button>
          ) : null}
          <Button asChild>
            <a href={downloadHref}>
              <Download className="h-4 w-4" />
              Download File
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
