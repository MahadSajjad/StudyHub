"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Layers, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { AcademicClass, Department, Program, Subject } from "@/types/database";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";

export function AcademicsClient({
  departments,
  programs,
  classes,
  subjects,
  teachers,
  students,
  teacherAssignments,
  studentEnrollments,
}: {
  departments: Department[];
  programs: Program[];
  classes: AcademicClass[];
  subjects: Subject[];
  teachers: { id: string; full_name: string; email: string }[];
  students: { id: string; full_name: string; roll_number: string | null; email: string }[];
  teacherAssignments: { id: string; teacher_id: string; class_id: string; subject_id: string }[];
  studentEnrollments: { id: string; student_id: string; class_id: string; status: string }[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const [deptForm, setDeptForm] = useState({ name: "", code: "", description: "" });
  const [progForm, setProgForm] = useState({
    departmentId: "",
    name: "",
    code: "",
    durationSemesters: "8",
  });
  const [classForm, setClassForm] = useState({
    departmentId: "",
    programId: "",
    name: "",
    semester: "Semester 1",
    section: "Section A",
    academicYear: "2026-2027",
  });
  const [subjForm, setSubjForm] = useState({
    departmentId: "",
    code: "",
    name: "",
    creditHours: "3",
    description: "",
  });
  const [taForm, setTaForm] = useState({ teacherId: "", classId: "", subjectId: "" });
  const [seForm, setSeForm] = useState({ studentId: "", classId: "" });

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const progMap = useMemo(() => new Map(programs.map((p) => [p.id, p])), [programs]);
  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const subjMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  async function createResource(resource: string, payload: unknown, reset: () => void) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/academics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resource, payload }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to save record");
        return;
      }
      reset();
      toast.success("Created successfully");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function deleteResource(resource: string, id: string) {
    const res = await fetch(
      `/api/admin/academics?resource=${encodeURIComponent(resource)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Unable to delete");
      return;
    }
    toast.success("Removed");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Academic Structure
        </h1>
        <p className="text-sm text-[#64748B]">
          Configure departments, programs, classes, subjects, teacher assignments, and student enrollments.
        </p>
      </div>

      <Tabs defaultValue="departments">
        <TabsList>
          <TabsTrigger value="departments">Departments ({departments.length})</TabsTrigger>
          <TabsTrigger value="programs">Programs ({programs.length})</TabsTrigger>
          <TabsTrigger value="classes">Classes ({classes.length})</TabsTrigger>
          <TabsTrigger value="subjects">Subjects ({subjects.length})</TabsTrigger>
          <TabsTrigger value="assignments">Teacher Assignments ({teacherAssignments.length})</TabsTrigger>
          <TabsTrigger value="enrollments">Student Enrollments ({studentEnrollments.length})</TabsTrigger>
        </TabsList>

        {/* Departments */}
        <TabsContent value="departments" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle>Add Department</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createResource("department", deptForm, () =>
                    setDeptForm({ name: "", code: "", description: "" })
                  );
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label>Department Name</Label>
                  <Input
                    placeholder="Computer Science"
                    value={deptForm.name}
                    onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Code</Label>
                  <Input
                    placeholder="CS"
                    value={deptForm.code}
                    onChange={(e) => setDeptForm((p) => ({ ...p, code: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Input
                    placeholder="Optional overview"
                    value={deptForm.description}
                    onChange={(e) =>
                      setDeptForm((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                </div>
                <Button type="submit" className="w-full" disabled={saving}>
                  <Plus className="h-4 w-4" /> Create Department
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Departments</CardTitle>
            </CardHeader>
            <CardContent>
              {departments.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No departments yet"
                  description="Create your first academic department."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {departments.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell>
                          <Badge variant="default">{d.code}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{d.name}</div>
                          {d.description ? (
                            <div className="text-xs text-[#64748B]">{d.description}</div>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteResource("department", d.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Programs */}
        <TabsContent value="programs" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle>Add Program</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createResource("program", progForm, () =>
                    setProgForm({ departmentId: "", name: "", code: "", durationSemesters: "8" })
                  );
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Select
                    value={progForm.departmentId}
                    onValueChange={(v) => setProgForm((p) => ({ ...p, departmentId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.code} — {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Program Name</Label>
                  <Input
                    placeholder="BS Computer Science"
                    value={progForm.name}
                    onChange={(e) => setProgForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Code</Label>
                    <Input
                      placeholder="BSCS"
                      value={progForm.code}
                      onChange={(e) => setProgForm((p) => ({ ...p, code: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Semesters</Label>
                    <Input
                      type="number"
                      min={1}
                      max={16}
                      value={progForm.durationSemesters}
                      onChange={(e) =>
                        setProgForm((p) => ({ ...p, durationSemesters: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={saving || !progForm.departmentId}>
                  <Plus className="h-4 w-4" /> Create Program
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Academic Programs</CardTitle>
            </CardHeader>
            <CardContent>
              {programs.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No programs yet"
                  description="Add degree programs under your departments."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Program</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {programs.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <Badge variant="outline">{p.code}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{p.name}</div>
                          <div className="text-xs text-[#64748B]">
                            {p.duration_semesters} semesters
                          </div>
                        </TableCell>
                        <TableCell>{deptMap.get(p.department_id)?.name}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteResource("program", p.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Classes */}
        <TabsContent value="classes" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle>Create Class</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createResource("class", { ...classForm, isActive: true }, () =>
                    setClassForm({
                      departmentId: "",
                      programId: "",
                      name: "",
                      semester: "Semester 1",
                      section: "Section A",
                      academicYear: "2026-2027",
                    })
                  );
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Select
                    value={classForm.departmentId}
                    onValueChange={(v) => setClassForm((p) => ({ ...p, departmentId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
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
                <div className="space-y-1.5">
                  <Label>Program (optional)</Label>
                  <Select
                    value={classForm.programId}
                    onValueChange={(v) => setClassForm((p) => ({ ...p, programId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select program" />
                    </SelectTrigger>
                    <SelectContent>
                      {programs.map((pr) => (
                        <SelectItem key={pr.id} value={pr.id}>
                          {pr.code} — {pr.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Class Display Name</Label>
                  <Input
                    placeholder="BSCS — Semester 5 — Section A"
                    value={classForm.name}
                    onChange={(e) => setClassForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Semester</Label>
                    <Input
                      value={classForm.semester}
                      onChange={(e) =>
                        setClassForm((p) => ({ ...p, semester: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Section</Label>
                    <Input
                      value={classForm.section}
                      onChange={(e) =>
                        setClassForm((p) => ({ ...p, section: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Academic Year</Label>
                  <Input
                    value={classForm.academicYear}
                    onChange={(e) =>
                      setClassForm((p) => ({ ...p, academicYear: e.target.value }))
                    }
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={saving || !classForm.departmentId}>
                  <Plus className="h-4 w-4" /> Create Class
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Active Classes</CardTitle>
            </CardHeader>
            <CardContent>
              {classes.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No classes configured"
                  description="Create classes for each semester and section."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Class Name</TableHead>
                      <TableHead>Department / Program</TableHead>
                      <TableHead>Academic Year</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {classes.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell className="text-xs text-[#64748B]">
                          {deptMap.get(c.department_id)?.code}
                          {c.program_id ? ` · ${progMap.get(c.program_id)?.code}` : ""}
                        </TableCell>
                        <TableCell className="text-xs">{c.academic_year}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteResource("class", c.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subjects */}
        <TabsContent value="subjects" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle>Add Subject</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createResource("subject", subjForm, () =>
                    setSubjForm({
                      departmentId: "",
                      code: "",
                      name: "",
                      creditHours: "3",
                      description: "",
                    })
                  );
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Select
                    value={subjForm.departmentId}
                    onValueChange={(v) => setSubjForm((p) => ({ ...p, departmentId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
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
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Subject Code</Label>
                    <Input
                      placeholder="CS-301"
                      value={subjForm.code}
                      onChange={(e) => setSubjForm((p) => ({ ...p, code: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Credit Hours</Label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={subjForm.creditHours}
                      onChange={(e) =>
                        setSubjForm((p) => ({ ...p, creditHours: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Subject Title</Label>
                  <Input
                    placeholder="Design and Analysis of Algorithms"
                    value={subjForm.name}
                    onChange={(e) => setSubjForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Input
                    placeholder="Brief course summary"
                    value={subjForm.description}
                    onChange={(e) =>
                      setSubjForm((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                </div>
                <Button type="submit" className="w-full" disabled={saving || !subjForm.departmentId}>
                  <Plus className="h-4 w-4" /> Create Subject
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Subjects Catalog</CardTitle>
            </CardHeader>
            <CardContent>
              {subjects.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No subjects yet"
                  description="Add academic courses and subjects."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Subject Name</TableHead>
                      <TableHead>Credits</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjects.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>
                          <Badge variant="default">{s.code}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{s.name}</div>
                          <div className="text-xs text-[#64748B]">
                            {deptMap.get(s.department_id)?.name}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">{s.credit_hours} Cr</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteResource("subject", s.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Teacher Assignments */}
        <TabsContent value="assignments" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle>Assign Teacher to Subject</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createResource("teacher_assignment", taForm, () =>
                    setTaForm({ teacherId: "", classId: "", subjectId: "" })
                  );
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label>Teacher</Label>
                  <Select
                    value={taForm.teacherId}
                    onValueChange={(v) => setTaForm((p) => ({ ...p, teacherId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select faculty member" />
                    </SelectTrigger>
                    <SelectContent>
                      {teachers.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Class</Label>
                  <Select
                    value={taForm.classId}
                    onValueChange={(v) => setTaForm((p) => ({ ...p, classId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select class" />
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
                <div className="space-y-1.5">
                  <Label>Subject</Label>
                  <Select
                    value={taForm.subjectId}
                    onValueChange={(v) => setTaForm((p) => ({ ...p, subjectId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={saving || !taForm.teacherId || !taForm.classId || !taForm.subjectId}
                >
                  <Plus className="h-4 w-4" /> Assign Teacher
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Faculty Assignments</CardTitle>
            </CardHeader>
            <CardContent>
              {teacherAssignments.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No teacher assignments yet"
                  description="Assign teachers to classes and subjects."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Teacher</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teacherAssignments.map((ta) => (
                      <TableRow key={ta.id}>
                        <TableCell className="font-medium">
                          {teacherMap.get(ta.teacher_id)?.full_name || "Teacher"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {classMap.get(ta.class_id)?.name}
                        </TableCell>
                        <TableCell className="text-xs">
                          {subjMap.get(ta.subject_id)?.code} —{" "}
                          {subjMap.get(ta.subject_id)?.name}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteResource("teacher_assignment", ta.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Student Enrollments */}
        <TabsContent value="enrollments" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle>Enroll Student in Class</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createResource("student_enrollment", seForm, () =>
                    setSeForm({ studentId: "", classId: "" })
                  );
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label>Student</Label>
                  <Select
                    value={seForm.studentId}
                    onValueChange={(v) => setSeForm((p) => ({ ...p, studentId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select student" />
                    </SelectTrigger>
                    <SelectContent>
                      {students.map((st) => (
                        <SelectItem key={st.id} value={st.id}>
                          {st.full_name} {st.roll_number ? `(${st.roll_number})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Class</Label>
                  <Select
                    value={seForm.classId}
                    onValueChange={(v) => setSeForm((p) => ({ ...p, classId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select class" />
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
                <Button
                  type="submit"
                  className="w-full"
                  disabled={saving || !seForm.studentId || !seForm.classId}
                >
                  <Plus className="h-4 w-4" /> Enroll Student
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Class Enrollments</CardTitle>
            </CardHeader>
            <CardContent>
              {studentEnrollments.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No enrollments yet"
                  description="Enroll students into active classes."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Roll No</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {studentEnrollments.map((en) => {
                      const st = studentMap.get(en.student_id);
                      return (
                        <TableRow key={en.id}>
                          <TableCell className="font-medium">
                            {st?.full_name || "Student"}
                          </TableCell>
                          <TableCell className="text-xs text-[#64748B]">
                            {st?.roll_number || "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            {classMap.get(en.class_id)?.name}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteResource("student_enrollment", en.id)}
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
