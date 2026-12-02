"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { registerInstitutionSchema } from "@/lib/validations/schemas";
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

export default function RegisterInstitutionPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    institutionName: "",
    institutionType: "University" as
      | "University"
      | "College"
      | "Institute"
      | "Polytechnic"
      | "School",
    officialEmail: "",
    contactPerson: "",
    phone: "",
    city: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifiedEmailPending, setVerifiedEmailPending] = useState<string | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = registerInstitutionSchema.safeParse(form);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Please check form inputs.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register-institution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to complete institution registration.");
        setLoading(false);
        return;
      }

      if (data.requiresEmailVerification) {
        setVerifiedEmailPending(data.email);
        toast.success("Verification email sent");
      } else {
        toast.success("Institution registered successfully");
        router.push(data.redirectTo || "/admin");
        router.refresh();
      }
    } catch {
      setErrorMsg("Network error occurred while registering your institution.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!verifiedEmailPending) return;
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifiedEmailPending }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not resend verification email");
      } else {
        toast.success("Verification email resent");
      }
    } catch {
      toast.error("Failed to resend email");
    } finally {
      setResending(false);
    }
  }

  if (verifiedEmailPending) {
    return (
      <Card className="shadow-sm">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#2563EB]">
            <MailCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Verify your official email</CardTitle>
          <CardDescription>
            We sent a verification link to{" "}
            <span className="font-medium text-[#0F172A]">
              {verifiedEmailPending}
            </span>
            . Click the link in your inbox to activate your institution workspace and administrator account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#64748B] space-y-1.5">
            <p className="flex items-center gap-1.5 font-medium text-[#0F172A]">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Next steps after verification
            </p>
            <p>
              Once confirmed, you will be automatically routed to your Institution Admin Dashboard to add departments, classes, teachers, and students.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? "Resending..." : "Resend Verification Email"}
            </Button>
            <Button asChild className="flex-1">
              <Link href="/login">Go to Sign In</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          <Building2 className="h-3.5 w-3.5" />
          Institution Onboarding
        </div>
        <CardTitle className="text-xl">Register your institution</CardTitle>
        <CardDescription>
          Create a dedicated StudyHub workspace for your university, college, or institute.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errorMsg}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="institutionName">Institution name</Label>
            <Input
              id="institutionName"
              placeholder="e.g., National Institute of Computing"
              value={form.institutionName}
              onChange={(e) =>
                setForm((p) => ({ ...p, institutionName: e.target.value }))
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="institutionType">Institution type</Label>
              <Select
                value={form.institutionType}
                onValueChange={(value) =>
                  setForm((p) => ({
                    ...p,
                    institutionType: value as typeof form.institutionType,
                  }))
                }
              >
                <SelectTrigger id="institutionType">
                  <SelectValue placeholder="Select type" />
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

            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                placeholder="e.g., Islamabad"
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contactPerson">Contact person</Label>
              <Input
                id="contactPerson"
                placeholder="Full name of administrator"
                value={form.contactPerson}
                onChange={(e) =>
                  setForm((p) => ({ ...p, contactPerson: e.target.value }))
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+92 300 0000000"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="officialEmail">Official email address</Label>
            <Input
              id="officialEmail"
              type="email"
              placeholder="registrar@institution.edu.pk"
              value={form.officialEmail}
              onChange={(e) =>
                setForm((p) => ({ ...p, officialEmail: e.target.value }))
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) =>
                  setForm((p) => ({ ...p, password: e.target.value }))
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm((p) => ({ ...p, confirmPassword: e.target.value }))
                }
                required
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Institution Workspace...
              </>
            ) : (
              "Register Institution"
            )}
          </Button>
        </form>

        <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-center text-sm text-[#64748B]">
          Already registered?{" "}
          <Link href="/login" className="font-medium text-[#2563EB] hover:underline">
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
