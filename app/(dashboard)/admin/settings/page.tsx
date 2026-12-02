import { requireRole } from "@/lib/auth/session";
import { SettingsClient } from "@/components/dashboard/admin/settings-client";

export const metadata = {
  title: "Institution Settings",
};

export default async function AdminSettingsPage() {
  const ctx = await requireRole(["institution_admin"]);
  return <SettingsClient institution={ctx.institution!} />;
}
