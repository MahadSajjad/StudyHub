"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Check,
  CheckCheck,
  Download,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate, formatDateTime, formatPKR } from "@/lib/utils";
import type { FeeNotice, NotificationItem } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";

type EnrichedNotification = NotificationItem & { isRead: boolean };

const TYPE_LABELS: Record<NotificationItem["type"], string> = {
  study_material: "Study Material",
  assignment: "Assignment",
  fee_notice: "Fee Reminder",
  exam_schedule: "Examination",
  announcement: "Announcement",
  event: "Event",
  question_reply: "Q&A Reply",
};

export function NotificationsClient({
  notifications,
  feeNotices,
}: {
  notifications: EnrichedNotification[];
  feeNotices: FeeNotice[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(notifications);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [updating, setUpdating] = useState(false);

  const unreadIds = useMemo(
    () => items.filter((i) => !i.isRead).map((i) => i.id),
    [items]
  );

  const visible = useMemo(() => {
    if (filter === "unread") return items.filter((i) => !i.isRead);
    return items;
  }, [items, filter]);

  async function markReadState(id: string, markAs: "read" | "unread") {
    const res = await fetch("/api/student/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId: id, markAs }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: markAs === "read" } : n))
      );
      router.refresh();
    }
  }

  async function markAllRead() {
    if (unreadIds.length === 0) return;
    setUpdating(true);
    try {
      const res = await fetch("/api/student/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationIds: unreadIds, markAs: "read" }),
      });
      if (res.ok) {
        setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
        toast.success("All notifications marked as read");
        router.refresh();
      }
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Notifications &amp; Fee Notices
          </h1>
          <p className="text-sm text-[#64748B]">
            Stay updated on study materials, deadlines, examination schedules, campus alerts, and fee challans.
          </p>
        </div>
        {unreadIds.length > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={markAllRead}
            disabled={updating}
          >
            <CheckCheck className="h-4 w-4" />
            Mark All as Read ({unreadIds.length})
          </Button>
        ) : null}
      </div>

      <Tabs defaultValue="notifications">
        <TabsList>
          <TabsTrigger value="notifications">
            Notifications ({items.length})
          </TabsTrigger>
          <TabsTrigger value="fees">
            Fee Notices ({feeNotices.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="notifications" className="space-y-4">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={filter === "all" ? "default" : "outline"}
              onClick={() => setFilter("all")}
            >
              All ({items.length})
            </Button>
            <Button
              size="sm"
              variant={filter === "unread" ? "default" : "outline"}
              onClick={() => setFilter("unread")}
            >
              Unread ({unreadIds.length})
            </Button>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon={Bell}
              title={
                filter === "unread"
                  ? "No unread notifications"
                  : "No notifications yet"
              }
              description="Academic updates from your institution and teachers will appear here."
            />
          ) : (
            <div className="space-y-3">
              {visible.map((item) => (
                <Card
                  key={item.id}
                  className={
                    item.isRead
                      ? "bg-white"
                      : "border-blue-200 bg-blue-50/30"
                  }
                >
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead ? (
                          <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                        ) : null}
                        <Badge
                          variant={
                            item.type === "fee_notice" ? "accent" : "default"
                          }
                        >
                          {TYPE_LABELS[item.type]}
                        </Badge>
                        <span className="text-xs text-[#64748B]">
                          {formatDateTime(item.created_at)}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#475569]">{item.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.link_url ? (
                        <Button variant="outline" size="sm" asChild>
                          <Link href={item.link_url}>Open</Link>
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          markReadState(item.id, item.isRead ? "unread" : "read")
                        }
                      >
                        <Check className="h-3.5 w-3.5" />
                        {item.isRead ? "Mark Unread" : "Mark Read"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="fees" className="space-y-4">
          {feeNotices.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No active fee notices"
              description="Fee reminders and challan notices issued by your institution will appear here."
            />
          ) : (
            feeNotices.map((fee) => (
              <Card key={fee.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Badge variant="accent">{formatPKR(fee.amount_pkr)}</Badge>
                      <h3 className="mt-2 text-base font-semibold text-[#0F172A]">
                        {fee.title}
                      </h3>
                    </div>
                    <Badge variant="outline">
                      Due {formatDate(fee.due_date)}
                    </Badge>
                  </div>
                  <p className="text-sm text-[#475569]">
                    {fee.payment_instructions}
                  </p>
                  {fee.notes ? (
                    <p className="text-xs text-[#64748B]">{fee.notes}</p>
                  ) : null}
                  {fee.file_path ? (
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`/api/files/download?bucket=fee-attachments&id=${fee.id}`}
                      >
                        <Download className="h-3.5 w-3.5" />
                        {fee.file_name || "Download Challan"}
                      </a>
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
