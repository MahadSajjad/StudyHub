"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, UserCircle } from "lucide-react";
import { toast } from "sonner";
import type { Institution, Profile } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function StudentProfileClient({
  profile,
  institution,
  departmentName,
  classNames,
}: {
  profile: Profile;
  institution: Institution | null;
  departmentName: string | null;
  classNames: string[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone || "");
  const [bio, setBio] = useState(profile.bio || "");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, bio }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to update profile");
        return;
      }
      toast.success("Profile updated");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          My Profile
        </h1>
        <p className="text-sm text-[#64748B]">
          Review your institutional enrollment records and update your contact settings.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-4 w-4 text-[#2563EB]" />
            Academic Record (Institution-Managed)
          </CardTitle>
          <CardDescription>
            Contact your institution administrator to request changes to roll numbers or class enrollments.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-xs text-[#64748B]">Institution</p>
            <p className="font-medium text-[#0F172A]">
              {institution?.name || "—"}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-xs text-[#64748B]">Official Email</p>
            <p className="font-medium text-[#0F172A] break-all">
              {profile.email}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-xs text-[#64748B]">Registration Number</p>
            <p className="font-medium text-[#0F172A]">
              {profile.registration_number || "—"}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-xs text-[#64748B]">Roll Number</p>
            <p className="font-medium text-[#0F172A]">
              {profile.roll_number || "—"}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-xs text-[#64748B]">Department &amp; Semester</p>
            <p className="font-medium text-[#0F172A]">
              {departmentName || "—"}
              {profile.semester ? ` · ${profile.semester}` : ""}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="text-xs text-[#64748B]">Enrolled Classes</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {classNames.length > 0 ? (
                classNames.map((name) => (
                  <Badge key={name} variant="outline">
                    {name}
                  </Badge>
                ))
              ) : (
                <span className="text-[#64748B]">—</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone Number</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 0000000"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Bio / Academic Interests</Label>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share a short note about your academic interests..."
              />
            </div>
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Personal Settings"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
