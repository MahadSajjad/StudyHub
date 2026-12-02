import { createAdminClient } from "@/lib/supabase/admin";
import type { NotificationItem } from "@/types/database";

export async function createNotification(params: {
  institutionId: string;
  createdBy: string;
  type: NotificationItem["type"];
  title: string;
  message: string;
  linkUrl?: string;
  targetScope: NotificationItem["target_scope"];
  departmentId?: string | null;
  classId?: string | null;
  targetUserId?: string | null;
}) {
  try {
    const admin = createAdminClient();
    await admin.from("notifications").insert({
      institution_id: params.institutionId,
      created_by: params.createdBy,
      type: params.type,
      title: params.title,
      message: params.message,
      link_url: params.linkUrl ?? null,
      target_scope: params.targetScope,
      department_id:
        params.targetScope === "department" ? (params.departmentId ?? null) : null,
      class_id: params.targetScope === "class" ? (params.classId ?? null) : null,
      target_user_id:
        params.targetScope === "user" ? (params.targetUserId ?? null) : null,
    });
  } catch {
    // Non-blocking notification creation
  }
}
