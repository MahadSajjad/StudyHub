"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, MapPin, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import type { CampusEvent } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

export function EventsClient({ events }: { events: CampusEvent[] }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventDate: "",
    endDate: "",
    location: "",
    audience: "All Students & Faculty",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.set("title", form.title);
      fd.set("description", form.description);
      fd.set("eventDate", form.eventDate);
      if (form.endDate) fd.set("endDate", form.endDate);
      fd.set("location", form.location);
      fd.set("audience", form.audience);
      if (image) fd.set("image", image);

      const res = await fetch("/api/admin/events", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to create event");
        return;
      }
      setForm({
        title: "",
        description: "",
        eventDate: "",
        endDate: "",
        location: "",
        audience: "All Students & Faculty",
      });
      setImage(null);
      toast.success("Event published");
      router.refresh();
    } catch {
      toast.error("Request failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/events?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to remove event");
      return;
    }
    toast.success("Event removed");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Institutional Events
        </h1>
        <p className="text-sm text-[#64748B]">
          Publish seminars, symposiums, academic briefings, and campus-wide events.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Create Event</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Event Title</Label>
                <Input
                  placeholder="Annual Entrepreneurship & Innovation Day"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Start Date &amp; Time</Label>
                  <Input
                    type="datetime-local"
                    value={form.eventDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, eventDate: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>End Date &amp; Time (optional)</Label>
                  <Input
                    type="datetime-local"
                    value={form.endDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, endDate: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Location / Venue</Label>
                  <Input
                    placeholder="Main Auditorium"
                    value={form.location}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, location: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Target Audience</Label>
                  <Input
                    placeholder="All Students & Faculty"
                    value={form.audience}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, audience: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  placeholder="Schedule highlights, speakers, registration notes..."
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Optional Event Banner (PNG / JPG / WebP)</Label>
                <Input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  onChange={(e) => setImage(e.target.files?.[0] || null)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                <Plus className="h-4 w-4" />
                {saving ? "Publishing..." : "Publish Event"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {events.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No campus events scheduled"
              description="Published events will appear on students' academic calendars."
            />
          ) : (
            events.map((ev) => (
              <Card key={ev.id} className="overflow-hidden">
                {ev.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ev.image_url}
                    alt={ev.title}
                    className="h-40 w-full object-cover border-b border-[#E2E8F0]"
                  />
                ) : null}
                <CardContent className="p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <Badge variant="default">
                        {formatDateTime(ev.event_date)}
                      </Badge>
                      <h3 className="text-base font-semibold text-[#0F172A] pt-1">
                        {ev.title}
                      </h3>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(ev.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                  <p className="text-sm text-[#475569]">{ev.description}</p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#64748B]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#F97316]" />
                      {ev.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#2563EB]" />
                      {ev.audience}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
