import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import axios from "axios";
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Flag,
  Info,
  MapPin,
  Navigation,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";

import { activityApi } from "@/api/activityApi";
import { attendanceApi } from "@/api/attendanceApi";
import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
import { useAuth } from "@/context/AuthContext";
import type { Activity } from "@/types/volunteer.types";
import type {
  ActiveAttendanceSession,
  CheckInResult,
} from "@/types/attendance.types";
import { VolunteerCheckInModal } from "@/components/activities/VolunteerCheckInModal";
import {
  formatDateTimeVN,
  getRegistrationStatusBadge,
} from "@/lib/activity-helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import huyHieuDoan from "@/assets/HuyHieuDoan.png";

export const DetailActivitiesPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, hasRole } = useAuth();
  const isVolunteer = hasRole(["VOLUNTEER"]);

  const [activity, setActivity] = useState<Activity | null>(null);
  const [selectedLocationIndex, setSelectedLocationIndex] = useState(0);
  const [registrationStatus, setRegistrationStatus] = useState<string | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingAction, setIsLoadingAction] = useState(false);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);

  // Active attendance session state (Step A)
  const [activeSession, setActiveSession] =
    useState<ActiveAttendanceSession | null>(null);
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [sessionRemainingSeconds, setSessionRemainingSeconds] = useState(0);

  const fetchActiveSession = useCallback(async () => {
    if (!id || !isAuthenticated) return;
    try {
      const sess = await attendanceApi.getActiveSession(id);
      setActiveSession(sess);
      if (sess && sess.remainingSeconds > 0) {
        setSessionRemainingSeconds(sess.remainingSeconds);
      } else {
        setSessionRemainingSeconds(0);
      }
    } catch {
      setActiveSession(null);
      setSessionRemainingSeconds(0);
    }
  }, [id, isAuthenticated]);

  const fetchActivityAndStatus = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [actRes, myRegsRes] = await Promise.allSettled([
        activityApi.getById(id),
        isAuthenticated && isVolunteer
          ? activityApi.getMyRegistrations({ pageSize: 100 })
          : Promise.resolve({ items: [] }),
      ]);

      if (actRes.status === "fulfilled") {
        setActivity(actRes.value);
      } else {
        setActivity(null);
      }

      if (myRegsRes.status === "fulfilled") {
        const found = myRegsRes.value.items?.find((r) => r.activityId === id);
        setRegistrationStatus(found ? found.registrationStatus : null);
      }
    } catch (error) {
      console.error("Lỗi khi tải chi tiết hoạt động:", error);
    } finally {
      setIsLoading(false);
    }
  }, [id, isAuthenticated, isVolunteer]);

  useEffect(() => {
    fetchActivityAndStatus();
    fetchActiveSession();

    // Poll active session every 15s to react to admin opening/closing sessions
    const interval = setInterval(() => {
      fetchActiveSession();
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchActivityAndStatus, fetchActiveSession]);

  useDashboardRealtime({
    onActivityChanged: () => {
      fetchActivityAndStatus();
      fetchActiveSession();
    },
  });

  // Real-time second-by-second countdown for the active attendance window
  useEffect(() => {
    if (!activeSession || sessionRemainingSeconds <= 0) return;

    const timer = setInterval(() => {
      setSessionRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          fetchActiveSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeSession, sessionRemainingSeconds, fetchActiveSession]);

  const handleCheckInSuccess = (_res: CheckInResult) => {
    setActiveSession((prev) => (prev ? { ...prev, hasAttended: true } : null));
    fetchActivityAndStatus();
    fetchActiveSession();
  };

  const handleRegister = async () => {
    if (!isAuthenticated) {
      toast.info(
        "Vui lòng đăng nhập tài khoản Tình nguyện viên để đăng ký tham gia hoạt động.",
      );
      navigate("/login");
      return;
    }

    if (!isVolunteer) {
      toast.warning(
        "Chỉ tài khoản Tình nguyện viên mới có thể đăng ký tham gia hoạt động.",
      );
      return;
    }

    if (!activity) return;

    setIsLoadingAction(true);
    try {
      await activityApi.register(activity.id);
      toast.success("Đăng ký tham gia hoạt động thành công!");
      await fetchActivityAndStatus();
    } catch (err: unknown) {
      let msg = "Không thể đăng ký hoạt động. Vui lòng thử lại sau.";
      if (axios.isAxiosError(err)) {
        const data = err.response?.data;
        msg = data?.message || data?.detail || data?.title || msg;
      }
      toast.error(msg);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!activity) return;

    setIsLoadingAction(true);
    try {
      await activityApi.cancelRegistration(activity.id);
      toast.success("Hủy đăng ký hoạt động thành công.");
      await fetchActivityAndStatus();
    } catch (err: unknown) {
      let msg = "Không thể hủy đăng ký hoạt động.";
      if (axios.isAxiosError(err)) {
        const data = err.response?.data;
        msg = data?.message || data?.detail || data?.title || msg;
      }
      toast.error(msg);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Đã sao chép liên kết hoạt động vào bộ nhớ tạm!");
      } else {
        toast.info(window.location.href);
      }
    } catch {
      toast.info(window.location.href);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-frame py-8">
        <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-24" />
          </div>
          <Skeleton className="h-44 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Skeleton className="h-64 w-full rounded-xl" />
              <Skeleton className="h-48 w-full rounded-xl" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-80 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
        <div className="rounded-full bg-secondary p-4 text-muted-foreground mb-4">
          <Flag className="size-8" />
        </div>
        <h2 className="text-xl font-bold text-foreground">
          Không tìm thấy hoạt động
        </h2>
        <p className="mt-1 text-sm text-muted-foreground max-w-md">
          Hoạt động bạn đang tìm kiếm không tồn tại hoặc đã bị gỡ bỏ khỏi hệ
          thống.
        </p>
        <div className="mt-6 flex gap-3">
          <Button asChild variant="default">
            <Link to="/activities">Xem danh sách hoạt động</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Về trang chủ</Link>
          </Button>
        </div>
      </div>
    );
  }

  const isWalkIn = activity.requiresRegistration === false;
  const isStarted = new Date() >= new Date(activity.startTime);
  const isEnded = new Date() >= new Date(activity.endTime);
  const isDeadlinePassed = Boolean(
    !isWalkIn &&
      activity.registrationDeadline &&
      new Date() > new Date(activity.registrationDeadline),
  );
  const isFull =
    activity.capacity && activity.capacity > 0
      ? activity.registeredCount >= activity.capacity
      : false;

  const canRegister =
    !isWalkIn &&
    (activity.status === "OPEN" || activity.status === "PUBLISHED") &&
    !isStarted &&
    !isDeadlinePassed &&
    !isFull &&
    (!registrationStatus || registrationStatus === "CANCELLED");

  const canCancel =
    (registrationStatus === "REGISTERED" || registrationStatus === "PENDING") &&
    !isStarted &&
    activity.status !== "ONGOING" &&
    activity.status !== "COMPLETED" &&
    activity.status !== "CANCELLED";

  const regBadge = getRegistrationStatusBadge(registrationStatus);

  const progressPercent =
    activity.capacity && activity.capacity > 0
      ? Math.min(
          100,
          Math.round((activity.registeredCount / activity.capacity) * 100),
        )
      : 0;

  const remainingSpots = activity.capacity
    ? Math.max(0, activity.capacity - activity.registeredCount)
    : null;

  const activeLocation =
    activity.locations && activity.locations.length > 0
      ? activity.locations[selectedLocationIndex] || activity.locations[0]
      : null;

  const primaryLocationName =
    activity.locations && activity.locations.length > 0
      ? activity.locations[0].name +
        (activity.locations.length > 1
          ? ` (+${activity.locations.length - 1} điểm)`
          : "")
      : "Khuôn viên Trường ĐH Đồng Tháp";

  const getHeroStatusBadge = (status: string) => {
    switch (status) {
      case "OPEN":
      case "PUBLISHED":
        return {
          label: "Đang mở đăng ký",
          dotColor: "bg-accent-cyan animate-pulse",
          pillClass: "bg-success/25 text-white border-success/50",
        };
      case "UPCOMING":
        return {
          label: "Sắp diễn ra",
          dotColor: "bg-accent-cyan",
          pillClass: "bg-info/25 text-white border-info/50",
        };
      case "ONGOING":
        return {
          label: "Đang diễn ra",
          dotColor: "bg-faculty-gold animate-pulse",
          pillClass: "bg-primary/40 text-white border-white/30",
        };
      case "COMPLETED":
        return {
          label: "Đã hoàn thành",
          dotColor: "bg-sidebar-foreground",
          pillClass: "bg-white/10 text-sidebar-foreground border-white/20",
        };
      case "CANCELLED":
        return {
          label: "Đã hủy",
          dotColor: "bg-destructive",
          pillClass: "bg-destructive/25 text-white border-destructive/50",
        };
      case "DRAFT":
        return {
          label: "Bản nháp",
          dotColor: "bg-faculty-gold",
          pillClass: "bg-warning/25 text-faculty-gold border-warning/50",
        };
      default:
        return {
          label: status,
          dotColor: "bg-sidebar-foreground",
          pillClass: "bg-white/10 text-sidebar-foreground border-white/20",
        };
    }
  };

  return (
    <div className="min-h-screen bg-frame py-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Thanh Điều Hướng Trên Cùng */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <Link to="/activities">
                <ArrowLeft className="size-4" /> Quay lại danh sách
              </Link>
            </Button>
            <span className="hidden sm:inline text-border-strong">/</span>
            <span className="hidden sm:inline truncate max-w-xs font-medium text-foreground">
              {activity.name}
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="gap-1.5 text-xs sm:text-sm"
          >
            <Share2 className="size-3.5" /> Chia sẻ
          </Button>
        </div>

        {/* Thông báo Trạng Thái Đăng Ký Của Người Dùng (nếu đã đăng ký) */}
        {registrationStatus && regBadge && (
          <div
            className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border p-4 shadow-sm ${
              registrationStatus === "APPROVED"
                ? "border-success/30 bg-success/10 text-foreground"
                : registrationStatus === "REJECTED"
                  ? "border-destructive/30 bg-destructive/10 text-foreground"
                  : registrationStatus === "CANCELLED"
                    ? "border-border bg-secondary text-muted-foreground"
                    : "border-warning/30 bg-warning/10 text-foreground"
            }`}
          >
            <div className="flex items-center gap-3">
              {registrationStatus === "APPROVED" ? (
                <CheckCircle2 className="size-5 shrink-0 text-success" />
              ) : registrationStatus === "REJECTED" ? (
                <XCircle className="size-5 shrink-0 text-destructive" />
              ) : registrationStatus === "CANCELLED" ? (
                <Info className="size-5 shrink-0 text-muted-foreground" />
              ) : (
                <Clock className="size-5 shrink-0 text-warning animate-pulse" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Trạng thái hồ sơ của bạn:
                  </span>
                  <Badge variant="outline" className={regBadge.className}>
                    {regBadge.label}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs sm:text-sm font-medium">
                  {registrationStatus === "APPROVED"
                    ? "Hồ sơ của bạn đã được duyệt tham gia! Vui lòng có mặt đúng giờ và điểm danh GPS tại điểm tập kết."
                    : registrationStatus === "REJECTED"
                      ? "Rất tiếc, hồ sơ của bạn chưa đủ điều kiện hoặc chỉ tiêu tuyển chọn đã đủ."
                      : registrationStatus === "CANCELLED"
                        ? "Bạn đã hủy đăng ký hoạt động này."
                        : "Hồ sơ đã gửi thành công và đang được Ban tổ chức xét duyệt. Vui lòng theo dõi thông báo."}
                </p>
              </div>
            </div>

            {canCancel && (
              <Button
                variant="outline"
                size="sm"
                className="border-destructive/30 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0 text-xs"
                onClick={() => setIsCancelConfirmOpen(true)}
                disabled={isLoadingAction}
              >
                Hủy đăng ký
              </Button>
            )}
          </div>
        )}

        {/* Hero Card Đầu Trang */}
        <Card className="relative overflow-hidden rounded-2xl border border-sidebar-border bg-gradient-hero p-6 sm:p-8 text-white shadow-lg">
          {/* Hiệu ứng ánh sáng nền & Huy hiệu chìm */}
          <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-accent-cyan/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-primary/25 blur-3xl" />
          <img
            src={huyHieuDoan}
            alt=""
            className="pointer-events-none absolute -bottom-10 -right-6 size-64 object-contain opacity-10 select-none"
          />

          <div className="relative z-10 space-y-6">
            {/* Hàng 1: Trạng thái, Chiến dịch & Quyền lợi TNV */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Trạng thái hoạt động */}
                {(() => {
                  const heroStatus = getHeroStatusBadge(activity.status);
                  return (
                    <span
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-md ${heroStatus.pillClass}`}
                    >
                      <span
                        className={`size-2 rounded-full ${heroStatus.dotColor}`}
                      />
                      {heroStatus.label}
                    </span>
                  );
                })()}

                {/* Tên chiến dịch cha (nếu có) */}
                {activity.campaignName && (
                  <Link
                    to="/campaigns"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-sidebar-foreground backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/20 hover:text-white"
                  >
                    <Flag className="size-3 text-accent-cyan" />
                    <span>Chiến dịch:</span>
                    <strong className="text-white">
                      {activity.campaignName}
                    </strong>
                  </Link>
                )}

                {isWalkIn && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-cyan/40 bg-accent-cyan/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                    <Sparkles className="size-3 text-accent-cyan" />
                    Không cần đăng ký • Tham gia tự do
                  </span>
                )}
              </div>

              {/* Huy hiệu quyền lợi nổi bật */}
              <div className="inline-flex items-center gap-2 rounded-full border border-faculty-gold/40 bg-faculty-gold/15 px-3.5 py-1 text-xs font-bold text-faculty-gold backdrop-blur-md shadow-sm">
                <Award className="size-4 text-faculty-gold shrink-0" />
                <span>+{activity.creditDays} ngày CTXH</span>
              </div>
            </div>

            {/* Hàng 2: Tên hoạt động nổi bật */}
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-tight tracking-tight text-white drop-shadow-xs">
                {activity.name}
              </h1>
            </div>

            {/* Hàng 3: Đơn vị tổ chức & Tóm tắt nhanh thông tin */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-t border-white/10 pt-4">
              {/* Đơn vị tổ chức */}
              <div className="flex items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-md">
                  <img
                    src={huyHieuDoan}
                    alt={activity.organizationName}
                    className="size-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground">
                    Đơn vị tổ chức
                  </p>
                  <p className="flex items-center gap-1.5 font-bold text-white text-sm sm:text-base">
                    {activity.organizationName}
                    <CheckCircle2 className="size-4 text-faculty-gold fill-faculty-gold/20" />
                  </p>
                </div>
              </div>

              {/* 3 Thẻ thống kê nhanh */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 w-full lg:w-auto">
                {/* Thời gian */}
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-sidebar-foreground backdrop-blur-xs">
                  <Calendar className="size-4 text-accent-cyan shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-sidebar-foreground font-medium">
                      Bắt đầu
                    </p>
                    <p className="font-semibold text-white truncate">
                      {formatDateTimeVN(activity.startTime)}
                    </p>
                  </div>
                </div>

                {/* Địa điểm */}
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-sidebar-foreground backdrop-blur-xs">
                  <MapPin className="size-4 text-faculty-gold shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-sidebar-foreground font-medium">
                      Địa điểm
                    </p>
                    <p
                      className="font-semibold text-white truncate max-w-[150px] sm:max-w-[180px]"
                      title={primaryLocationName}
                    >
                      {primaryLocationName}
                    </p>
                  </div>
                </div>

                {/* Chỉ tiêu */}
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-sidebar-foreground backdrop-blur-xs">
                  <Users className="size-4 text-accent-cyan shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-sidebar-foreground font-medium">
                      Chỉ tiêu
                    </p>
                    <p className="font-semibold text-white truncate">
                      {activity.registeredCount}/
                      {activity.capacity
                        ? `${activity.capacity} TNV`
                        : "Không giới hạn"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Nội dung 2 Cột */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* CỘT TRÁI (2 Cột): Mô Tả, Quyền Lợi & Địa Điểm GPS */}
          <div className="space-y-6 lg:col-span-2">
            {/* 1. Mô tả chi tiết hoạt động */}
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-bold text-foreground">
                  <FileText className="size-5 text-primary" />
                  Nội dung & Yêu cầu hoạt động
                </CardTitle>
                <CardDescription>
                  Thông tin giới thiệu chi tiết và kế hoạch triển khai của ban
                  tổ chức
                </CardDescription>
              </CardHeader>
              <Separator />
              <CardContent className="pt-4">
                {activity.description ? (
                  <div className="max-w-none text-sm sm:text-base leading-relaxed text-muted-foreground whitespace-pre-line">
                    {activity.description}
                  </div>
                ) : (
                  <p className="text-sm italic text-muted-foreground">
                    Chưa có thông tin mô tả chi tiết cho hoạt động này.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* 2. Quyền lợi tình nguyện viên */}
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-bold text-foreground">
                  <Award className="size-5 text-warning" />
                  Quyền lợi Tình nguyện viên
                </CardTitle>
                <CardDescription>
                  Chế độ ghi nhận ngày công tác xã hội cho sinh viên ĐH Đồng
                  Tháp
                </CardDescription>
              </CardHeader>
              <Separator />
              <CardContent className="pt-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col items-center justify-center rounded-xl border border-primary/20 bg-accent/60 p-4 text-center">
                    <span className="text-2xl font-black text-primary">
                      +{activity.creditDays}
                    </span>
                    <span className="text-xs font-semibold text-foreground mt-0.5">
                      Ngày tình nguyện
                    </span>
                    <span className="text-[11px] text-muted-foreground mt-0.5">
                      Tính vào tiêu chí CTXH & rèn luyện
                    </span>
                  </div>

                  <div className="flex flex-col items-center justify-center rounded-xl border border-success/25 bg-success/10 p-4 text-center">
                    <ShieldCheck className="size-8 text-success mb-1" />
                    <span className="text-xs font-semibold text-foreground">
                      Chứng nhận điện tử
                    </span>
                    <span className="text-[11px] text-muted-foreground mt-0.5">
                      Đoàn trường DThU cấp
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 3. Vùng điểm danh GPS Geofencing */}
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-bold text-foreground">
                    <MapPin className="size-5 text-destructive" />
                    Vùng điểm danh GPS thông minh
                  </CardTitle>
                  <Badge variant="info" className="gap-1.5">
                    <Sparkles className="size-3" />
                    {activity.locations?.length || 0} Điểm tập kết
                  </Badge>
                </div>
                <CardDescription>
                  Tình nguyện viên phải có mặt trong bán kính cho phép tại các
                  tọa độ sau để điểm danh
                </CardDescription>
              </CardHeader>
              <Separator />
              <CardContent className="pt-4 space-y-4">
                {activity.locations &&
                activity.locations.length > 0 &&
                activeLocation ? (
                  <>
                    {/* Bản đồ Google Maps nhúng */}
                    <div className="space-y-2">
                      <div className="relative overflow-hidden rounded-xl border border-border bg-secondary shadow-inner">
                        <iframe
                          title={`Bản đồ ${activeLocation.name}`}
                          className="h-[280px] sm:h-[340px] w-full border-0"
                          loading="lazy"
                          allowFullScreen
                          referrerPolicy="no-referrer-when-downgrade"
                          src={`https://maps.google.com/maps?q=${activeLocation.latitude},${activeLocation.longitude}&hl=vi&z=16&output=embed`}
                        />
                        <div className="absolute top-3 right-3 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-lg border border-border bg-card/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-xs">
                          <MapPin className="size-3.5 shrink-0 text-destructive" />
                          <span className="truncate font-semibold">
                            {activeLocation.name}
                          </span>
                          <span className="text-border-strong">•</span>
                          <span className="shrink-0 font-medium text-primary">
                            Bán kính: {activeLocation.allowedRadiusMeters}m
                          </span>
                        </div>
                      </div>

                      {activity.locations.length > 1 && (
                        <p className="text-[12px] text-muted-foreground italic">
                          * Nhấp vào từng điểm tập kết bên dưới để chuyển góc
                          nhìn bản đồ.
                        </p>
                      )}
                    </div>

                    {/* Danh sách các điểm tập kết */}
                    <div className="space-y-3">
                      {activity.locations.map((loc, idx) => {
                        const isSelected = selectedLocationIndex === idx;
                        return (
                          <div
                            key={loc.id || idx}
                            onClick={() => setSelectedLocationIndex(idx)}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 transition-all cursor-pointer ${
                              isSelected
                                ? "border-primary bg-accent/60 ring-1 ring-primary/20 shadow-sm"
                                : "border-border bg-card hover:border-border-strong hover:bg-secondary/50 shadow-sm"
                            }`}
                          >
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                    isSelected
                                      ? "bg-primary text-primary-foreground"
                                      : "bg-destructive/10 text-destructive"
                                  }`}
                                >
                                  {idx + 1}
                                </span>
                                <h4 className="font-bold text-foreground truncate text-sm sm:text-base">
                                  {loc.name}
                                </h4>
                                {isSelected && (
                                  <Badge variant="info" className="text-[10px] uppercase tracking-wider">
                                    Đang xem
                                  </Badge>
                                )}
                              </div>
                              {loc.address && (
                                <p className="text-xs text-muted-foreground pl-8">
                                  {loc.address}
                                </p>
                              )}
                              <p className="text-[11px] text-muted-foreground font-mono pl-8">
                                Tọa độ: {loc.latitude.toFixed(6)},{" "}
                                {loc.longitude.toFixed(6)} • Bán kính cho phép:{" "}
                                <strong className="text-primary">
                                  {loc.allowedRadiusMeters}m
                                </strong>
                              </p>
                            </div>

                            {/* 2 nút: Chỉ đường & Xem vị trí */}
                            <div
                              className="flex flex-wrap items-center gap-2 pl-8 sm:pl-0 shrink-0 self-start sm:self-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                asChild
                                variant="default"
                                size="sm"
                                className="h-8 gap-1.5 text-xs shadow-sm"
                              >
                                <a
                                  href={`https://www.google.com/maps/dir/?api=1&destination=${loc.latitude},${loc.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <Navigation className="size-3.5" />
                                  Chỉ đường
                                </a>
                              </Button>
                              <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1.5 text-xs text-foreground border-border hover:bg-secondary"
                              >
                                <a
                                  href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <ExternalLink className="size-3.5 text-muted-foreground" />
                                  Xem vị trí
                                </a>
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="text-sm italic text-muted-foreground">
                    Chưa cập nhật tọa độ GPS cụ thể cho hoạt động này.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* CỘT PHẢI (1 Cột): Sticky Panel Đăng Ký & Thông Tin Tiến Độ */}
          <div className="space-y-6">
            <Card className="sticky top-20 border-border shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-base sm:text-lg font-bold text-foreground">
                  Thông tin tham gia
                </CardTitle>
                <CardDescription>
                  Kiểm tra chỉ tiêu và tiến độ đăng ký của hoạt động
                </CardDescription>
              </CardHeader>
              <Separator />

              <CardContent className="space-y-4 pt-4 text-sm">
                {/* Tiến độ tuyển quân */}
                <div className="space-y-2 rounded-xl bg-secondary p-3.5 border border-border">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-foreground">
                      <Users className="size-4 text-primary" />
                      Chỉ tiêu tuyển dụng
                    </span>
                    <span className="text-foreground">
                      <strong>{activity.registeredCount}</strong> /{" "}
                      {activity.capacity
                        ? `${activity.capacity} TNV`
                        : "Vô hạn"}
                    </span>
                  </div>

                  <Progress
                    aria-label="Tiến độ đăng ký"
                    value={progressPercent}
                    tone={isFull ? "destructive" : "primary"}
                  />

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Đã đạt {progressPercent}%</span>
                    <span>
                      {remainingSpots !== null
                        ? remainingSpots === 0
                          ? "Đã đủ chỉ tiêu"
                          : `Còn lại ${remainingSpots} suất`
                        : "Tuyển không giới hạn"}
                    </span>
                  </div>
                </div>

                {/* Khung thời gian chi tiết */}
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="size-4 text-primary mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        Thời gian bắt đầu
                      </p>
                      <p className="text-xs text-muted-foreground font-medium">
                        {formatDateTimeVN(activity.startTime)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Clock className="size-4 text-info mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        Thời gian kết thúc
                      </p>
                      <p className="text-xs text-muted-foreground font-medium">
                        {formatDateTimeVN(activity.endTime)}
                      </p>
                    </div>
                  </div>

                  {!isWalkIn && activity.registrationDeadline && (
                    <div className="flex items-start gap-2.5">
                      <Clock
                        className={`size-4 mt-0.5 shrink-0 ${
                          isDeadlinePassed ? "text-destructive" : "text-warning"
                        }`}
                      />
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          Hạn chót đăng ký
                        </p>
                        <p
                          className={`text-xs font-medium ${
                            isDeadlinePassed
                              ? "text-destructive"
                              : "text-muted-foreground"
                          }`}
                        >
                          {formatDateTimeVN(activity.registrationDeadline)}
                          {isDeadlinePassed ? " (Đã hết hạn)" : ""}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-2.5">
                    <Building2 className="size-4 text-success mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        Đơn vị phụ trách
                      </p>
                      <p className="text-xs text-muted-foreground font-medium">
                        {activity.organizationName}
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Nút Hành Động Đăng Ký / Điểm danh tự do */}
                <div className="space-y-2 pt-1">
                  {isWalkIn ? (
                    !isAuthenticated ? (
                      <Button
                        type="button"
                        size="lg"
                        onClick={() => navigate("/login")}
                        className="w-full font-bold shadow-sm"
                      >
                        Đăng nhập để điểm danh
                      </Button>
                    ) : activeSession && sessionRemainingSeconds > 0 ? (
                      activeSession.hasAttended ? (
                        <Button
                          type="button"
                          size="lg"
                          disabled
                          className="w-full bg-success/15 text-success font-semibold"
                        >
                          <CheckCircle2 className="size-4 mr-1.5" />
                          Đã điểm danh phiên{" "}
                          {activeSession.type === "CHECK_IN" ? "Vào" : "Ra"}
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="lg"
                          onClick={() => setIsCheckInModalOpen(true)}
                          className="w-full bg-success hover:bg-success/90 text-white font-bold shadow-sm"
                        >
                          Điểm danh{" "}
                          {activeSession.type === "CHECK_IN" ? "Vào" : "Ra"}{" "}
                          ngay
                        </Button>
                      )
                    ) : (
                      <div className="rounded-lg border border-info/30 bg-info/10 p-3 text-xs text-foreground leading-relaxed">
                        <p className="font-semibold text-info">
                          Tham gia tự do — Không cần đăng ký trước
                        </p>
                        <p className="mt-0.5 text-muted-foreground">
                          {isEnded
                            ? "Hoạt động đã kết thúc."
                            : "Bạn chỉ cần đến địa điểm tổ chức và điểm danh khi cán bộ mở phiên QR/GPS."}
                        </p>
                      </div>
                    )
                  ) : canRegister ? (
                    <Button
                      type="button"
                      size="lg"
                      disabled={isLoadingAction}
                      onClick={handleRegister}
                      className="w-full font-bold shadow-sm"
                    >
                      {isLoadingAction
                        ? "Đang xử lý..."
                        : isAuthenticated
                          ? "Đăng ký tham gia ngay"
                          : "Đăng nhập để đăng ký"}
                    </Button>
                  ) : canCancel ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      disabled={isLoadingAction}
                      onClick={() => setIsCancelConfirmOpen(true)}
                      className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive font-semibold"
                    >
                      {isLoadingAction ? "Đang xử lý..." : "Hủy đăng ký"}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="lg"
                      disabled
                      className="w-full cursor-not-allowed bg-muted text-muted-foreground font-semibold"
                    >
                      {isEnded
                        ? "Hoạt động đã kết thúc"
                        : isStarted
                          ? "Hoạt động đang diễn ra"
                          : isDeadlinePassed
                            ? "Đã hết hạn đăng ký"
                            : isFull
                              ? "Đã đủ số lượng chỉ tiêu"
                              : registrationStatus === "APPROVED"
                                ? "Bạn đã được duyệt tham gia"
                                : registrationStatus === "PENDING" ||
                                    registrationStatus === "REGISTERED"
                                  ? "Đang chờ ban tổ chức duyệt"
                                  : "Chưa mở đăng ký"}
                    </Button>
                  )}

                  <p className="text-[11px] text-center text-muted-foreground">
                    Tuân thủ nội quy và điều lệ Tình nguyện viên DThU
                  </p>
                </div>

                {/* Lưu ý nhỏ */}
                <div className="rounded-lg bg-accent/60 p-3 text-xs text-foreground space-y-1.5 border border-primary/20">
                  <p className="font-semibold text-accent-foreground flex items-center gap-1">
                    <Info className="size-3.5 text-primary" /> Lưu ý quan trọng:
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-muted-foreground">
                    <li>Có mặt trước 15 phút tại địa điểm tập kết.</li>
                    <li>Mặc trang phục chỉnh tề (áo Đoàn / áo đồng phục).</li>
                    <li>
                      Bật định vị GPS trên điện thoại để điểm danh hợp lệ.
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Modal Điểm danh TNV (Step A) */}
      {activity && (
        <VolunteerCheckInModal
          activity={activity}
          activeSession={activeSession}
          open={isCheckInModalOpen}
          onOpenChange={setIsCheckInModalOpen}
          onSuccess={handleCheckInSuccess}
        />
      )}

      {/* Hộp thoại xác nhận hủy đăng ký */}
      <ConfirmDialog
        open={isCancelConfirmOpen}
        onOpenChange={setIsCancelConfirmOpen}
        title="Xác nhận hủy đăng ký hoạt động"
        description="Bạn có chắc chắn muốn hủy đăng ký tham gia hoạt động này? Bạn sẽ cần đăng ký lại nếu muốn tham gia sau này (trong thời gian hoạt động còn mở)."
        confirmLabel="Xác nhận hủy"
        cancelLabel="Giữ lại"
        variant="destructive"
        loading={isLoadingAction}
        onConfirm={handleCancelRegistration}
      />
    </div>
  );
};
