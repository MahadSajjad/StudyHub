"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function AccountStatusContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason");

  const title =
    reason === "suspended"
      ? "Institution Suspended"
      : reason === "inactive"
        ? "Account Deactivated"
        : "Account Onboarding Incomplete";

  const description =
    reason === "suspended"
      ? "Access for your institution is currently suspended by the StudyHub platform team. Please contact your institution administrator or StudyHub support."
      : reason === "inactive"
        ? "Your user account is currently marked as inactive. Please contact your institution administrator to restore access."
        : "Your account profile has not been provisioned for an institution yet. If you registered an institution, ensure your email verification link was completed.";

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col sm:flex-row gap-2">
        <Button variant="outline" className="flex-1" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
        <Button asChild className="flex-1">
          <Link href="/contact">Contact Support</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export default function AccountStatusPage() {
  return (
    <Suspense
      fallback={
        <Card className="p-8 text-center text-sm text-[#64748B]">
          Checking account status...
        </Card>
      }
    >
      <AccountStatusContent />
    </Suspense>
  );
}
