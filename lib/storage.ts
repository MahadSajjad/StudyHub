import { createAdminClient } from "@/lib/supabase/admin";

export type PrivateBucket =
  | "study-materials"
  | "course-outlines"
  | "assignment-attachments"
  | "student-submissions"
  | "fee-attachments";

export type PublicBucket = "institution-logos" | "event-images";

export type StorageBucket = PrivateBucket | PublicBucket;

const BUCKET_LIMITS: Record<
  StorageBucket,
  { maxBytes: number; allowedTypes: string[]; label: string }
> = {
  "study-materials": {
    maxBytes: 25 * 1024 * 1024,
    label: "25 MB",
    allowedTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/plain",
      "image/png",
      "image/jpeg",
    ],
  },
  "course-outlines": {
    maxBytes: 15 * 1024 * 1024,
    label: "15 MB",
    allowedTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
  "assignment-attachments": {
    maxBytes: 20 * 1024 * 1024,
    label: "20 MB",
    allowedTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/zip",
      "application/x-zip-compressed",
      "text/plain",
      "image/png",
      "image/jpeg",
    ],
  },
  "student-submissions": {
    maxBytes: 20 * 1024 * 1024,
    label: "20 MB",
    allowedTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/zip",
      "application/x-zip-compressed",
      "text/plain",
      "image/png",
      "image/jpeg",
    ],
  },
  "fee-attachments": {
    maxBytes: 10 * 1024 * 1024,
    label: "10 MB",
    allowedTypes: ["application/pdf", "image/png", "image/jpeg"],
  },
  "institution-logos": {
    maxBytes: 5 * 1024 * 1024,
    label: "5 MB",
    allowedTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
  },
  "event-images": {
    maxBytes: 5 * 1024 * 1024,
    label: "5 MB",
    allowedTypes: ["image/png", "image/jpeg", "image/webp"],
  },
};

const EXTENSION_MIME_FALLBACK: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  zip: "application/zip",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

export function sanitizeFileName(fileName: string): string {
  const cleaned = fileName
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "document";
}

export function validateUploadFile(file: File, bucket: StorageBucket) {
  const rules = BUCKET_LIMITS[bucket];
  if (file.size <= 0) {
    return { ok: false as const, error: "Uploaded file is empty." };
  }
  if (file.size > rules.maxBytes) {
    return {
      ok: false as const,
      error: `File exceeds maximum allowed size of ${rules.label}.`,
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const resolvedMime =
    file.type && file.type !== "application/octet-stream"
      ? file.type
      : EXTENSION_MIME_FALLBACK[ext] || "";

  if (!rules.allowedTypes.includes(resolvedMime)) {
    return {
      ok: false as const,
      error: `Unsupported file type (${resolvedMime || ext || "unknown"}).`,
    };
  }

  return { ok: true as const, mimeType: resolvedMime };
}

export async function uploadStorageFile(params: {
  bucket: StorageBucket;
  institutionId: string;
  folderScope: string;
  file: File;
}) {
  const validation = validateUploadFile(params.file, params.bucket);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const safeName = sanitizeFileName(params.file.name);
  const path = `${params.institutionId}/${params.folderScope}/${Date.now()}-${safeName}`;
  const buffer = Buffer.from(await params.file.arrayBuffer());

  const admin = createAdminClient();
  const { error } = await admin.storage
    .from(params.bucket)
    .upload(path, buffer, {
      contentType: validation.mimeType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  return {
    path,
    fileName: params.file.name,
    fileSize: params.file.size,
    mimeType: validation.mimeType,
  };
}

export async function removeStorageFile(bucket: StorageBucket, path?: string | null) {
  if (!path) return;
  const admin = createAdminClient();
  await admin.storage.from(bucket).remove([path]);
}

export async function getSignedUrl(
  bucket: PrivateBucket,
  path: string,
  downloadName?: string
): Promise<string> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, 120, downloadName ? { download: downloadName } : undefined);

  if (error || !data?.signedUrl) {
    throw new Error("Could not generate secure download link.");
  }

  return data.signedUrl;
}

export function getPublicBucketUrl(bucket: PublicBucket, path: string): string {
  const admin = createAdminClient();
  const { data } = admin.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
