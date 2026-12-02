"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Edit3,
  Link2,
  Plus,
  Search,
  UserCheck,
  Users,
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
}

interface SubjectOption {
  id: string;
  name: string;
  code: string;
}

interface AssignmentRow {
  id: string;
  teacher_id: string;
  class_id: string;
  subject_id: string;
}

const PAGE_SIZE = 10;

export function TeachersClient({
  initialTeachers,
  departments,
  classes,
  subjects,
  assignments,
}: {
  initialTeachers: Profile[];
  departments: DeptOption[];
  classes: ClassOption[];
  subjects: SubjectOption[];
  assignments: AssignmentRow[];
}) {
  const router = useRouter();
  const [teachers, setTeachers] = useState(initialTeachers);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [assigning, setAssigning] = useState<Profile | null>(null);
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
    employeeId: "",
    designation: "Lecturer",
    classId: "",
    subjectId: "",
    provisioningMode: "password" as "password" | "invite",
    temporaryPassword: "",
  });

  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    departmentId: "",
    employeeId: "",
    designation: "",
    status: "active" as "active" | "inactive",
  });

  const [assignForm, setAssignForm] = useState({
    classId: "",
    subjectId: "",
  });

  const deptMap = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  );
  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c])),
    [classes]
  );
  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const assignmentsByTeacher = useMemo(() => {
    const map = new Map<string, AssignmentRow[]>();
    for (const a of assignments) {
      const arr = map.get(a.teacher_id) || [];
      arr.push(a);
      map.set(a.teacher_id, arr);
    }
    return map;
  }, [assignments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      if (deptFilter !== "all" && t.department_id !== deptFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.full_name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        (t.employee_id || "").toLowerCase().includes(q) ||
        (t.designation || "").toLowerCase().includes(q)
      );
    });
  }, [teachers, search, deptFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function handleAddTeacher(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "teacher",
          ...addForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to add teacher");
        return;
      }
      setTeachers((prev) => [json.profile, ...prev]);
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
        employeeId: "",
        designation: "Lecturer",
        classId: "",
        subjectId: "",
        provisioningMode: "password",
        temporaryPassword: "",
      });
      toast.success("Teacher added");
      router.refresh();
    } catch {
      toast.error("Failed to add teacher");
    } finally {
      setSaving(false);
    }
  }

  async function handleEditTeacher(e: React.FormEvent) {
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
        toast.error(json.error || "Failed to update teacher");
        return;
      }
      setTeachers((prev) =>
        prev.map((t) => (t.id === editing.id ? json.profile : t))
      );
      setEditing(null);
      toast.success("Teacher updated");
      router.refresh();
    } catch {
      toast.error("Failed to update teacher");
    } finally {
      setSaving(false);
    }
  }

  async function handleAssignSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!assigning) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/academics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resource: "teacher_assignment",
          payload: {
            teacherId: assigning.id,
            classId: assignForm.classId,
            subjectId: assignForm.subjectId,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not assign subject");
        return;
      }
      setAssigning(null);
      setAssignForm({ classId: "", subjectId: "" });
      toast.success("Subject & class assigned");
      router.refresh();
    } catch {
      toast.error("Failed to assign subject");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatus(teacher: Profile) {
    const nextStatus = teacher.status === "active" ? "inactive" : "active";
    const res = await fetch("/api/admin/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: teacher.id,
        fullName: teacher.full_name,
        phone: teacher.phone,
        departmentId: teacher.department_id,
        employeeId: teacher.employee_id,
        designation: teacher.designation,
        status: nextStatus,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setTeachers((prev) =>
        prev.map((t) => (t.id === teacher.id ? json.profile : t))
      );
      toast.success(`Teacher marked ${nextStatus}`);
    } else {
      toast.error(json.error || "Failed to update status");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Teacher Management
          </h1>
          <p className="text-sm text-[#64748B]">
            Onboard faculty members, assign departments, and map classes and subjects.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Teacher
        </Button>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <CardTitle className="text-base">
            Faculty Directory ({filtered.length})
          </CardTitle>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
              <Input
                placeholder="Search faculty name, ID, email..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
            <Select value={deptFilter} onValueChange={setDeptFilter}>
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
            <Select value={statusFilter} onValueChange={setStatusFilter}>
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
              icon={Users}
              title="No teachers found"
              description="Add faculty members or adjust your filters."
              action={
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add First Teacher
                </Button>
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Faculty Member</TableHead>
                    <TableHead>Department &amp; ID</TableHead>
                    <TableHead>Assigned Classes &amp; Subjects</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((teacher) => {
                    const dept = teacher.department_id
                      ? deptMap.get(teacher.department_id)
                      : null;
                    const tAssigns = assignmentsByTeacher.get(teacher.id) || [];
                    return (
                      <TableRow key={teacher.id}>
                        <TableCell>
                          <div className="font-medium text-[#0F172A]">
                            {teacher.full_name}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {teacher.designation || "Faculty"} · {teacher.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-medium text-[#0F172A]">
                            {dept?.name || "Unassigned"}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {teacher.employee_id || "No Employee ID"}
                          </div>
                        </TableCell>
                        <TableCell>
                          {tAssigns.length === 0 ? (
                            <span className="text-xs text-[#64748B]">
                              No subjects assigned
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {tAssigns.slice(0, 3).map((a) => {
                                const subj = subjectMap.get(a.subject_id);
                                const cls = classMap.get(a.class_id);
                                return (
                                  <Badge key={a.id} variant="outline" className="text-[11px]">
                                    {subj?.code} · {cls?.name.split("—")[0]?.trim()}
                                  </Badge>
                                );
                              })}
                              {tAssigns.length > 3 ? (
                                <Badge variant="secondary">+{tAssigns.length - 3}</Badge>
                              ) : null}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              teacher.status === "active"
                                ? "success"
                                : "secondary"
                            }
                          >
                            {teacher.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Assign subject & class"
                              onClick={() => setAssigning(teacher)}
                            >
                              <Link2 className="h-4 w-4 text-[#2563EB]" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Edit teacher"
                              onClick={() => {
                                setEditing(teacher);
                                setEditForm({
                                  fullName: teacher.full_name,
                                  phone: teacher.phone || "",
                                  departmentId: teacher.department_id || "",
                                  employeeId: teacher.employee_id || "",
                                  designation: teacher.designation || "",
                                  status: teacher.status,
                                });
                              }}
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={
                                teacher.status === "active"
                                  ? "Deactivate"
                                  : "Activate"
                              }
                              onClick={() => handleQuickStatus(teacher)}
                            >
                              {teacher.status === "active" ? (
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

      {/* Add Teacher Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add Teacher</DialogTitle>
            <DialogDescription>
              Create or invite a faculty member and optionally assign a class and subject.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddTeacher} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input
                  value={addForm.fullName}
                  onChange={(e) =>
                    setAddForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email Address</Label>
                <Input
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
                <Label>Employee ID</Label>
                <Input
                  placeholder="FAC-CS-01"
                  value={addForm.employeeId}
                  onChange={(e) =>
                    setAddForm((p) => ({ ...p, employeeId: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Designation</Label>
                <Input
                  placeholder="Assistant Professor"
                  value={addForm.designation}
                  onChange={(e) =>
                    setAddForm((p) => ({ ...p, designation: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={addForm.departmentId}
                  onValueChange={(v) =>
                    setAddForm((p) => ({ ...p, departmentId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Department" />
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Initial Class (optional)</Label>
                <Select
                  value={addForm.classId}
                  onValueChange={(v) => setAddForm((p) => ({ ...p, classId: v }))}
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
                <Label>Initial Subject (optional)</Label>
                <Select
                  value={addForm.subjectId}
                  onValueChange={(v) =>
                    setAddForm((p) => ({ ...p, subjectId: v }))
                  }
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
                    <SelectItem value="invite">Send email invite link</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {addForm.provisioningMode === "password" ? (
                <div className="space-y-1.5">
                  <Label>Temporary Password (blank = auto-generated)</Label>
                  <Input
                    value={addForm.temporaryPassword}
                    onChange={(e) =>
                      setAddForm((p) => ({
                        ...p,
                        temporaryPassword: e.target.value,
                      }))
                    }
                    placeholder="Minimum 8 characters"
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
                {saving ? "Saving..." : "Create Teacher"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Teacher Modal */}
      <Dialog open={Boolean(editing)} onOpenChange={() => setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Teacher</DialogTitle>
            <DialogDescription>{editing?.email}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditTeacher} className="space-y-4">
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Employee ID</Label>
                <Input
                  value={editForm.employeeId}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, employeeId: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Designation</Label>
                <Input
                  value={editForm.designation}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, designation: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={editForm.departmentId}
                  onValueChange={(v) =>
                    setEditForm((p) => ({ ...p, departmentId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Department" />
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

      {/* Assign Subject Modal */}
      <Dialog open={Boolean(assigning)} onOpenChange={() => setAssigning(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Class &amp; Subject</DialogTitle>
            <DialogDescription>
              Assign {assigning?.full_name} to teach a subject for a specific class.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignSubject} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select
                value={assignForm.classId}
                onValueChange={(v) =>
                  setAssignForm((p) => ({ ...p, classId: v }))
                }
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
                value={assignForm.subjectId}
                onValueChange={(v) =>
                  setAssignForm((p) => ({ ...p, subjectId: v }))
                }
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
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssigning(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving || !assignForm.classId || !assignForm.subjectId}
              >
                {saving ? "Assigning..." : "Save Assignment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Provisioned Credentials */}
      <Dialog
        open={Boolean(provisionedCreds)}
        onOpenChange={() => setProvisionedCreds(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Teacher Account Provisioned</DialogTitle>
            <DialogDescription>
              Share these sign-in credentials securely with the faculty member.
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
