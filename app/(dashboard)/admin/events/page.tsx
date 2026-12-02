import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { EventsClient } from "@/components/dashboard/admin/events-client";

export const metadata = {
  title: "Events Management",
};

export default async function AdminEventsPage() {
  const ctx = await requireRole(["institution_admin"]);
  const instId = ctx.profile.institution_id!;
  const supabase = await createClient();

  const { data: events } = await supabase
    .from("events")
    .select("*")
    .eq("institution_id", instId)
    .order("event_date", { ascending: true });

  return <EventsClient events={events || []} />;
}
