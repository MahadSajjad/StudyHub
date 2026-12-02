import { NextResponse } from "next/server";
import { registerInstitutionSchema } from "@/lib/validations/schemas";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAppUrl, isSupabaseConfigured } from "@/lib/supabase/env";
import { completePendingInstitutionOnboarding } from "@/lib/auth/session";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = registerInstitutionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createAdminClient();

  const { data: existingInst } = await admin
    .from("institutions")
    .select("id")
    .eq("official_email", input.officialEmail)
    .maybeSingle();

  if (existingInst) {
    return NextResponse.json(
      { error: "An institution is already registered with this official email address." },
      { status: 409 }
    );
  }

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", input.officialEmail)
    .maybeSingle();

  if (existingProfile) {
    return NextResponse.json(
      { error: "An account already exists with this email address. Please sign in." },
      { status: 409 }
    );
  }

  const supabase = await createClient();
  const appUrl = getAppUrl();

  const { data, error } = await supabase.auth.signUp({
    email: input.officialEmail,
    password: input.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/onboarding/complete`,
      data: {
        full_name: input.contactPerson,
      },
    },
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Unable to register account." },
      { status: 400 }
    );
  }

  if (!data.user || (data.user.identities && data.user.identities.length === 0)) {
    return NextResponse.json(
      { error: "This email address is already registered. Please sign in or reset your password." },
      { status: 409 }
    );
  }

  const { error: pendingErr } = await admin
    .from("pending_institution_registrations")
    .upsert(
      {
        auth_user_id: data.user.id,
        institution_name: input.institutionName,
        institution_type: input.institutionType,
        official_email: input.officialEmail,
        contact_person: input.contactPerson,
        phone: input.phone,
        city: input.city,
      },
      { onConflict: "auth_user_id" }
    );

  if (pendingErr) {
    return NextResponse.json(
      { error: "Could not save institution registration details. Please try again." },
      { status: 500 }
    );
  }

  // If email confirmation is disabled in Supabase Auth, session is issued immediately.
  if (data.session && (data.user.email_confirmed_at || data.user.confirmed_at)) {
    try {
      await completePendingInstitutionOnboarding(data.user);
      return NextResponse.json({
        ok: true,
        requiresEmailVerification: false,
        redirectTo: "/admin",
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Onboarding failed" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    requiresEmailVerification: true,
    email: input.officialEmail,
  });
}
