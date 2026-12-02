import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  completePendingInstitutionOnboarding,
  getAuthSessionState,
} from "@/lib/auth/session";
import { getDashboardPathForRole } from "@/lib/utils";

function safeNextPath(next: string | null): string | null {
  if (!next) return null;
  if (!next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(requestUrl.searchParams.get("next"));

  const supabase = await createClient();

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return NextResponse.redirect(
        new URL("/login?error=verification_failed", requestUrl.origin)
      );
    }
    try {
      await completePendingInstitutionOnboarding(data.user);
    } catch {
      return NextResponse.redirect(
        new URL("/account-status?reason=pending", requestUrl.origin)
      );
    }
  } else if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error || !data.user) {
      return NextResponse.redirect(
        new URL("/login?error=verification_failed", requestUrl.origin)
      );
    }
    try {
      await completePendingInstitutionOnboarding(data.user);
    } catch {
      return NextResponse.redirect(
        new URL("/account-status?reason=pending", requestUrl.origin)
      );
    }
  }

  if (next === "/auth/set-password") {
    return NextResponse.redirect(new URL("/auth/set-password", requestUrl.origin));
  }

  const session = await getAuthSessionState();
  if (session.state === "authenticated") {
    const target =
      next && next !== "/onboarding/complete"
        ? next
        : getDashboardPathForRole(session.ctx.profile.role);
    return NextResponse.redirect(new URL(target, requestUrl.origin));
  }

  if (session.state === "inactive_account") {
    return NextResponse.redirect(
      new URL("/account-status?reason=inactive", requestUrl.origin)
    );
  }
  if (session.state === "suspended_institution") {
    return NextResponse.redirect(
      new URL("/account-status?reason=suspended", requestUrl.origin)
    );
  }

  return NextResponse.redirect(new URL("/login", requestUrl.origin));
}
