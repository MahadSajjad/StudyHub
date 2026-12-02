import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Download, Megaphone, User } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getStudentContextData } from "@/lib/student/queries";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StudentMaterialsClient } from "@/components/dashboard/student/materials-client";
import { StudentAssignmentsClient } from "@/components/dashboard/student/assignments-client";
import {
  QuestionsClient,
  type QuestionThreadItem,
} from "@/components/dashboard/shared/questions-client";

export default async function StudentSubjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ subjectId: string }>;
  searchParams: Promise<{ classId?: string }>;
}) {
  const { subjectId } = await params;
  const { classId: requestedClassId } = await searchParams;
  const ctx = await requireRole(["student"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const { courses } = await getStudentContextData(ctx.profile.id, instId);
  const course = courses.find(
    (c) =>
      c.subjectId === subjectId &&
      (!requestedClassId || c.classId === requestedClassId)
  );

  if (!course) {
    notFound();
  }

  const [
    outlineRes,
    materialsRes,
    savedRes,
    assignmentsRes,
    submissionsRes,
    announcementsRes,
    questionsRes,
  ] = await Promise.all([
    supabase
      .from("course_outlines")
      .select("*")
      .eq("subject_id", subjectId)
      .eq("class_id", course.classId)
      .maybeSingle(),
    supabase
      .from("study_materials")
      .select("*, subjects(code, name), profiles(full_name)")
      .eq("subject_id", subjectId)
      .eq("class_id", course.classId)
      .eq("is_published", true)
      .order("published_at", { ascending: false }),
    supabase
      .from("saved_resources")
      .select("study_material_id")
      .eq("user_id", ctx.profile.id),
    supabase
      .from("assignments")
      .select("*, subjects(code, name)")
      .eq("subject_id", subjectId)
      .eq("class_id", course.classId)
      .order("due_date", { ascending: true }),
    supabase
      .from("assignment_submissions")
      .select("*")
      .eq("student_id", ctx.profile.id),
    supabase
      .from("announcements")
      .select("*")
      .eq("institution_id", instId)
      .or(`target_scope.eq.institution,class_id.eq.${course.classId}`)
      .order("published_at", { ascending: false })
      .limit(6),
    supabase
      .from("subject_questions")
      .select(
        "*, profiles!subject_questions_student_id_fkey(full_name), question_replies(*, profiles(full_name, role))"
      )
      .eq("subject_id", subjectId)
      .eq("class_id", course.classId)
      .order("created_at", { ascending: false }),
  ]);

  const outline = outlineRes.data;
  const savedIds = (savedRes.data || []).map((s) => s.study_material_id);

  const normalizedMaterials = (materialsRes.data || []).map((m) => {
    const subj = Array.isArray(m.subjects) ? m.subjects[0] : m.subjects;
    const teacher = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    return {
      ...m,
      subjectCode: subj?.code || course.subjectCode,
      subjectName: subj?.name || course.subjectName,
      teacherName: teacher?.full_name || course.teacherName,
    };
  });

  const subByAssignment = new Map(
    (submissionsRes.data || []).map((s) => [s.assignment_id, s])
  );
  const normalizedAssignments = (assignmentsRes.data || []).map((a) => ({
    ...a,
    subjectCode: course.subjectCode,
    subjectName: course.subjectName,
    submission: subByAssignment.get(a.id) || null,
  }));

  const threads: QuestionThreadItem[] = (questionsRes.data || []).map((q) => {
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
      subjectLabel: `${course.subjectCode} · ${course.subjectName}`,
      classLabel: course.className,
      replies: rawReplies.map((r) => {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/student/subjects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A] w-fit"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Subjects
        </Link>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{course.subjectCode}</Badge>
              <Badge variant="outline">{course.className}</Badge>
              <Badge variant="secondary">{course.creditHours} Credits</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
              {course.subjectName}
            </h1>
            {course.subjectDescription ? (
              <p className="text-sm text-[#64748B] max-w-2xl">
                {course.subjectDescription}
              </p>
            ) : null}
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 shrink-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              Assigned Instructor
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
              <User className="h-4 w-4 text-[#2563EB]" />
              {course.teacherName}
            </p>
            {course.teacherDesignation ? (
              <p className="text-xs text-[#64748B]">
                {course.teacherDesignation}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <Tabs defaultValue="outline">
        <TabsList>
          <TabsTrigger value="outline">Course Outline</TabsTrigger>
          <TabsTrigger value="materials">
            Study Materials ({normalizedMaterials.length})
          </TabsTrigger>
          <TabsTrigger value="assignments">
            Assignments ({normalizedAssignments.length})
          </TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
          <TabsTrigger value="qa">Q&amp;A ({threads.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="outline">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#2563EB]" />
                {outline?.course_title || "Course Outline"}
              </CardTitle>
              {outline?.file_path ? (
                <Button variant="outline" size="sm" asChild>
                  <a
                    href={`/api/files/download?bucket=course-outlines&id=${outline.id}`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Syllabus
                  </a>
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-5">
              {!outline ? (
                <p className="text-sm text-[#64748B]">
                  Your instructor has not published a detailed outline for this subject yet.
                </p>
              ) : (
                <>
                  {outline.description ? (
                    <p className="text-sm text-[#475569]">{outline.description}</p>
                  ) : null}
                  {Array.isArray(outline.learning_objectives) &&
                  outline.learning_objectives.length > 0 ? (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                        Learning Objectives
                      </h4>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-[#475569]">
                        {outline.learning_objectives.map(
                          (obj: string, i: number) => (
                            <li key={i}>{obj}</li>
                          )
                        )}
                      </ul>
                    </div>
                  ) : null}
                  {Array.isArray(outline.weekly_topics) &&
                  outline.weekly_topics.length > 0 ? (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                        Weekly Topics
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {outline.weekly_topics.map(
                          (wk: { week: number; title: string; summary?: string }) => (
                            <div
                              key={wk.week}
                              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                            >
                              <p className="text-sm font-semibold text-[#0F172A]">
                                Week {wk.week}: {wk.title}
                              </p>
                              {wk.summary ? (
                                <p className="text-xs text-[#64748B] mt-1">
                                  {wk.summary}
                                </p>
                              ) : null}
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="materials">
          <StudentMaterialsClient
            materials={normalizedMaterials}
            savedIds={savedIds}
            showHeader={false}
          />
        </TabsContent>

        <TabsContent value="assignments">
          <StudentAssignmentsClient
            assignments={normalizedAssignments}
            showHeader={false}
          />
        </TabsContent>

        <TabsContent value="announcements" className="space-y-3">
          {(announcementsRes.data || []).length === 0 ? (
            <Card className="p-6 text-sm text-[#64748B]">
              No announcements for this subject or class.
            </Card>
          ) : (
            (announcementsRes.data || []).map((a) => (
              <Card key={a.id}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <Badge variant="default" className="capitalize">
                      <Megaphone className="h-3 w-3 mr-1" />
                      {a.category}
                    </Badge>
                    <span className="text-[#64748B]">
                      {formatDate(a.published_at)}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#0F172A]">
                    {a.title}
                  </h3>
                  <p className="text-sm text-[#475569]">{a.content}</p>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="qa">
          <QuestionsClient
            questions={threads}
            role="student"
            showHeader={false}
            options={[
              {
                key: `${course.classId}::${course.subjectId}`,
                classId: course.classId,
                subjectId: course.subjectId,
                label: `${course.subjectCode} — ${course.subjectName}`,
              },
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
