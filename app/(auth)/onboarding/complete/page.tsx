import { redirect } from "next/navigation";
import { getAuthSessionState } from "@/lib/auth/session";
import { getDashboardPathForRole } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OnboardingCompletePage() {
  const session = await getAuthSessionState();

  if (session.state === "authenticated") {
    redirect(getDashboardPathForRole(session.ctx.profile.role));
  }
  if (session.state === "inactive_account") {
    redirect("/account-status?reason=inactive");
  }
  if (session.state === "suspended_institution") {
    redirect("/account-status?reason=suspended");
  }
  if (session.state === "no_profile") {
    redirect("/account-status?reason=pending");
  }

  redirect("/login");
}
