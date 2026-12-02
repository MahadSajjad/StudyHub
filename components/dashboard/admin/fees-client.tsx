"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Plus, Receipt, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDate, formatPKR } from "@/lib/utils";
import type { FeeNotice } from "@/types/database";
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
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

interface SimpleOption {
  id: string;
  name: string;
}

export function FeesClient({
  notices,
  departments,
  classes,
}: {
  notices: FeeNotice[];
  departments: SimpleOption[];
  classes: SimpleOption[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: "",
    amountPkr: "",
    dueDate: "",
    paymentInstructions: "",
    targetScope: "institution" as "institution" | "department" | "class",
    departmentId: "",
    classId: "",
    notes: "",
  });

  const deptMap = useMemo(
    () => new Map(departments.map((d) => [d.id, d.name])),
    [departments]
  );
  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.set("title", form.title);
      fd.set("amountPkr", form.amountPkr);
      fd.set("dueDate", form.dueDate);
      fd.set("paymentInstructions", form.paymentInstructions);
      fd.set("targetScope", form.targetScope);
      if (form.departmentId) fd.set("departmentId", form.departmentId);
      if (form.classId) fd.set("classId", form.classId);
      if (form.notes) fd.set("notes", form.notes);
      if (file) fd.set("file", file);

      const res = await fetch("/api/admin/fees", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to publish fee notice");
        return;
      }
      setForm({
        title: "",
        amountPkr: "",
        dueDate: "",
        paymentInstructions: "",
        targetScope: "institution",
        departmentId: "",
        classId: "",
        notes: "",
      });
      setFile(null);
      toast.success("Fee notice published");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/fees?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const json = await res.json();
      toast.error(json.error || "Failed to remove notice");
      return;
    }
    toast.success("Fee notice deleted");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Fee Notifications (PKR)
        </h1>
        <p className="text-sm text-[#64748B]">
          Publish official tuition and resource fee notices with PKR amounts, due dates, payment instructions, and optional challan attachments.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Publish Fee Notice</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Notice Title</Label>
                <Input
                  placeholder="Fall 2026 Semester Tuition Fee"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Amount (PKR)</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="68500"
                    value={form.amountPkr}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, amountPkr: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, dueDate: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Target Audience</Label>
                <Select
                  value={form.targetScope}
                  onValueChange={(v) =>
                    setForm((p) => ({
                      ...p,
                      targetScope: v as typeof form.targetScope,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="institution">Entire Institution</SelectItem>
                    <SelectItem value="department">Specific Department</SelectItem>
                    <SelectItem value="class">Specific Class</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {form.targetScope === "department" ? (
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Select
                    value={form.departmentId}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, departmentId: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose department" />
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
              ) : null}

              {form.targetScope === "class" ? (
                <div className="space-y-1.5">
                  <Label>Class</Label>
                  <Select
                    value={form.classId}
                    onValueChange={(v) => setForm((p) => ({ ...p, classId: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose class" />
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
              ) : null}

              <div className="space-y-1.5">
                <Label>Payment Instructions</Label>
                <Textarea
                  placeholder="Bank challan account, voucher reference, or finance desk hours..."
                  value={form.paymentInstructions}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      paymentInstructions: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Additional Notes (optional)</Label>
                <Input
                  placeholder="Late fee surcharge notes, installment guidance..."
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Optional Attachment (PDF / PNG / JPG)</Label>
                <Input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>

              <Button type="submit" className="w-full" disabled={saving}>
                <Plus className="h-4 w-4" />
                {saving ? "Publishing..." : "Publish Fee Notice"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {notices.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No fee notices published"
              description="Fee notices published here will notify students automatically."
            />
          ) : (
            notices.map((notice) => {
              const scopeLabel =
                notice.target_scope === "institution"
                  ? "Entire Institution"
                  : notice.target_scope === "department"
                    ? deptMap.get(notice.department_id || "") || "Department"
                    : classMap.get(notice.class_id || "") || "Class";
              return (
                <Card key={notice.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="accent">
                            {formatPKR(notice.amount_pkr)}
                          </Badge>
                          <Badge variant="outline">{scopeLabel}</Badge>
                        </div>
                        <h3 className="mt-2 text-base font-semibold text-[#0F172A]">
                          {notice.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#64748B]">
                          Due {formatDate(notice.due_date)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(notice.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-[#475569]">
                      {notice.payment_instructions}
                    </p>
                    {notice.notes ? (
                      <p className="text-xs text-[#64748B]">{notice.notes}</p>
                    ) : null}
                    {notice.file_path ? (
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={`/api/files/download?bucket=fee-attachments&id=${notice.id}`}
                        >
                          <Download className="h-3.5 w-3.5" />
                          {notice.file_name || "Download Challan"}
                        </a>
                      </Button>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
