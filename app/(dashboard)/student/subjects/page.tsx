import Link from "next/link";
import { ArrowRight, BookOpen, User } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getStudentContextData } from "@/lib/student/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "My Subjects",
};

export default async function StudentSubjectsPage() {
  const ctx = await requireRole(["student"]);
  const { courses } = await getStudentContextData(
    ctx.profile.id,
    ctx.profile.institution_id!
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          My Enrolled Subjects
        </h1>
        <p className="text-sm text-[#64748B]">
          Open any subject to access its course outline, lecture materials, assignments, and subject Q&amp;A.
        </p>
      </div>

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No enrolled subjects yet"
          description="Your institution administrator will enroll you into a class and assign subjects."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Card
              key={`${course.classId}-${course.subjectId}`}
              className="flex flex-col justify-between hover:border-[#2563EB]/50 transition-colors"
            >
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="default">{course.subjectCode}</Badge>
                  <Badge variant="outline">{course.creditHours} Credits</Badge>
                </div>
                <CardTitle className="text-base">{course.subjectName}</CardTitle>
                <p className="text-xs text-[#64748B]">{course.className}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {course.subjectDescription ? (
                  <p className="text-xs text-[#475569] line-clamp-2">
                    {course.subjectDescription}
                  </p>
                ) : null}
                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <User className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>
                    {course.teacherName}
                    {course.teacherDesignation
                      ? ` · ${course.teacherDesignation}`
                      : ""}
                  </span>
                </div>
                <Button asChild size="sm" className="w-full">
                  <Link
                    href={`/student/subjects/${course.subjectId}?classId=${course.classId}`}
                  >
                    Open Subject Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
