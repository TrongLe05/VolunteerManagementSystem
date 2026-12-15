import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  ExternalLink,
  FileText,
  Flag,
  Globe,
  History,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  MapPin,
  MoreVertical,
  Navigation,
  Pencil,
  Play,
  QrCode,
  RefreshCw,
  ScanFace,
  Search,
  Send,
  Square,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";

import { activityApi } from "@/api/activityApi";
import { attendanceApi } from "@/api/attendanceApi";
import { auditLogApi } from "@/api/auditLogApi";
import { useAuth } from "@/context/AuthContext";
import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
import {
  formatDateTimeVN,
  getActivityStatusConfig,
  getRegistrationStatusBadge,
} from "@/lib/activity-helpers";
import type {
  Activity,
  ActivityRegistrationItem,
} from "@/types/volunteer.types";
import type {
  ActivityAttendanceOverview,
  AttendanceSessionType,
} from "@/types/attendance.types";
import type { AuditLogItem } from "@/types/auditLog.types";

import { AdminActivityCoordinatorsDialog } from "@/components/admin/AdminActivityCoordinatorsDialog";
import { AdminActivityEditDialog } from "@/components/admin/AdminActivityEditDialog";
import { AdminActivityReviewDialog } from "@/components/admin/AdminActivityReviewDialog";
import { LocationMapPreview } from "@/components/admin/LocationMapPreview";
import { AdminTableRowSkeleton } from "@/components/common/Skeletons";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  ChartContainer,
  Recharts,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toaster";

type DetailSectionKey =
  | "overview"
  | "checkin"
  | "registrations"
  | "qrcode"
  | "history";

function getTimingBadge(activity: Activity): {
  label: string;
  className: string;
} {
  const now = Date.now();
  const start = new Date(activity.startTime).getTime();
  const end = new Date(activity.endTime).getTime();

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return {
      label: "Chưa xác định",
      className: "bg-secondary text-muted-foreground border-border",
    };
  }
  if (now < start) {
    return {
      label: "Chưa bắt đầu",
      className: "bg-secondary text-muted-foreground border-border",
    };
  }
  if (now >= start && now <= end) {
    return {
      label: "Đang diễn ra",
      className: "bg-success/10 text-success border-success/25",
    };
  }
  return {
    label: "Đã kết thúc",
    className: "bg-muted text-muted-foreground border-border",
  };
}

const radialConfig: ChartConfig = {
  rate: {
    label: "Tỉ lệ hoàn thành (đủ Vào & Ra)",
    color: "var(--chart-3)",
  },
};

