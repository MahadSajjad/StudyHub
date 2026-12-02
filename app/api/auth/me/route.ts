import { NextResponse } from "next/server";
import { getAuthSessionState } from "@/lib/auth/session";
import { getDashboardPathForRole } from "@/lib/utils";

export async function GET() {
  const session = await getAuthSessionState();

  if (session.state === "unconfigured") {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  if (session.state === "unauthenticated") {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (session.state === "inactive_account") {
    return NextResponse.json({ redirectTo: "/account-status?reason=inactive" });
  }
  if (session.state === "suspended_institution") {
    return NextResponse.json({ redirectTo: "/account-status?reason=suspended" });
  }
  if (session.state === "no_profile") {
    return NextResponse.json({ redirectTo: "/account-status?reason=pending" });
  }

  return NextResponse.json({
    profile: session.ctx.profile,
    institution: session.ctx.institution,
    redirectTo: getDashboardPathForRole(session.ctx.profile.role),
  });
}
