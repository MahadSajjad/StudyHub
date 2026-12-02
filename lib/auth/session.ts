import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getDashboardPathForRole, slugify } from "@/lib/utils";
import type { Institution, Profile, UserRole } from "@/types/database";

export interface AuthContext {
  user: User;
  profile: Profile;
  institution: Institution | null;
}

export async function completePendingInstitutionOnboarding(
  user: User
): Promise<Profile | null> {
  if (!user.email_confirmed_at && !user.confirmed_at) {
    return null;
  }

  const admin = createAdminClient();

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (existingProfile) {
    return existingProfile as Profile;
  }

  const { data: pending } = await admin
    .from("pending_institution_registrations")
    .select("*")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!pending) {
    return null;
  }

  const baseSlug = slugify(pending.institution_name) || "institution";
  const uniqueSlug = `${baseSlug}-${user.id.slice(0, 6)}`;

  const { data: existingInst } = await admin
    .from("institutions")
    .select("*")
    .eq("official_email", pending.official_email)
    .maybeSingle();

  let institutionId = existingInst?.id as string | undefined;

  if (!institutionId) {
    const { data: createdInst, error: instErr } = await admin
      .from("institutions")
      .insert({
        name: pending.institution_name,
        slug: uniqueSlug,
        type: pending.institution_type,
        official_email: pending.official_email,
        contact_person: pending.contact_person,
        phone: pending.phone,
        city: pending.city,
        status: "active",
      })
      .select("id")
      .single();

    if (instErr || !createdInst) {
      throw new Error(instErr?.message || "Unable to create institution record");
    }
    institutionId = createdInst.id;
  }

  const { data: createdProfile, error: profErr } = await admin
    .from("profiles")
    .insert({
      id: user.id,
      institution_id: institutionId,
      role: "institution_admin",
      full_name: pending.contact_person,
      email: pending.official_email,
      phone: pending.phone,
      designation: "Institution Administrator",
      status: "active",
    })
    .select("*")
    .single();

  if (profErr || !createdProfile) {
    throw new Error(profErr?.message || "Unable to create administrator profile");
  }

  await admin
    .from("pending_institution_registrations")
    .delete()
    .eq("id", pending.id);

  return createdProfile as Profile;
}

export async function getAuthSessionState(): Promise<
  | { state: "unconfigured" }
  | { state: "unauthenticated" }
  | { state: "no_profile"; user: User }
  | { state: "inactive_account"; user: User; profile: Profile }
  | { state: "suspended_institution"; user: User; profile: Profile; institution: Institution }
  | { state: "authenticated"; ctx: AuthContext }
> {
  if (!isSupabaseConfigured()) {
    return { state: "unconfigured" };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { state: "unauthenticated" };
  }

  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    try {
      profile = await completePendingInstitutionOnboarding(user);
    } catch {
      return { state: "no_profile", user };
    }
  }

  if (!profile) {
    return { state: "no_profile", user };
  }

  const typedProfile = profile as Profile;

  if (typedProfile.status !== "active") {
    return { state: "inactive_account", user, profile: typedProfile };
  }

  let institution: Institution | null = null;
  if (typedProfile.institution_id) {
    const { data: inst } = await supabase
      .from("institutions")
      .select("*")
      .eq("id", typedProfile.institution_id)
      .maybeSingle();

    if (!inst) {
      return { state: "no_profile", user };
    }
    institution = inst as Institution;
    if (institution.status !== "active") {
      return {
        state: "suspended_institution",
        user,
        profile: typedProfile,
        institution,
      };
    }
  }

  return {
    state: "authenticated",
    ctx: { user, profile: typedProfile, institution },
  };
}

export async function requireRole(allowedRoles: UserRole[]): Promise<AuthContext> {
  const session = await getAuthSessionState();

  if (session.state === "unconfigured") {
    redirect("/login?error=setup");
  }
  if (session.state === "unauthenticated") {
    redirect("/login");
  }
  if (session.state === "no_profile") {
    redirect("/account-status?reason=pending");
  }
  if (session.state === "inactive_account") {
    redirect("/account-status?reason=inactive");
  }
  if (session.state === "suspended_institution") {
    redirect("/account-status?reason=suspended");
  }

  if (!allowedRoles.includes(session.ctx.profile.role)) {
    redirect(getDashboardPathForRole(session.ctx.profile.role));
  }

  return session.ctx;
}

export async function requireApiAuth(
  allowedRoles: UserRole[]
): Promise<
  | { ok: true; ctx: AuthContext }
  | { ok: false; response: NextResponse }
> {
  const session = await getAuthSessionState();

  if (session.state === "unconfigured") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase environment is not configured" },
        { status: 503 }
      ),
    };
  }
  if (session.state === "unauthenticated") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (session.state === "inactive_account") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Your account has been deactivated. Contact your institution administrator." },
        { status: 403 }
      ),
    };
  }
  if (session.state === "suspended_institution") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Your institution is currently suspended." },
        { status: 403 }
      ),
    };
  }
  if (session.state === "no_profile") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Account profile setup is incomplete." },
        { status: 403 }
      ),
    };
  }
  if (!allowedRoles.includes(session.ctx.profile.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden for your account role." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, ctx: session.ctx };
}
