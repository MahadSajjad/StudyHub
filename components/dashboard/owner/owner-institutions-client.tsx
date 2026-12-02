"use client";

import { useMemo, useState } from "react";
import { Building2, Eye, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";
import type { Institution } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

type EnrichedInstitution = Institution & {
  studentCount: number;
  teacherCount: number;
};

export function OwnerInstitutionsClient({
  initialInstitutions,
}: {
  initialInstitutions: EnrichedInstitution[];
}) {
  const [institutions, setInstitutions] = useState(initialInstitutions);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [selected, setSelected] = useState<EnrichedInstitution | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<EnrichedInstitution | null>(null);
  const [updating, setUpdating] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (statusFilter !== "all" && inst.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        inst.city.toLowerCase().includes(q) ||
        inst.official_email.toLowerCase().includes(q)
      );
    });
  }, [institutions, search, statusFilter]);

  async function handleToggleStatus() {
    if (!confirmTarget) return;
    const nextStatus = confirmTarget.status === "active" ? "suspended" : "active";
    setUpdating(true);
    try {
      const res = await fetch("/api/owner/institutions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionId: confirmTarget.id,
          status: nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to update institution status");
        return;
      }
      setInstitutions((prev) =>
        prev.map((i) =>
          i.id === confirmTarget.id ? { ...i, status: nextStatus } : i
        )
      );
      toast.success(
        `${confirmTarget.name} is now ${nextStatus === "active" ? "active" : "suspended"}`
      );
      setConfirmTarget(null);
    } catch {
      toast.error("Network error updating institution");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <CardTitle>Registered Institutions</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
              <Input
                placeholder="Search name, city, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="inline-flex rounded-lg border border-[#E2E8F0] p-0.5 bg-[#F8FAFC]">
              {(["all", "active", "suspended"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    statusFilter === st
                      ? "bg-white text-[#0F172A] shadow-2xs"
                      : "text-[#64748B]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filtered.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No institutions found"
              description="No institutions match your current search or filter."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Institution</TableHead>
                  <TableHead>Type &amp; City</TableHead>
                  <TableHead>Students / Faculty</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((inst) => (
                  <TableRow key={inst.id}>
                    <TableCell>
                      <div className="font-medium text-[#0F172A]">{inst.name}</div>
                      <div className="text-xs text-[#64748B]">
                        {inst.official_email}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{inst.type}</div>
                      <div className="text-xs text-[#64748B]">{inst.city}</div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-medium text-[#0F172A]">
                        {inst.studentCount} students · {inst.teacherCount} teachers
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          inst.status === "active" ? "success" : "destructive"
                        }
                      >
                        {inst.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-[#64748B]">
                      {formatDate(inst.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelected(inst)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Button>
                        <Button
                          variant={inst.status === "active" ? "outline" : "default"}
                          size="sm"
                          onClick={() => setConfirmTarget(inst)}
                        >
                          {inst.status === "active" ? (
                            <>
                              <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                              Suspend
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Activate
                            </>
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(selected)} onOpenChange={() => setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
            <DialogDescription>
              {selected?.type} · {selected?.city}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div>
                  <p className="text-xs text-[#64748B]">Contact Person</p>
                  <p className="font-medium">{selected.contact_person}</p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Phone</p>
                  <p className="font-medium">{selected.phone}</p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Official Email</p>
                  <p className="font-medium break-all">{selected.official_email}</p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Members</p>
                  <p className="font-medium">
                    {selected.studentCount} students, {selected.teacherCount} teachers
                  </p>
                </div>
              </div>
              {selected.description ? (
                <p className="text-[#475569]">{selected.description}</p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(o) => !o && setConfirmTarget(null)}
        title={
          confirmTarget?.status === "active"
            ? `Suspend ${confirmTarget?.name}?`
            : `Activate ${confirmTarget?.name}?`
        }
        description={
          confirmTarget?.status === "active"
            ? "Users in a suspended institution will be blocked from accessing StudyHub dashboards until reactivated."
            : "Restores full access for administrators, teachers, and students of this institution."
        }
        confirmLabel={
          confirmTarget?.status === "active"
            ? "Suspend Institution"
            : "Activate Institution"
        }
        variant={confirmTarget?.status === "active" ? "destructive" : "default"}
        loading={updating}
        onConfirm={handleToggleStatus}
      />
    </>
  );
}
