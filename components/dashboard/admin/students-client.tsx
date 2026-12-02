"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Edit3,
  Eye,
  GraduationCap,
  Plus,
  Search,
  UserCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import type { Profile } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";

interface DeptOption {
  id: string;
  name: string;
  code: string;
}

interface ClassOption {
  id: string;
  name: string;
  department_id: string;
  semester: string;
}

interface EnrollmentRow {
  id: string;
  student_id: string;
  class_id: string;
  status: string;
}

const PAGE_SIZE = 10;

export function StudentsClient({
  initialStudents,
  departments,
  classes,
  enrollments,
}: {
  initialStudents: Profile[];
  departments: DeptOption[];
  classes: ClassOption[];
  enrollments: EnrollmentRow[];
}) {
  const router = useRouter();
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [viewing, setViewing] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);
  const [provisionedCreds, setProvisionedCreds] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const [addForm, setAddForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    departmentId: "",
    classId: "",
    registrationNumber: "",
    rollNumber: "",
    semester: "",
    provisioningMode: "password" as "password" | "invite",
    temporaryPassword: "",
  });

  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    departmentId: "",
    classId: "",
    registrationNumber: "",
    rollNumber: "",
    semester: "",
    status: "active" as "active" | "inactive",
  });

  const deptMap = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  );
  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c])),
    [classes]
  );
  const enrollmentByStudent = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const en of enrollments) {
      const arr = map.get(en.student_id) || [];
      arr.push(en.class_id);
      map.set(en.student_id, arr);
    }
    return map;
  }, [enrollments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (deptFilter !== "all" && s.department_id !== deptFilter) return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (classFilter !== "all") {
        const clsIds = enrollmentByStudent.get(s.id) || [];
        if (!clsIds.includes(classFilter)) return false;
      }
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.roll_number || "").toLowerCase().includes(q) ||
        (s.registration_number || "").toLowerCase().includes(q)
      );
    });
  }, [students, search, deptFilter, classFilter, statusFilter, enrollmentByStudent]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function openEdit(student: Profile) {
    const enrolledClasses = enrollmentByStudent.get(student.id) || [];
    setEditing(student);
    setEditForm({
      fullName: student.full_name,
      phone: student.phone || "",
      departmentId: student.department_id || "",
      classId: enrolledClasses[0] || "",
      registrationNumber: student.registration_number || "",
      rollNumber: student.roll_number || "",
      semester: student.semester || "",
      status: student.status,
    });
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "student",
          ...addForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to add student");
        return;
      }
      setStudents((prev) => [json.profile, ...prev]);
      setAddOpen(false);
      if (json.temporaryPassword) {
        setProvisionedCreds({
          email: json.profile.email,
          password: json.temporaryPassword,
        });
      }
      setAddForm({
        fullName: "",
        email: "",
        phone: "",
        departmentId: "",
        classId: "",
        registrationNumber: "",
        rollNumber: "",
        semester: "",
        provisioningMode: "password",
        temporaryPassword: "",
      });
      toast.success(
        json.provisioningMode === "invite"
          ? "Invitation sent to student"
          : "Student account provisioned"
      );
      router.refresh();
    } catch {
      toast.error("Network error adding student");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          ...editForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to update student");
        return;
      }
      setStudents((prev) =>
        prev.map((s) => (s.id === editing.id ? json.profile : s))
      );
      setEditing(null);
      toast.success("Student updated");
      router.refresh();
    } catch {
      toast.error("Failed to update student");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatus(student: Profile) {
    const nextStatus = student.status === "active" ? "inactive" : "active";
    try {
      const res = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: student.id,
          fullName: student.full_name,
          phone: student.phone,
          departmentId: student.department_id,
          registrationNumber: student.registration_number,
          rollNumber: student.roll_number,
          semester: student.semester,
          status: nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to update status");
        return;
      }
      setStudents((prev) =>
        prev.map((s) => (s.id === student.id ? json.profile : s))
      );
      toast.success(`Student marked ${nextStatus}`);
    } catch {
      toast.error("Failed to update status");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Student Management
          </h1>
          <p className="text-sm text-[#64748B]">
            Add, enroll, search, edit, and manage student accounts across departments and classes.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Student
        </Button>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <CardTitle className="text-base">
            Student Directory ({filtered.length})
          </CardTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
              <Input
                placeholder="Search name, roll #, email..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>

            <Select
              value={deptFilter}
              onValueChange={(v) => {
                setDeptFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={classFilter}
              onValueChange={(v) => {
                setClassFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {paginated.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No students found"
              description="Add a student or adjust your department, class, or search filters."
              action={
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add First Student
                </Button>
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Reg / Roll No</TableHead>
                    <TableHead>Department &amp; Class</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((student) => {
                    const dept = student.department_id
                      ? deptMap.get(student.department_id)
                      : null;
                    const clsIds = enrollmentByStudent.get(student.id) || [];
                    const clsNames = clsIds
                      .map((id) => classMap.get(id)?.name)
                      .filter(Boolean);
                    return (
                      <TableRow key={student.id}>
                        <TableCell>
                          <div className="font-medium text-[#0F172A]">
                            {student.full_name}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {student.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-medium text-[#0F172A]">
                            {student.roll_number || "—"}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {student.registration_number || "No Reg #"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-medium text-[#0F172A]">
                            {dept ? `${dept.code} · ${student.semester || ""}` : student.semester || "Unassigned"}
                          </div>
                          <div className="text-xs text-[#64748B] truncate max-w-[230px]">
                            {clsNames.length > 0 ? clsNames.join(", ") : "No class enrolled"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              student.status === "active"
                                ? "success"
                                : "secondary"
                            }
                          >
                            {student.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="View profile"
                              onClick={() => setViewing(student)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Edit student"
                              onClick={() => openEdit(student)}
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={
                                student.status === "active"
                                  ? "Deactivate account"
                                  : "Activate account"
                              }
                              onClick={() => handleQuickStatus(student)}
                            >
                              {student.status === "active" ? (
                                <UserX className="h-4 w-4 text-red-600" />
                              ) : (
                                <UserCheck className="h-4 w-4 text-emerald-600" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <Pagination
                page={page}
                totalPages={totalPages}
                totalItems={filtered.length}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Add Student Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add Student</DialogTitle>
            <DialogDescription>
              Provision a student account directly or send an email onboarding invitation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddStudent} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="st-name">Full Name</Label>
                <Input
                  id="st-name"
                  value={addForm.fullName}
                  onChange={(e) =>
                    setAddForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="st-email">Email Address</Label>
                <Input
                  id="st-email"
                  type="email"
                  value={addForm.email}
                  onChange={(e) =>
                    setAddForm((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="st-reg">Registration No.</Label>
                <Input
                  id="st-reg"
                  placeholder="REG-2026-001"
                  value={addForm.registrationNumber}
                  onChange={(e) =>
                    setAddForm((p) => ({
                      ...p,
                      registrationNumber: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="st-roll">Roll Number</Label>
                <Input
                  id="st-roll"
                  placeholder="BSCS-5A-01"
                  value={addForm.rollNumber}
                  onChange={(e) =>
                    setAddForm((p) => ({ ...p, rollNumber: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="st-sem">Semester</Label>
                <Input
                  id="st-sem"
                  placeholder="Semester 5"
                  value={addForm.semester}
                  onChange={(e) =>
                    setAddForm((p) => ({ ...p, semester: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={addForm.departmentId}
                  onValueChange={(v) =>
                    setAddForm((p) => ({ ...p, departmentId: v }))
                  }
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
                <Label>Assign Class</Label>
                <Select
                  value={addForm.classId}
                  onValueChange={(v) => setAddForm((p) => ({ ...p, classId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select class (optional)" />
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
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-3">
              <div className="space-y-1.5">
                <Label>Account Provisioning Method</Label>
                <Select
                  value={addForm.provisioningMode}
                  onValueChange={(v) =>
                    setAddForm((p) => ({
                      ...p,
                      provisioningMode: v as "password" | "invite",
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="password">
                      Provision directly with temporary password
                    </SelectItem>
                    <SelectItem value="invite">
                      Send email invite link
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {addForm.provisioningMode === "password" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="st-pass">
                    Temporary Password (leave blank to auto-generate)
                  </Label>
                  <Input
                    id="st-pass"
                    type="text"
                    placeholder="Minimum 8 characters"
                    value={addForm.temporaryPassword}
                    onChange={(e) =>
                      setAddForm((p) => ({
                        ...p,
                        temporaryPassword: e.target.value,
                      }))
                    }
                  />
                </div>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Create Student"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Student Modal */}
      <Dialog open={Boolean(editing)} onOpenChange={() => setEditing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Student</DialogTitle>
            <DialogDescription>{editing?.email}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateStudent} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input
                  value={editForm.fullName}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(v) =>
                    setEditForm((p) => ({
                      ...p,
                      status: v as "active" | "inactive",
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Registration No.</Label>
                <Input
                  value={editForm.registrationNumber}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      registrationNumber: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Roll Number</Label>
                <Input
                  value={editForm.rollNumber}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, rollNumber: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Semester</Label>
                <Input
                  value={editForm.semester}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, semester: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={editForm.departmentId}
                  onValueChange={(v) =>
                    setEditForm((p) => ({ ...p, departmentId: v }))
                  }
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
                <Label>Enroll in Class</Label>
                <Select
                  value={editForm.classId}
                  onValueChange={(v) => setEditForm((p) => ({ ...p, classId: v }))}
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

      {/* View Student Profile Modal */}
      <Dialog open={Boolean(viewing)} onOpenChange={() => setViewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewing?.full_name}</DialogTitle>
            <DialogDescription>{viewing?.email}</DialogDescription>
          </DialogHeader>
          {viewing ? (
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
              <div>
                <p className="text-xs text-[#64748B]">Registration Number</p>
                <p className="font-medium">{viewing.registration_number || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Roll Number</p>
                <p className="font-medium">{viewing.roll_number || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Department</p>
                <p className="font-medium">
                  {viewing.department_id
                    ? deptMap.get(viewing.department_id)?.name || "—"
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Semester</p>
                <p className="font-medium">{viewing.semester || "—"}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-[#64748B]">Enrolled Classes</p>
                <p className="font-medium">
                  {(enrollmentByStudent.get(viewing.id) || [])
                    .map((id) => classMap.get(id)?.name)
                    .filter(Boolean)
                    .join(", ") || "Not enrolled in any class"}
                </p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* One-time Provisioned Credentials Modal */}
      <Dialog
        open={Boolean(provisionedCreds)}
        onOpenChange={() => setProvisionedCreds(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Student Account Provisioned</DialogTitle>
            <DialogDescription>
              Share these sign-in credentials securely with the student. This temporary password is shown only once.
            </DialogDescription>
          </DialogHeader>
          {provisionedCreds ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2 text-sm">
              <div>
                <span className="text-xs text-[#64748B]">Email:</span>
                <p className="font-mono font-medium">{provisionedCreds.email}</p>
              </div>
              <div>
                <span className="text-xs text-[#64748B]">Temporary Password:</span>
                <p className="font-mono font-semibold text-[#2563EB]">
                  {provisionedCreds.password}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Email: ${provisionedCreds.email}\nPassword: ${provisionedCreds.password}`
                  );
                  toast.success("Copied to clipboard");
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Credentials
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
