import type { Organization, UserInfo } from "@/types/auth.types";

export function getScopedOrganizations(
  organizations: Organization[],
  user: UserInfo | null,
): Organization[] {
  if (!user || !user.organizationId) {
    return organizations;
  }

  const isSuperAdmin = user.roles?.includes("SUPER_ADMIN");
  if (isSuperAdmin) {
    return organizations;
  }

  const allowedIds = new Set<string>([user.organizationId]);
  let added = true;

  while (added) {
    added = false;
    for (const org of organizations) {
      if (
        org.parentId &&
        allowedIds.has(org.parentId) &&
        !allowedIds.has(org.id)
      ) {
        allowedIds.add(org.id);
        added = true;
      }
    }
  }

  return organizations.filter((org) => allowedIds.has(org.id));
}

export function formatDateTimeVN(isoString?: string | null) {
  if (!isoString) return "N/A";
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "N/A";
    return new Intl.DateTimeFormat("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  } catch {
    return "N/A";
  }
}

export function getActivityStatusConfig(status: string) {
  switch (status) {
    case "OPEN":
    case "PUBLISHED":
      return {
        label: "Đang mở đăng ký",
        className:
          "bg-success/10 text-success border-success/20",
      };
    case "UPCOMING":
      return {
        label: "Sắp diễn ra",
        className:
          "bg-info/10 text-info border-info/20",
      };
    case "ONGOING":
      return {
        label: "Đang diễn ra",
        className:
          "bg-accent text-accent-foreground border-primary/20",
      };
    case "COMPLETED":
      return {
        label: "Đã hoàn thành",
        className: "bg-secondary text-muted-foreground border-border",
      };
    case "CANCELLED":
      return {
        label: "Đã hủy",
        className: "bg-destructive/10 text-destructive border-destructive/20",
      };
    case "DRAFT":
      return {
        label: "Bản nháp",
        className: "bg-secondary text-muted-foreground border-border",
      };
    case "PENDING_APPROVAL":
      return {
        label: "Chờ phê duyệt",
        className: "bg-warning/10 text-warning border-warning/25",
      };
    case "APPROVED":
      return {
        label: "Đã phê duyệt",
        className: "bg-info/10 text-info border-info/25",
      };
    case "REJECTED":
      return {
        label: "Bị từ chối",
        className: "bg-destructive/10 text-destructive border-destructive/25",
      };
    default:
      return {
        label: status,
        className: "bg-muted text-muted-foreground border-border",
      };
  }
}

export function getRegistrationStatusBadge(status?: string | null) {
  switch (status) {
    case "REGISTERED":
    case "PENDING":
      return {
        label: "Đã đăng ký • Chờ duyệt",
        className: "bg-warning/10 text-warning border-warning/20",
      };
    case "APPROVED":
      return {
        label: "Đã duyệt tham gia",
        className: "bg-success/10 text-success border-success/20",
      };
    case "REJECTED":
      return {
        label: "Từ chối đăng ký",
        className: "bg-destructive/10 text-destructive border-destructive/20",
      };
    default:
      return null;
  }
}

/**
 * Kiểm tra xem tình nguyện viên đã hoàn thành đủ cả 2 lượt Check-in và Check-out (đều đã APPROVED) hay chưa.
 * Chỉ khi đủ cả 2 lượt mới được chính thức ghi nhận ngày công của hoạt động.
 */
export function isCompletedBothAttendanceSessions(
  attendances?: { sessionType?: string | null; status?: string | null }[] | null,
): boolean {
  if (!attendances || attendances.length === 0) return false;
  const hasIn = attendances.some(
    (a) =>
      (a.sessionType === "CHECK_IN" || a.sessionType?.toUpperCase().includes("IN")) &&
      a.status === "APPROVED",
  );
  const hasOut = attendances.some(
    (a) =>
      (a.sessionType === "CHECK_OUT" || a.sessionType?.toUpperCase().includes("OUT")) &&
      a.status === "APPROVED",
  );
  return hasIn && hasOut;
}

