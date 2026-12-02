import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications";
import {
  questionReplySchema,
  subjectQuestionSchema,
} from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(["student", "teacher", "institution_admin"]);
  if (!auth.ok) return auth.response;

  const { profile } = auth.ctx;
  const institutionId = profile.institution_id!;

  let body: { action?: "question" | "reply"; payload?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const supabase = await createClient();

  if (body.action === "question") {
    if (profile.role !== "student") {
      return NextResponse.json(
        { error: "Only enrolled students can start a subject question." },
        { status: 403 }
      );
    }

    const parsed = subjectQuestionSchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("subject_questions")
      .insert({
        institution_id: institutionId,
        subject_id: parsed.data.subjectId,
        class_id: parsed.data.classId,
        student_id: profile.id,
        title: parsed.data.title,
        body: parsed.data.body,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, data });
  }

  if (body.action === "reply") {
    const parsed = questionReplySchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { data: q } = await supabase
      .from("subject_questions")
      .select("id, student_id, title")
      .eq("id", parsed.data.questionId)
      .eq("institution_id", institutionId)
      .maybeSingle();

    if (!q) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("question_replies")
      .insert({
        institution_id: institutionId,
        question_id: parsed.data.questionId,
        author_id: profile.id,
        body: parsed.data.body,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    if (profile.role === "teacher" && q.student_id !== profile.id) {
      await createNotification({
        institutionId,
        createdBy: profile.id,
        type: "question_reply",
        title: `Faculty Replied: ${q.title}`,
        message: `${profile.full_name} replied to your subject question.`,
        linkUrl: "/student/subjects",
        targetScope: "user",
        targetUserId: q.student_id,
      });
    }

    return NextResponse.json({ ok: true, data });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

const resolveSchema = z.object({
  questionId: z.string().uuid(),
  isResolved: z.boolean(),
});

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(["student", "teacher", "institution_admin"]);
  if (!auth.ok) return auth.response;

  const institutionId = auth.ctx.profile.institution_id!;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subject_questions")
    .update({ is_resolved: parsed.data.isResolved })
    .eq("id", parsed.data.questionId)
    .eq("institution_id", institutionId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, data });
}
