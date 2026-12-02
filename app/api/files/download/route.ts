import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getSignedUrl, type PrivateBucket } from "@/lib/storage";

const ALLOWED_BUCKETS: PrivateBucket[] = [
  "study-materials",
  "course-outlines",
  "assignment-attachments",
  "student-submissions",
  "fee-attachments",
];

export async function GET(request: Request) {
  const auth = await requireApiAuth([
    "institution_admin",
    "teacher",
    "student",
  ]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket") as PrivateBucket | null;
  const recordId = searchParams.get("id");
  const preview = searchParams.get("preview") === "1";
  const format = searchParams.get("format");

  if (!bucket || !ALLOWED_BUCKETS.includes(bucket) || !recordId) {
    return NextResponse.json(
      { error: "Invalid file request parameters." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  let filePath: string | null = null;
  let fileName: string | null = null;

  // Query via user's RLS-enforced Supabase client so tenant, enrollment,
  // assignment, and published status policies strictly authorize access.
  if (bucket === "study-materials") {
    const { data } = await supabase
      .from("study_materials")
      .select("file_path, file_name")
      .eq("id", recordId)
      .maybeSingle();
    filePath = data?.file_path ?? null;
    fileName = data?.file_name ?? null;
  } else if (bucket === "course-outlines") {
    const { data } = await supabase
      .from("course_outlines")
      .select("file_path, file_name")
      .eq("id", recordId)
      .maybeSingle();
    filePath = data?.file_path ?? null;
    fileName = data?.file_name ?? null;
  } else if (bucket === "assignment-attachments") {
    const { data } = await supabase
      .from("assignments")
      .select("file_path, file_name")
      .eq("id", recordId)
      .maybeSingle();
    filePath = data?.file_path ?? null;
    fileName = data?.file_name ?? null;
  } else if (bucket === "student-submissions") {
    const { data } = await supabase
      .from("assignment_submissions")
      .select("file_path, file_name")
      .eq("id", recordId)
      .maybeSingle();
    filePath = data?.file_path ?? null;
    fileName = data?.file_name ?? null;
  } else if (bucket === "fee-attachments") {
    const { data } = await supabase
      .from("fee_notices")
      .select("file_path, file_name")
      .eq("id", recordId)
      .maybeSingle();
    filePath = data?.file_path ?? null;
    fileName = data?.file_name ?? null;
  }

  if (!filePath) {
    return NextResponse.json(
      { error: "File not found or you do not have permission to access it." },
      { status: 404 }
    );
  }

  try {
    const signedUrl = await getSignedUrl(
      bucket,
      filePath,
      preview ? undefined : fileName || undefined
    );
    if (format === "json") {
      return NextResponse.json({ url: signedUrl, fileName });
    }
    return NextResponse.redirect(signedUrl);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to generate download URL.",
      },
      { status: 500 }
    );
  }
}
