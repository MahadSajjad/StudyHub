"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Save } from "lucide-react";
import { toast } from "sonner";
import type { Institution } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

export function SettingsClient({ institution }: { institution: Institution }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState<File | null>(null);
  const [form, setForm] = useState({
    name: institution.name,
    type: institution.type,
    officialEmail: institution.official_email,
    contactPerson: institution.contact_person,
    phone: institution.phone,
    city: institution.city,
    address: institution.address || "",
    website: institution.website || "",
    description: institution.description || "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.set("name", form.name);
      fd.set("type", form.type);
      fd.set("officialEmail", form.officialEmail);
      fd.set("contactPerson", form.contactPerson);
      fd.set("phone", form.phone);
      fd.set("city", form.city);
      fd.set("address", form.address);
      fd.set("website", form.website);
      fd.set("description", form.description);
      if (logo) fd.set("logo", logo);

      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not update settings");
        return;
      }
      setLogo(null);
      toast.success("Institution settings saved");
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
          Institution Settings
        </h1>
        <p className="text-sm text-[#64748B]">
          Update your university or college profile, contact information, and official logo.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#2563EB]" />
            General Profile &amp; Branding
          </CardTitle>
          <CardDescription>
            Changes appear across headers and notices for members of {institution.name}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {institution.logo_url ? (
              <div className="flex items-center gap-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={institution.logo_url}
                  alt={institution.name}
                  className="h-12 w-12 rounded-lg object-cover border border-[#E2E8F0] bg-white"
                />
                <div className="text-xs text-[#64748B]">
                  Current institution logo
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Institution Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Institution Type</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="University">University</SelectItem>
                    <SelectItem value="College">College</SelectItem>
                    <SelectItem value="Institute">Institute</SelectItem>
                    <SelectItem value="Polytechnic">Polytechnic</SelectItem>
                    <SelectItem value="School">School</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Contact Person</Label>
                <Input
                  value={form.contactPerson}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactPerson: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Official Email</Label>
                <Input
                  type="email"
                  value={form.officialEmail}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, officialEmail: e.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Phone Number</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Campus Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, address: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Website URL</Label>
                <Input
                  type="url"
                  placeholder="https://university.edu.pk"
                  value={form.website}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, website: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Institution Overview</Label>
              <Textarea
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Upload Institution Logo (PNG / JPG / SVG / WebP)</Label>
              <Input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.svg"
                onChange={(e) => setLogo(e.target.files?.[0] || null)}
              />
            </div>

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
