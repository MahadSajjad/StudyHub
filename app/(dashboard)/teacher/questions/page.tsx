import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  QuestionsClient,
  type QuestionThreadItem,
} from "@/components/dashboard/shared/questions-client";

export const metadata = {
  title: "Student Questions",
};

export default async function TeacherQuestionsPage() {
  const ctx = await requireRole(["teacher"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const { data: rawQuestions } = await supabase
    .from("subject_questions")
    .select(
      "*, subjects(code, name), classes(name), profiles!subject_questions_student_id_fkey(full_name), question_replies(*, profiles(full_name, role))"
    )
    .eq("institution_id", instId)
    .order("created_at", { ascending: false });

  const questions: QuestionThreadItem[] = (rawQuestions || []).map((q) => {
    const subj = Array.isArray(q.subjects) ? q.subjects[0] : q.subjects;
    const cls = Array.isArray(q.classes) ? q.classes[0] : q.classes;
    const st = Array.isArray(q.profiles) ? q.profiles[0] : q.profiles;
    const rawReplies = (
      Array.isArray(q.question_replies) ? q.question_replies : []
    ) as {
      id: string;
      author_id: string;
      body: string;
      created_at: string;
      profiles?:
        | { full_name: string; role: string }
        | { full_name: string; role: string }[]
        | null;
    }[];

    return {
      id: q.id,
      subject_id: q.subject_id,
      class_id: q.class_id,
      student_id: q.student_id,
      title: q.title,
      body: q.body,
      is_resolved: q.is_resolved,
      created_at: q.created_at,
      studentName: st?.full_name || "Student",
      subjectLabel: subj ? `${subj.code} · ${subj.name}` : "Subject",
      classLabel: cls?.name || "Class",
      replies: rawReplies
        .slice()
        .sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
        .map((r) => {
          const authProf = Array.isArray(r.profiles)
            ? r.profiles[0]
            : r.profiles;
          return {
            id: r.id,
            author_id: r.author_id,
            authorName: authProf?.full_name || "Member",
            authorRole: authProf?.role || "student",
            body: r.body,
            created_at: r.created_at,
          };
        }),
    };
  });

  return <QuestionsClient questions={questions} role="teacher" />;
}