export function AdminActivityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const isSuperAdmin = hasRole(["SUPER_ADMIN"]);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [isCoordinatorsDialogOpen, setIsCoordinatorsDialogOpen] = useState(false);
  const [isSubmittingApproval, setIsSubmittingApproval] = useState(false);
  const [isPublishingActivity, setIsPublishingActivity] = useState(false);

  const [activeSection, setActiveSection] =
    useState<DetailSectionKey>("overview");
  const [activity, setActivity] = useState<Activity | null>(null);
  const [attendanceOverview, setAttendanceOverview] =
    useState<ActivityAttendanceOverview | null>(null);
  const [registrations, setRegistrations] = useState<
    ActivityRegistrationItem[]
  >([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

  // Interactive UI states
  const [selectedLocationIdx, setSelectedLocationIdx] = useState(0);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Filters for Check-in tab
  const [checkInSearch, setCheckInSearch] = useState("");
  const [checkInFilter, setCheckInFilter] = useState("ALL");
  const [markingKey, setMarkingKey] = useState<string | null>(null);

  // Filters for Registrations tab
  const [regSearch, setRegSearch] = useState("");
  const [regStatusFilter, setRegStatusFilter] = useState("ALL");
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  // QR session action state
  const [sessionBusy, setSessionBusy] = useState(false);

  const fetchAll = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (silent) setIsRefreshing(true);
      else setIsLoading(true);

      try {
        const [actRes, attRes, regRes] = await Promise.allSettled([
          activityApi.getById(id),
          attendanceApi.getActivityOverview(id),
          activityApi.getRegistrations(id, { pageNumber: 1, pageSize: 200 }),
        ]);

        if (actRes.status === "fulfilled") {
          setActivity(actRes.value);
        } else {
          toast.error("Không tìm thấy thông tin hoạt động.");
        }

        if (attRes.status === "fulfilled") {
          setAttendanceOverview(attRes.value);
        }

        if (regRes.status === "fulfilled") {
          setRegistrations(regRes.value.items || []);
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [id],
  );

  const fetchHistory = useCallback(async () => {
    if (!id || !isSuperAdmin) return;
    setIsHistoryLoading(true);
    try {
      const res = await auditLogApi.getAll({
        entityType: "Activity",
        entityId: id,
        pageNumber: 1,
        pageSize: 50,
      });
      setAuditLogs(res.items || []);
    } catch {
      // Ignore if forbidden or unavailable
    } finally {
      setIsHistoryLoading(false);
    }
  }, [id, isSuperAdmin]);

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  useEffect(() => {
    if (activeSection === "history" && isSuperAdmin) {
      fetchHistory();
    }
  }, [activeSection, isSuperAdmin, fetchHistory]);

  useDashboardRealtime({
    onActivityChanged: () => fetchAll(true),
  });

  // Computed metrics
  const totalRegistered =
    attendanceOverview?.totalRegistered ?? activity?.registeredCount ?? 0;
  const totalCheckedIn = attendanceOverview?.totalCheckedIn ?? 0;
  const totalCheckedOut = attendanceOverview?.totalCheckedOut ?? 0;
  const totalCompletedAttendance = useMemo(
    () =>
      (attendanceOverview?.volunteers ?? []).filter(
        (v) =>
          v.checkIn?.status?.toUpperCase() === "APPROVED" &&
          v.checkOut?.status?.toUpperCase() === "APPROVED",
      ).length,
    [attendanceOverview?.volunteers],
  );
  const attendancePercent =
    totalRegistered > 0
      ? Math.min(
          100,
          Math.round((totalCompletedAttendance / totalRegistered) * 100),
        )
      : 0;

  const pendingRegistrationsCount = useMemo(
    () =>
      registrations.filter(
        (r) =>
          r.status?.toUpperCase() === "REGISTERED" ||
          r.status?.toUpperCase() === "PENDING",
      ).length,
    [registrations],
  );

  const locations = activity?.locations ?? [];
  const activeLocation =
    locations[selectedLocationIdx] ?? locations[0] ?? null;

  const images = useMemo(() => {
    const list: string[] = [];
    if (activity?.imageUrl) list.push(activity.imageUrl);
    return list;
  }, [activity?.imageUrl]);

  // Filtered Check-in list
  const filteredVolunteers = useMemo(() => {
    const list = attendanceOverview?.volunteers ?? [];
    const q = checkInSearch.trim().toLowerCase();
    return list.filter((v) => {
      if (q) {
        const match =
          v.fullName.toLowerCase().includes(q) ||
          (v.studentCode ?? "").toLowerCase().includes(q) ||
          (v.className ?? "").toLowerCase().includes(q);
        if (!match) return false;
      }
      if (checkInFilter === "ATTENDED")
        return v.checkIn !== null && v.checkOut !== null;
      if (checkInFilter === "CHECK_IN_ONLY")
        return v.checkIn !== null && v.checkOut === null;
      if (checkInFilter === "ABSENT") return v.checkIn === null;
      return true;
    });
  }, [attendanceOverview?.volunteers, checkInSearch, checkInFilter]);

  // Filtered Registrations list
  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    return registrations.filter((r) => {
      if (q) {
        const match =
          r.fullName.toLowerCase().includes(q) ||
          (r.studentCode ?? "").toLowerCase().includes(q) ||
          (r.organizationName ?? "").toLowerCase().includes(q);
        if (!match) return false;
      }
      if (regStatusFilter !== "ALL") {
        const st = r.status?.toUpperCase();
        if (regStatusFilter === "PENDING") {
          return st === "REGISTERED" || st === "PENDING";
        }
        return st === regStatusFilter;
      }
      return true;
    });
  }, [registrations, regSearch, regStatusFilter]);

  // Actions
  const handleManualMark = async (
    registrationId: string,
    type: AttendanceSessionType,
  ) => {
    try {
      setMarkingKey(`${registrationId}-${type}`);
      await attendanceApi.manualMark({
        registrationId,
        type,
        note: `Cán bộ xác nhận thủ công lúc ${new Date().toLocaleTimeString("vi-VN")}`,
      });
      toast.success(
        `Đã điểm danh ${type === "CHECK_IN" ? "VÀO" : "RA"} thành công!`,
      );
      await fetchAll(true);
    } catch {
      toast.error("Không thể xác nhận điểm danh thủ công.");
    } finally {
      setMarkingKey(null);
    }
  };

  const handleReviewRegistration = async (
    regId: string,
    status: "APPROVED" | "REJECTED",
  ) => {
    if (!id) return;
    try {
      setReviewingId(regId);
      await activityApi.reviewRegistration(id, regId, status);
      toast.success(
        status === "APPROVED"
          ? "Đã duyệt đơn đăng ký thành công!"
          : "Đã từ chối đơn đăng ký.",
      );
      await fetchAll(true);
    } catch {
      toast.error("Không thể cập nhật trạng thái đơn đăng ký.");
    } finally {
      setReviewingId(null);
    }
  };

  const handleOpenSession = async (type: AttendanceSessionType) => {
    if (!id) return;
    try {
      setSessionBusy(true);
      await attendanceApi.openSession({
        activityId: id,
        type,
        durationMinutes: 15,
      });
      toast.success(
        `Đã mở phiên điểm danh ${type === "CHECK_IN" ? "VÀO (Check-in)" : "RA (Check-out)"} (15 phút)!`,
      );
      await fetchAll(true);
    } catch {
      toast.error("Không thể mở phiên điểm danh mới.");
    } finally {
      setSessionBusy(false);
    }
  };

  const handleCloseSession = async () => {
    const sessionId =
      attendanceOverview?.activeSession?.id ??
      attendanceOverview?.activeSession?.sessionId;
    if (!sessionId) return;
    try {
      setSessionBusy(true);
      await attendanceApi.closeSession(sessionId);
      toast.success("Đã đóng phiên điểm danh.");
      await fetchAll(true);
    } catch {
      toast.error("Không thể đóng phiên điểm danh.");
    } finally {
      setSessionBusy(false);
    }
  };

  const handleDeleteActivity = async () => {
    if (!activity) return;
    try {
      await toast.promise(activityApi.remove(activity.id), {
        loading: "Đang xóa hoạt động...",
        success: "Đã xóa hoạt động thành công!",
        error: "Không thể xóa hoạt động này.",
      });
      navigate("/admin/activities");
    } catch {
      // Handled by toast.promise
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-[74px] w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-4">
          <Skeleton className="h-64 rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-64 max-w-md rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
        <EmptyState
          title="Không tìm thấy hoạt động"
          description="Hoạt động có thể đã bị xóa hoặc bạn không có quyền truy cập."
          action={
            <Button
              variant="outline"
              onClick={() => navigate("/admin/activities")}
            >
              <ArrowLeft className="size-4 mr-1.5" />
              Quay lại danh sách
            </Button>
          }
        />
      </div>
    );
  }

  const statusCfg = getActivityStatusConfig(activity.status);
  const timingBadge = getTimingBadge(activity);
  const isCompleted = activity.status?.toUpperCase() === "COMPLETED";

  const navItems: {
    key: DetailSectionKey;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    liveDot?: boolean;
  }[] = [
    {
      key: "overview",
      label: "Tổng quan",
      icon: <LayoutGrid className="size-4" />,
    },
    {
      key: "checkin",
      label: "Check-in",
      icon: <UserCheck className="size-4" />,
      badge:
        totalRegistered > 0 ? `${totalCheckedIn}/${totalRegistered}` : undefined,
    },
    {
      key: "registrations",
      label: "Đăng ký",
      icon: <ClipboardList className="size-4" />,
      badge: pendingRegistrationsCount > 0 ? pendingRegistrationsCount : undefined,
    },
    {
      key: "qrcode",
      label: "QR Code",
      icon: <QrCode className="size-4" />,
      liveDot: Boolean(attendanceOverview?.activeSession),
    },
    ...(isSuperAdmin
      ? [
          {
            key: "history" as const,
            label: "Lịch sử thay đổi",
            icon: <History className="size-4" />,
          },
        ]
      : []),
  ];

  const radialData = [{ name: "rate", rate: attendancePercent }];

  return (
    <div className="space-y-4">
      {/* 1. Top Header Card */}
      <div className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/admin/activities")}
            className="mt-0.5 size-8 shrink-0 text-muted-foreground hover:text-foreground"
            title="Quay lại danh sách hoạt động"
          >
            <ArrowLeft className="size-4" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground truncate">
                {activity.name}
              </h1>
              <Badge variant="outline" className={timingBadge.className}>
                {timingBadge.label}
              </Badge>
              <Badge variant="outline" className={statusCfg.className}>
                {statusCfg.label}
              </Badge>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Building2 className="size-3.5 shrink-0" />
                {activity.organizationName}
              </span>
              <span className="text-border">•</span>
              <span className="inline-flex items-center gap-1 text-primary font-medium">
                <Flag className="size-3.5 shrink-0" />
                {activity.campaignName || "Hoạt động độc lập"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {(activity.status === "DRAFT" || activity.status === "REJECTED") && (
            <Button
              size="sm"
              variant="outline"
              disabled={isSubmittingApproval}
              onClick={async () => {
                setIsSubmittingApproval(true);
                try {
                  await activityApi.submitForApproval(activity.id);
                  toast.success("Đã trình duyệt hoạt động lên cấp trên.");
                  fetchAll(true);
                } catch {
                  toast.error("Không thể trình duyệt hoạt động.");
                } finally {
                  setIsSubmittingApproval(false);
                }
              }}
              className="gap-1.5 text-primary border-primary/30 hover:bg-primary/10"
            >
              <Send className="size-3.5" />
              {isSubmittingApproval ? "Đang gửi..." : "Trình duyệt"}
            </Button>
          )}

          {activity.status === "PENDING_APPROVAL" &&
            (isSuperAdmin || activity.organizationId !== user?.organizationId) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsReviewDialogOpen(true)}
                className="gap-1.5 text-warning border-warning/40 hover:bg-warning/10"
              >
                <ClipboardCheck className="size-3.5" />
                Phê duyệt
              </Button>
            )}

          {activity.status === "APPROVED" && (
            <Button
              size="sm"
              variant="outline"
              disabled={isPublishingActivity}
              onClick={async () => {
                setIsPublishingActivity(true);
                try {
                  await activityApi.publishActivity(activity.id);
                  toast.success("Đã công bố hoạt động!");
                  fetchAll(true);
                } catch {
                  toast.error("Không thể công bố hoạt động.");
                } finally {
                  setIsPublishingActivity(false);
                }
              }}
              className="gap-1.5 text-success border-success/40 hover:bg-success/10"
            >
              <Globe className="size-3.5" />
              {isPublishingActivity ? "Đang công bố..." : "Công bố hoạt động"}
            </Button>
          )}

          {activity.status !== "DRAFT" &&
            activity.status !== "PENDING_APPROVAL" &&
            activity.status !== "REJECTED" &&
            activity.status !== "COMPLETED" &&
            activity.status !== "CANCELLED" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsCoordinatorsDialogOpen(true)}
                className="gap-1.5 text-info border-info/30 hover:bg-info/10"
              >
                <UserPlus className="size-3.5" />
                Ủy quyền điểm danh
              </Button>
            )}

          <Button
            size="sm"
            disabled={!isSuperAdmin && activity.status === "PENDING_APPROVAL"}
            onClick={() => setIsEditOpen(true)}
            className="gap-1.5"
            title={
              !isSuperAdmin && activity.status === "PENDING_APPROVAL"
                ? "Hoạt động đang chờ phê duyệt, không thể chỉnh sửa"
                : "Chỉnh sửa hoạt động"
            }
          >
            <Pencil className="size-3.5" />
            Chỉnh sửa
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                aria-label="Thêm thao tác"
              >
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuItem
                onSelect={() =>
                  navigate(`/admin/activities/${activity.id}/attendance`)
                }
              >
                <ScanFace className="size-4" />
                Mở màn hình điểm danh QR
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => window.open(`/activities/${activity.id}`, "_blank")}
              >
                <ExternalLink className="size-4" />
                Xem trang công khai
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => fetchAll(true)}>
                <RefreshCw
                  className={`size-4 ${isRefreshing ? "animate-spin" : ""}`}
                />
                Làm mới dữ liệu
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!isSuperAdmin && activity.status === "PENDING_APPROVAL"}
                onSelect={() => setIsDeleteConfirmOpen(true)}
              >
                <Trash2 className="size-4" />
                Xóa hoạt động
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* 2. Body: Left Sidebar + Right Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-4 items-start">
        {/* Left Navigation Card */}
        <nav
          aria-label="Điều hướng chi tiết hoạt động"
          className="rounded-xl border border-border bg-card p-2 shadow-sm lg:sticky lg:top-4 flex lg:flex-col gap-1 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveSection(item.key)}
                className={`flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-accent text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={active ? "text-primary" : "text-muted-foreground"}
                  >
                    {item.icon}
                  </span>
                  {item.label}
                </span>
                {item.liveDot && (
                  <span className="size-2 rounded-full bg-success animate-pulse" />
                )}
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                      active
                        ? "bg-primary/15 text-primary"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Main Content */}
        <div className="min-w-0 space-y-4">
          {/* SECTION 1: TỔNG QUAN */}
          {activeSection === "overview" && (
            <>
              {/* Card: Thông tin chung */}
              <Card className="gap-0 py-0 overflow-hidden shadow-sm">
                <div className="flex items-center gap-2 border-b border-border px-5 py-3">
                  <Info className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">
                    Thông tin chung
                  </h2>
                </div>

                <CardContent className="p-5">
                  <div className="flex flex-col xl:flex-row xl:items-center gap-6">
                    {/* Left/Center Metadata Grid */}
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-x-5 gap-y-4">
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Đơn vị tổ chức
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">
                            {activity.organizationName}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Chiến dịch
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <Flag className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">
                            {activity.campaignName || "Hoạt động độc lập"}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Trạng thái
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <Clock className="size-3.5 shrink-0 text-muted-foreground" />
                          <span>{statusCfg.label}</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Bắt đầu
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground tabular-nums">
                          <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
                          <span>{formatDateTimeVN(activity.startTime)}</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Kết thúc
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground tabular-nums">
                          <CalendarCheck className="size-3.5 shrink-0 text-muted-foreground" />
                          <span>{formatDateTimeVN(activity.endTime)}</span>
                        </div>
                      </div>

                      {activity.requiresRegistration !== false &&
                        activity.registrationDeadline && (
                          <div className="space-y-1">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Hạn chót đăng ký
                            </div>
                            <div className="flex items-center gap-1.5 text-sm font-medium text-foreground tabular-nums">
                              <Clock className="size-3.5 shrink-0 text-warning" />
                              <span>
                                {formatDateTimeVN(activity.registrationDeadline)}
                              </span>
                            </div>
                          </div>
                        )}

                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Đăng ký tham gia
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <UserCheck className="size-3.5 shrink-0 text-muted-foreground" />
                          <span>
                            {activity.requiresRegistration === false
                              ? "Không cần đăng ký"
                              : "Bắt buộc"}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Chỉ tiêu & Ngày công
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <Award className="size-3.5 shrink-0 text-success" />
                          <span>
                            {activity.capacity
                              ? `${activity.capacity} TNV`
                              : "Không GH"}{" "}
                            •{" "}
                            <strong className="text-success">
                              +{activity.creditDays} ngày
                            </strong>
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1 sm:col-span-2 md:col-span-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Địa điểm
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">
                            {activeLocation
                              ? activeLocation.address || activeLocation.name
                              : "Chưa cập nhật địa điểm"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right Stats Strip + Radial Ring */}
                    <div className="flex items-center justify-between sm:justify-start gap-6 border-t border-border pt-4 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6 shrink-0">
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Đã đăng ký
                        </div>
                        <div className="text-2xl font-bold text-primary tabular-nums leading-none">
                          {totalRegistered}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Đủ Vào & Ra
                        </div>
                        <div className="text-2xl font-bold text-success tabular-nums leading-none">
                          {totalCompletedAttendance}
                        </div>
                      </div>

                      <div className="flex flex-col items-center">
                        <div className="relative size-[74px]">
                          <ChartContainer
                            config={radialConfig}
                            aria-label={`Tỉ lệ hoàn thành điểm danh ${attendancePercent}%`}
                            className="size-[74px]"
                          >
                            <Recharts.RadialBarChart
                              data={radialData}
                              startAngle={90}
                              endAngle={-270}
                              innerRadius={26}
                              outerRadius={34}
                              barSize={6}
                            >
                              <Recharts.PolarAngleAxis
                                type="number"
                                domain={[0, 100]}
                                angleAxisId={0}
                                tick={false}
                              />
                              <Recharts.RadialBar
                                background={{ fill: "var(--muted)" }}
                                dataKey="rate"
                                cornerRadius={8}
                                fill="var(--color-rate)"
                              />
                            </Recharts.RadialBarChart>
                          </ChartContainer>
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <span className="text-sm font-bold text-foreground tabular-nums">
                              {attendancePercent}%
                            </span>
                          </div>
                        </div>
                        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Tỉ lệ
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Card: Mô tả hoạt động */}
              <Card className="gap-0 py-0 overflow-hidden shadow-sm">
                <div className="flex items-center gap-2 border-b border-border px-5 py-3">
                  <FileText className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">
                    Mô tả hoạt động
                  </h2>
                </div>
                <CardContent className="p-5">
                  <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                    {activity.description?.trim()
                      ? activity.description
                      : "Chưa có mô tả chi tiết cho hoạt động này."}
                  </p>
                </CardContent>
              </Card>

              {/* Card: Vị trí trên bản đồ */}
              <Card className="gap-0 py-0 overflow-hidden shadow-sm">
                <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="size-4 text-primary" />
                    <h2 className="text-sm font-semibold text-foreground">
                      Vị trí trên bản đồ
                    </h2>
                  </div>
                  {activeLocation && (
                    <Badge variant="secondary" className="text-[11px]">
                      GPS {activeLocation.allowedRadiusMeters}m
                    </Badge>
                  )}
                </div>

                <CardContent className="p-4 space-y-3">
                  {locations.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {locations.map((loc, idx) => (
                        <Button
                          key={loc.id || idx}
                          size="xs"
                          variant={
                            idx === selectedLocationIdx ? "default" : "outline"
                          }
                          onClick={() => setSelectedLocationIdx(idx)}
                        >
                          {loc.name || `Điểm ${idx + 1}`}
                        </Button>
                      ))}
                    </div>
                  )}

                  {activeLocation ? (
                    <>
                      <LocationMapPreview
                        latitude={activeLocation.latitude}
                        longitude={activeLocation.longitude}
                        radiusMeters={activeLocation.allowedRadiusMeters || 150}
                        className="h-64 w-full"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-muted-foreground leading-relaxed min-w-0">
                          <div className="font-medium text-foreground">
                            {activeLocation.name}
                          </div>
                          {activeLocation.address && (
                            <div>{activeLocation.address}</div>
                          )}
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 shrink-0"
                          onClick={() =>
                            window.open(
                              `https://www.google.com/maps/dir/?api=1&destination=${activeLocation.latitude},${activeLocation.longitude}`,
                              "_blank",
                            )
                          }
                        >
                          <Navigation className="size-3.5 text-primary" />
                          Chỉ đường
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground py-4 text-center">
                      Hoạt động chưa cấu hình tọa độ GPS.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Card: Hình ảnh hoạt động */}
              <Card className="gap-0 py-0 overflow-hidden shadow-sm">
                <div className="flex items-center gap-2 border-b border-border px-5 py-3">
                  <ImageIcon className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">
                    Hình ảnh hoạt động ({images.length})
                  </h2>
                </div>
                <CardContent className="p-5">
                  {images.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {images.map((src, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPreviewImage(src)}
                          className="group relative aspect-video overflow-hidden rounded-lg border border-border bg-secondary cursor-pointer"
                        >
                          <img
                            src={src}
                            alt={`${activity.name} - ảnh ${idx + 1}`}
                            className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Chưa có hình ảnh minh họa cho hoạt động này.
                    </p>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {/* SECTION 2: CHECK-IN / ĐIỂM DANH */}
          {activeSection === "checkin" && (
            <div className="space-y-4">
              <Card className="gap-0 py-0 shadow-sm">
                <CardContent className="p-3.5 flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      value={checkInSearch}
                      onChange={(e) => setCheckInSearch(e.target.value)}
                      placeholder="Tìm theo tên, MSSV, lớp..."
                      className="pl-8 h-9"
                    />
                  </div>
                  <Select
                    value={checkInFilter}
                    onValueChange={setCheckInFilter}
                  >
                    <SelectTrigger className="w-[180px] h-9">
                      <SelectValue placeholder="Trạng thái điểm danh" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">
                        Tất cả ({attendanceOverview?.volunteers.length ?? 0})
                      </SelectItem>
                      <SelectItem value="ATTENDED">
                        Đủ Vào & Ra ({totalCheckedOut})
                      </SelectItem>
                      <SelectItem value="CHECK_IN_ONLY">
                        Mới Check-in (
                        {Math.max(0, totalCheckedIn - totalCheckedOut)})
                      </SelectItem>
                      <SelectItem value="ABSENT">
                        Chưa điểm danh ({attendanceOverview?.totalAbsent ?? 0})
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigate(`/admin/activities/${activity.id}/attendance`)
                    }
                    className="gap-1.5"
                  >
                    <ScanFace className="size-3.5 text-success" />
                    Mở màn hình điểm danh QR
                  </Button>
                </CardContent>
              </Card>

              <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
                <Table>
                  <TableHeader className="bg-secondary">
                    <TableRow>
                      <TableHead>Tình nguyện viên</TableHead>
                      <TableHead>Lớp / SĐT</TableHead>
                      <TableHead>Check-in (Vào)</TableHead>
                      <TableHead>Check-out (Ra)</TableHead>
                      <TableHead className="text-right">
                        Điểm danh thủ công
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVolunteers.length > 0 ? (
                      filteredVolunteers.map((v) => (
                        <TableRow key={v.registrationId}>
                          <TableCell>
                            <div className="font-medium text-foreground">
                              {v.fullName}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono">
                              {v.studentCode || "—"}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            <div>{v.className || "—"}</div>
                            <div>{v.phone || ""}</div>
                          </TableCell>
                          <TableCell>
                            {v.checkIn ? (
                              <Badge
                                variant="outline"
                                className="bg-success/10 text-success border-success/25"
                              >
                                <CheckCircle2 className="size-3 mr-1" />
                                {formatDateTimeVN(v.checkIn.attendedAt)}
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Chưa vào
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {v.checkOut ? (
                              <Badge
                                variant="outline"
                                className="bg-primary/10 text-primary border-primary/25"
                              >
                                <CheckCircle2 className="size-3 mr-1" />
                                {formatDateTimeVN(v.checkOut.attendedAt)}
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Chưa ra
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {!v.checkIn && (
                                <Button
                                  size="xs"
                                  variant="outline"
                                  disabled={
                                    isCompleted ||
                                    markingKey ===
                                      `${v.registrationId}-CHECK_IN`
                                  }
                                  onClick={() =>
                                    handleManualMark(
                                      v.registrationId,
                                      "CHECK_IN",
                                    )
                                  }
                                >
                                  Điểm danh Vào
                                </Button>
                              )}
                              {v.checkIn && !v.checkOut && (
                                <Button
                                  size="xs"
                                  variant="outline"
                                  disabled={
                                    isCompleted ||
                                    markingKey ===
                                      `${v.registrationId}-CHECK_OUT`
                                  }
                                  onClick={() =>
                                    handleManualMark(
                                      v.registrationId,
                                      "CHECK_OUT",
                                    )
                                  }
                                >
                                  Điểm danh Ra
                                </Button>
                              )}
                              {v.checkIn && v.checkOut && (
                                <span className="text-xs font-medium text-success">
                                  Hoàn thành
                                </span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="p-0">
                          <EmptyState
                            title="Chưa có dữ liệu điểm danh"
                            description="Chưa có tình nguyện viên nào phù hợp với bộ lọc hiện tại."
                          />
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* SECTION 3: ĐĂNG KÝ */}
          {activeSection === "registrations" && (
            <div className="space-y-4">
              <Card className="gap-0 py-0 shadow-sm">
                <CardContent className="p-3.5 flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      value={regSearch}
                      onChange={(e) => setRegSearch(e.target.value)}
                      placeholder="Tìm sinh viên theo tên, MSSV, đơn vị..."
                      className="pl-8 h-9"
                    />
                  </div>
                  <Select
                    value={regStatusFilter}
                    onValueChange={setRegStatusFilter}
                  >
                    <SelectTrigger className="w-[180px] h-9">
                      <SelectValue placeholder="Trạng thái đơn" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">
                        Tất cả ({registrations.length})
                      </SelectItem>
                      <SelectItem value="PENDING">
                        Chờ duyệt ({pendingRegistrationsCount})
                      </SelectItem>
                      <SelectItem value="APPROVED">Đã duyệt</SelectItem>
                      <SelectItem value="REJECTED">Đã từ chối</SelectItem>
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>

              <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
                <Table>
                  <TableHeader className="bg-secondary">
                    <TableRow>
                      <TableHead>Tình nguyện viên</TableHead>
                      <TableHead>Đơn vị</TableHead>
                      <TableHead>Thời gian ĐK</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="text-right">Xét duyệt</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRegistrations.length > 0 ? (
                      filteredRegistrations.map((reg) => {
                        const regCfg = getRegistrationStatusBadge(reg.status) ?? {
                          label: reg.status,
                          className:
                            "bg-muted text-muted-foreground border-border",
                        };
                        const isPending =
                          reg.status?.toUpperCase() === "REGISTERED" ||
                          reg.status?.toUpperCase() === "PENDING";
                        return (
                          <TableRow key={reg.id}>
                            <TableCell>
                              <div className="font-medium text-foreground">
                                {reg.fullName}
                              </div>
                              <div className="text-xs text-muted-foreground font-mono">
                                {reg.studentCode || reg.volunteerCode}
                                {reg.className ? ` • ${reg.className}` : ""}
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {reg.organizationName}
                            </TableCell>
                            <TableCell className="text-xs tabular-nums text-muted-foreground">
                              {formatDateTimeVN(reg.registeredAt)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={regCfg.className}
                              >
                                {regCfg.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {isPending && !isCompleted ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <Button
                                    size="xs"
                                    disabled={reviewingId === reg.id}
                                    onClick={() =>
                                      handleReviewRegistration(
                                        reg.id,
                                        "APPROVED",
                                      )
                                    }
                                    className="gap-1"
                                  >
                                    <Check className="size-3.5" />
                                    Duyệt
                                  </Button>
                                  <Button
                                    size="xs"
                                    variant="outline"
                                    disabled={reviewingId === reg.id}
                                    onClick={() =>
                                      handleReviewRegistration(
                                        reg.id,
                                        "REJECTED",
                                      )
                                    }
                                    className="gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                  >
                                    <X className="size-3.5" />
                                    Từ chối
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="p-0">
                          <EmptyState
                            title="Chưa có đơn đăng ký nào"
                            description="Hiện chưa có tình nguyện viên nào đăng ký tham gia hoạt động này."
                          />
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* SECTION 4: QR CODE */}
          {activeSection === "qrcode" && (
            <Card className="gap-0 py-0 overflow-hidden shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
                <div className="flex items-center gap-2">
                  <QrCode className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">
                    Phiên điểm danh QR Code
                  </h2>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigate(`/admin/activities/${activity.id}/attendance`)
                  }
                  className="gap-1.5"
                >
                  <ExternalLink className="size-3.5" />
                  Trình chiếu toàn màn hình
                </Button>
              </div>
              <CardContent className="p-5 space-y-4">
                {attendanceOverview?.activeSession ? (
                  <div className="rounded-xl border border-success/30 bg-success/5 p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full bg-success animate-pulse" />
                        <span className="font-semibold text-foreground">
                          Đang mở phiên{" "}
                          {attendanceOverview.activeSession.type === "CHECK_IN"
                            ? "Điểm danh VÀO (Check-in)"
                            : "Điểm danh RA (Check-out)"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Mở lúc:{" "}
                        {formatDateTimeVN(
                          attendanceOverview.activeSession.startedAt,
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() =>
                          navigate(
                            `/admin/activities/${activity.id}/attendance`,
                          )
                        }
                        className="gap-1.5"
                      >
                        <ScanFace className="size-3.5" />
                        Xem mã QR trực tiếp
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={sessionBusy}
                        onClick={handleCloseSession}
                        className="gap-1.5"
                      >
                        <Square className="size-3.5" />
                        Đóng phiên
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-3">
                    <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-accent text-primary">
                      <QrCode className="size-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Chưa có phiên điểm danh nào đang mở
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        Mở nhanh phiên Check-in hoặc Check-out (15 phút) để sinh
                        viên quét mã và xác thực GPS/Selfie.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <Button
                        size="sm"
                        disabled={isCompleted || sessionBusy}
                        onClick={() => handleOpenSession("CHECK_IN")}
                        className="gap-1.5"
                      >
                        <Play className="size-3.5" />
                        Mở phiên Check-in (15p)
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isCompleted || sessionBusy}
                        onClick={() => handleOpenSession("CHECK_OUT")}
                        className="gap-1.5"
                      >
                        <Play className="size-3.5" />
                        Mở phiên Check-out (15p)
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* SECTION 5: LỊCH SỬ THAY ĐỔI (SUPER_ADMIN) */}
          {activeSection === "history" && isSuperAdmin && (
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
              <Table>
                <TableHeader className="bg-secondary">
                  <TableRow>
                    <TableHead>Thời gian</TableHead>
                    <TableHead>Người thực hiện</TableHead>
                    <TableHead>Hành động</TableHead>
                    <TableHead>Địa chỉ IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isHistoryLoading ? (
                    <AdminTableRowSkeleton columns={4} />
                  ) : auditLogs.length > 0 ? (
                    auditLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs tabular-nums">
                          {formatDateTimeVN(log.createdAt)}
                        </TableCell>
                        <TableCell className="text-xs font-medium">
                          {log.userEmail || log.actorType || "Hệ thống"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {log.ipAddress || "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="p-0">
                        <EmptyState
                          title="Chưa có lịch sử thay đổi"
                          description="Chưa ghi nhận nhật ký thao tác nào cho hoạt động này."
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>

      {/* Edit Activity Dialog */}
      <AdminActivityEditDialog
        activity={activity}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onUpdated={() => fetchAll(true)}
      />

      {/* Review Activity Approval Dialog */}
      <AdminActivityReviewDialog
        activity={isReviewDialogOpen ? activity : null}
        onClose={() => setIsReviewDialogOpen(false)}
        onSuccess={() => fetchAll(true)}
      />

      {/* Assign STAFF Coordinators Dialog */}
      <AdminActivityCoordinatorsDialog
        activity={isCoordinatorsDialogOpen ? activity : null}
        onClose={() => setIsCoordinatorsDialogOpen(false)}
      />

      {/* Image Preview Dialog */}
      <Dialog
        open={Boolean(previewImage)}
        onOpenChange={(open) => !open && setPreviewImage(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{activity.name}</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <img
              src={previewImage}
              alt={activity.name}
              className="w-full max-h-[75vh] object-contain rounded-lg"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
        title="Xác nhận xóa hoạt động"
        description={`Bạn có chắc muốn xóa hoạt động "${activity.name}"? Hành động này không thể hoàn tác.`}
        confirmLabel="Xóa hoạt động"
        variant="destructive"
        onConfirm={handleDeleteActivity}
      />
    </div>
  );
}
