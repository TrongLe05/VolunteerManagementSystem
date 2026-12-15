import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import axios from "axios";
import {
  CalendarHeart,
  ClipboardCheck,
  Globe,
  MoreHorizontal,
  Pencil,
  Plus,
  ScanFace,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import type { Organization } from "@/types/auth.types";
import type {
  Activity,
  ActivityLocationInput,
  Campaign,
} from "@/types/volunteer.types";
import { useAuth } from "@/context/AuthContext";
import { activityApi } from "@/api/activityApi";
import {
  formatDateTimeVN,
  getActivityStatusConfig,
} from "@/lib/activity-helpers";
import { AdminActivityCoordinatorsDialog } from "./AdminActivityCoordinatorsDialog";
import { AdminActivityReviewDialog } from "./AdminActivityReviewDialog";
import { AdminRegistrationsDialog } from "./AdminRegistrationsDialog";
import { LocationMapPicker } from "./LocationMapPicker";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toaster";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminTableRowSkeleton } from "@/components/common/Skeletons";

interface AdminActivitiesTabProps {
  activities: Activity[];
  campaigns: Campaign[];
  organizations?: Organization[];
  onRefresh: () => void;
  isLoading?: boolean;
}

interface StatusOption {
  value: string;
  label: string;
}

const ACTIVITY_STATUS_LIST: StatusOption[] = [
  { value: "DRAFT", label: "Bản nháp (DRAFT)" },
  { value: "PENDING_APPROVAL", label: "Chờ phê duyệt (PENDING_APPROVAL)" },
  { value: "APPROVED", label: "Đã phê duyệt (APPROVED)" },
  { value: "REJECTED", label: "Bị từ chối (REJECTED)" },
  { value: "OPEN", label: "Mở đăng ký (OPEN)" },
  { value: "ONGOING", label: "Đang diễn ra (ONGOING)" },
  { value: "COMPLETED", label: "Đã hoàn thành (COMPLETED)" },
  { value: "CANCELLED", label: "Đã hủy (CANCELLED)" },
];

function getLocalDateString(date: Date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDefaultActivityTimesForCampaign(camp?: Campaign | null) {
  const now = new Date();
  const todayStr = getLocalDateString(now);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = getLocalDateString(tomorrow);

  let targetDate = now.getHours() >= 7 ? tomorrowStr : todayStr;

  if (camp?.startDate && camp?.endDate) {
    if (targetDate < camp.startDate || targetDate > camp.endDate) {
      targetDate = camp.startDate >= todayStr ? camp.startDate : todayStr;
    }
  }

  const start = new Date(`${targetDate}T07:30:00`);
  const deadlineCandidate = new Date(start.getTime() - 60 * 60 * 1000);
  const deadline =
    deadlineCandidate > now
      ? deadlineCandidate
      : new Date(now.getTime() + 60 * 60 * 1000);

  return {
    start: `${targetDate}T07:30:00`,
    end: `${targetDate}T11:30:00`,
    deadline: deadline <= start ? deadline : start,
  };
}

export function AdminActivitiesTab({
  activities,
  campaigns,
  organizations = [],
  onRefresh,
  isLoading = false,
}: AdminActivitiesTabProps) {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const isSuperAdmin = hasRole(["SUPER_ADMIN"]);
  const isOrgAdmin = hasRole(["ORGANIZATION_ADMIN"]);
  const isStaffOnly = !isSuperAdmin && !isOrgAdmin && hasRole(["STAFF"]);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [reviewActivity, setReviewActivity] = useState<Activity | null>(null);
  const [approvingActivity, setApprovingActivity] = useState<Activity | null>(
    null,
  );
  const [coordinatorsActivity, setCoordinatorsActivity] =
    useState<Activity | null>(null);
  const [submittingApprovalId, setSubmittingApprovalId] = useState<
    string | null
  >(null);
  const [publishingActivityId, setPublishingActivityId] = useState<
    string | null
  >(null);
  const [deletingActivity, setDeletingActivity] = useState<Activity | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePublishActivity = async (act: Activity) => {
    setPublishingActivityId(act.id);
    try {
      await activityApi.publishActivity(act.id);
      toast.success(`Đã công bố hoạt động "${act.name}"!`);
      onRefresh();
    } catch (error) {
      const msg =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : "Không thể công bố hoạt động.";
      toast.error(msg);
    } finally {
      setPublishingActivityId(null);
    }
  };

  const handleSubmitForApproval = async (act: Activity) => {
    setSubmittingApprovalId(act.id);
    try {
      await activityApi.submitForApproval(act.id);
      toast.success(`Đã trình duyệt hoạt động "${act.name}" lên cấp trên.`);
      onRefresh();
    } catch (error) {
      const msg =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : "Không thể trình duyệt hoạt động.";
      toast.error(msg);
    } finally {
      setSubmittingApprovalId(null);
    }
  };

  // Bộ lọc danh sách hoạt động
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCampaignId, setFilterCampaignId] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const filteredActivities = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activities.filter((act) => {
      if (filterCampaignId === "STANDALONE") {
        if (act.campaignId !== null) return false;
      } else if (
        filterCampaignId !== "ALL" &&
        act.campaignId !== filterCampaignId
      ) {
        return false;
      }
      if (
        filterStatus !== "ALL" &&
        act.status?.toUpperCase() !== filterStatus
      ) {
        return false;
      }
      if (q) {
        const hay = `${act.name} ${act.campaignName ?? "Hoạt động độc lập"} ${act.organizationName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, searchTerm, filterCampaignId, filterStatus]);

  const hasActiveFilters = Boolean(
    searchTerm.trim() || filterCampaignId !== "ALL" || filterStatus !== "ALL",
  );

  const resetFilters = () => {
    setSearchTerm("");
    setFilterCampaignId("ALL");
    setFilterStatus("ALL");
  };

  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(
    null,
  );
  const [selectedOrgId, setSelectedOrgId] = useState<string>("");
  const [requiresRegistration, setRequiresRegistration] =
    useState<boolean>(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [registrationDeadline, setRegistrationDeadline] = useState<
    Date | undefined
  >(undefined);
  const [capacity, setCapacity] = useState<string>("50");
  const [creditDays, setCreditDays] = useState<string>("1");
  const [selectedStatus, setSelectedStatus] = useState<StatusOption>(
    ACTIVITY_STATUS_LIST[1],
  );
  const [locations, setLocations] = useState<ActivityLocationInput[]>([
    {
      name: "Khuôn viên Trường Đại học Đồng Tháp",
      address: "783 Phạm Hữu Lầu, P.6, TP. Cao Lãnh, Đồng Tháp",
      latitude: 10.4602,
      longitude: 105.6425,
      allowedRadiusMeters: 150,
    },
  ]);

  const openCreateModal = () => {
    setEditingActivity(null);
    setSelectedCampaign(null);
    setSelectedOrgId(user?.organizationId || organizations[0]?.id || "");
    setRequiresRegistration(true);
    setName("");
    setDescription("");
    const defaultTimes = getDefaultActivityTimesForCampaign(null);
    setStartDate(new Date(defaultTimes.start));
    setEndDate(new Date(defaultTimes.end));
    setRegistrationDeadline(defaultTimes.deadline);
    setCapacity("");
    setCreditDays("1");
    setSelectedStatus(ACTIVITY_STATUS_LIST[1]);
    setLocations([
      {
        name: "Khuôn viên Trường Đại học Đồng Tháp",
        address: "783 Phạm Hữu Lầu, P.6, TP. Cao Lãnh, Đồng Tháp",
        latitude: 10.4602,
        longitude: 105.6425,
        allowedRadiusMeters: 150,
      },
    ]);
    setIsFormOpen(true);
  };

  const openEditModal = (act: Activity) => {
    setEditingActivity(act);
    setSelectedCampaign(
      act.campaignId ? campaigns.find((c) => c.id === act.campaignId) || null : null,
    );
    setSelectedOrgId(act.organizationId || "");
    setRequiresRegistration(act.requiresRegistration ?? true);
    setName(act.name);
    setDescription(act.description || "");
    const start = act.startTime ? new Date(act.startTime) : undefined;
    const end = act.endTime ? new Date(act.endTime) : undefined;
    setStartDate(start);
    setEndDate(end);
    setRegistrationDeadline(
      act.registrationDeadline ? new Date(act.registrationDeadline) : undefined,
    );
    setCapacity(act.capacity ? String(act.capacity) : "");
    setCreditDays(String(act.creditDays));

    // Tự động suy luận trạng thái chuẩn xác theo thời gian nếu không phải trạng thái chờ/nháp/duyệt/từ chối/hủy
    let targetStatus = act.status;
    if (
      act.status !== "DRAFT" &&
      act.status !== "PENDING_APPROVAL" &&
      act.status !== "APPROVED" &&
      act.status !== "REJECTED" &&
      act.status !== "CANCELLED"
    ) {
      const now = new Date();
      if (end && end <= now) {
        targetStatus = "COMPLETED";
      } else if (start && start <= now) {
        targetStatus = "ONGOING";
      } else if (start && start > now) {
        targetStatus = "OPEN";
      }
    }

    setSelectedStatus(
      ACTIVITY_STATUS_LIST.find((s) => s.value === targetStatus) ||
        ACTIVITY_STATUS_LIST[1],
    );
    setLocations(
      act.locations?.length
        ? act.locations.map((l) => ({
            name: l.name,
            address: l.address || "",
            latitude: l.latitude,
            longitude: l.longitude,
            allowedRadiusMeters: l.allowedRadiusMeters,
          }))
        : [
            {
              name: "Khuôn viên Trường Đại học Đồng Tháp",
              address: "783 Phạm Hữu Lầu, P.6, TP. Cao Lãnh, Đồng Tháp",
              latitude: 10.4602,
              longitude: 105.6425,
              allowedRadiusMeters: 150,
            },
          ],
    );
    setIsFormOpen(true);
  };

  const handleStartDateChange = (d: Date | undefined) => {
    setStartDate(d);
    if (
      editingActivity &&
      selectedStatus.value !== "DRAFT" &&
      selectedStatus.value !== "CANCELLED"
    ) {
      const now = new Date();
      if (endDate && endDate <= now) {
        setSelectedStatus(
          ACTIVITY_STATUS_LIST.find((s) => s.value === "COMPLETED") ||
            selectedStatus,
        );
      } else if (d && d <= now) {
        setSelectedStatus(
          ACTIVITY_STATUS_LIST.find((s) => s.value === "ONGOING") ||
            selectedStatus,
        );
      } else if (d && d > now) {
        setSelectedStatus(
          ACTIVITY_STATUS_LIST.find((s) => s.value === "OPEN") ||
            selectedStatus,
        );
      }
    }
  };

  const handleEndDateChange = (d: Date | undefined) => {
    setEndDate(d);
    if (
      editingActivity &&
      selectedStatus.value !== "DRAFT" &&
      selectedStatus.value !== "CANCELLED"
    ) {
      const now = new Date();
      if (d && d <= now) {
        setSelectedStatus(
          ACTIVITY_STATUS_LIST.find((s) => s.value === "COMPLETED") ||
            selectedStatus,
        );
      } else if (startDate && startDate <= now) {
        setSelectedStatus(
          ACTIVITY_STATUS_LIST.find((s) => s.value === "ONGOING") ||
            selectedStatus,
        );
      } else if (startDate && startDate > now) {
        setSelectedStatus(
          ACTIVITY_STATUS_LIST.find((s) => s.value === "OPEN") ||
            selectedStatus,
        );
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error("Vui lòng chọn thời gian bắt đầu và kết thúc.");
      return;
    }

    const now = new Date();
    const todayStr = getLocalDateString(now);

    if (editingActivity) {
      const isStartTimeChanged =
        Math.abs(
          startDate.getTime() - new Date(editingActivity.startTime).getTime(),
        ) >= 1000;
      const isNotStartedYet = [
        "DRAFT",
        "PENDING_APPROVAL",
        "REJECTED",
        "APPROVED",
        "OPEN",
      ].includes((editingActivity.status || "").toUpperCase());

      if (
        (isStartTimeChanged || isNotStartedYet) &&
        getLocalDateString(startDate) < todayStr
      ) {
        toast.error(
          "Ngày bắt đầu hoạt động phải lớn hơn hoặc bằng ngày hiện tại.",
        );
        return;
      }
    } else if (getLocalDateString(startDate) < todayStr) {
      toast.error(
        "Ngày bắt đầu hoạt động phải lớn hơn hoặc bằng ngày hiện tại.",
      );
      return;
    }

    if (endDate <= startDate) {
      toast.error("Thời gian kết thúc phải diễn ra sau thời gian bắt đầu.");
      return;
    }

    if (requiresRegistration) {
      if (!registrationDeadline) {
        toast.error(
          "Vui lòng chọn hạn chót đăng ký cho hoạt động có yêu cầu đăng ký.",
        );
        return;
      }
      if (registrationDeadline > startDate) {
        toast.error(
          "Hạn chót đăng ký phải nhỏ hơn hoặc bằng thời gian bắt đầu hoạt động.",
        );
        return;
      }
      if (editingActivity) {
        const oldDeadlineMs = editingActivity.registrationDeadline
          ? new Date(editingActivity.registrationDeadline).getTime()
          : null;
        const isDeadlineChanged =
          oldDeadlineMs === null ||
          Math.abs(registrationDeadline.getTime() - oldDeadlineMs) >= 1000;
        const isSwitchingToRequired =
          editingActivity.requiresRegistration === false &&
          requiresRegistration;
        if (
          (isDeadlineChanged || isSwitchingToRequired) &&
          registrationDeadline <= now
        ) {
          toast.error("Hạn chót đăng ký phải lớn hơn thời điểm hiện tại.");
          return;
        }
      } else if (registrationDeadline <= now) {
        toast.error("Hạn chót đăng ký phải lớn hơn thời điểm hiện tại.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const startIso = startDate.toISOString();
      const endIso = endDate.toISOString();
      const deadlineIso =
        requiresRegistration && registrationDeadline
          ? registrationDeadline.toISOString()
          : null;
      const parsedCapacity = capacity.trim() ? Number(capacity) : null;

      if (editingActivity) {
        await toast.promise(
          activityApi.update(editingActivity.id, {
            id: editingActivity.id,
            name,
            description: description || null,
            startTime: startIso,
            endTime: endIso,
            registrationDeadline: deadlineIso,
            capacity: parsedCapacity,
            creditDays: Number(creditDays),
            status: selectedStatus.value,
            requiresRegistration,
            locations,
          }),
          {
            loading: "Đang cập nhật hoạt động...",
            success: "Cập nhật hoạt động thành công!",
            error: (err) =>
              axios.isAxiosError(err)
                ? err.response?.data?.message ||
                  err.response?.data?.detail ||
                  "Không thể cập nhật hoạt động."
                : "Lỗi kết nối máy chủ.",
          },
        );
      } else {
        await toast.promise(
          activityApi.create({
            campaignId: selectedCampaign?.id ?? null,
            organizationId: selectedCampaign ? null : selectedOrgId || null,
            name,
            description: description || null,
            startTime: startIso,
            endTime: endIso,
            registrationDeadline: deadlineIso,
            capacity: parsedCapacity,
            creditDays: Number(creditDays),
            requiresRegistration,
            locations,
          }),
          {
            loading: "Đang tạo hoạt động mới...",
            success: "Tạo hoạt động thành công!",
            error: (err) =>
              axios.isAxiosError(err)
                ? err.response?.data?.message ||
                  err.response?.data?.detail ||
                  "Không thể tạo hoạt động."
                : "Lỗi kết nối máy chủ.",
          },
        );
      }

      setIsFormOpen(false);
      onRefresh();
    } catch {
      // Handled by toast.promise
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (act: Activity) => {
    setDeletingActivity(act);
  };

  const handleConfirmDelete = async () => {
    if (!deletingActivity) return;
    try {
      await toast.promise(activityApi.remove(deletingActivity.id), {
        loading: "Đang xóa hoạt động...",
        success: "Đã xóa hoạt động.",
        error: (err) =>
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
              err.response?.data?.detail ||
              "Không thể xóa hoạt động (chỉ xóa được khi chưa có dữ liệu ràng buộc)."
            : "Lỗi kết nối máy chủ.",
      });
      setDeletingActivity(null);
      onRefresh();
    } catch {
      // Handled
    }
  };

  return (
    <div className="space-y-4">
      {/* Card Bộ lọc dữ liệu & Nút tạo hoạt động mới */}
      <Card className="border-border bg-card shadow-sm">
        <CardContent className="p-3.5">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            {/* Tìm kiếm theo tên hoạt động / chiến dịch / đơn vị */}
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm tên hoạt động, chiến dịch, đơn vị..."
                className="pl-9 h-9 text-xs sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Lọc theo chiến dịch */}
              <Select
                value={filterCampaignId}
                onValueChange={setFilterCampaignId}
              >
                <SelectTrigger className="w-full sm:w-52 h-9 text-xs">
                  <SelectValue placeholder="Tất cả chiến dịch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả chiến dịch</SelectItem>
                  <SelectItem value="STANDALONE">Hoạt động độc lập</SelectItem>
                  {campaigns.map((camp) => (
                    <SelectItem key={camp.id} value={camp.id}>
                      {camp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Lọc theo trạng thái */}
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-44 h-9 text-xs">
                  <SelectValue placeholder="Tất cả trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                  <SelectItem value="DRAFT">Bản nháp</SelectItem>
                  <SelectItem value="PENDING_APPROVAL">Chờ phê duyệt</SelectItem>
                  <SelectItem value="APPROVED">Đã phê duyệt</SelectItem>
                  <SelectItem value="REJECTED">Bị từ chối</SelectItem>
                  <SelectItem value="OPEN">Đang mở đăng ký</SelectItem>
                  <SelectItem value="ONGOING">Đang diễn ra</SelectItem>
                  <SelectItem value="COMPLETED">Đã hoàn thành</SelectItem>
                  <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-9 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0 cursor-pointer"
                  title="Xóa tất cả bộ lọc"
                >
                  <X className="size-4" />
                </Button>
              )}

              {!isStaffOnly && (
                <Button
                  size="sm"
                  onClick={openCreateModal}
                  className="h-9 gap-1.5 shrink-0 sm:ml-auto"
                >
                  <Plus className="size-4" />
                  Tạo Hoạt động mới
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bảng danh sách hoạt động nằm độc lập bên ngoài Card */}
      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-secondary">
              <TableRow>
                <TableHead>Tên hoạt động & Chiến dịch</TableHead>
                <TableHead>Đơn vị</TableHead>
                <TableHead>Thời gian</TableHead>
                <TableHead>Chỉ tiêu & Tín chỉ</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <AdminTableRowSkeleton columns={6} />
              ) : filteredActivities.length > 0 ? (
                filteredActivities.map((act) => {
                  const statusCfg = getActivityStatusConfig(act.status);
                  const upperStatus = act.status?.toUpperCase() || "";
                  const isCompleted = upperStatus === "COMPLETED";
                  const isPreApproval =
                    upperStatus === "DRAFT" ||
                    upperStatus === "PENDING_APPROVAL" ||
                    upperStatus === "APPROVED" ||
                    upperStatus === "REJECTED";
                  const canSubmitForApproval =
                    !isStaffOnly &&
                    (upperStatus === "DRAFT" || upperStatus === "REJECTED");
                  const canReviewApproval =
                    !isStaffOnly &&
                    upperStatus === "PENDING_APPROVAL" &&
                    (isSuperAdmin ||
                      act.organizationId !== user?.organizationId);
                  const canPublishActivity =
                    !isStaffOnly && upperStatus === "APPROVED";
                  const canAssignCoordinators =
                    !isStaffOnly &&
                    (!isPreApproval || upperStatus === "APPROVED") &&
                    !isCompleted &&
                    upperStatus !== "CANCELLED";
                  const isLockedForPendingApproval =
                    !isSuperAdmin && upperStatus === "PENDING_APPROVAL";

                  return (
                    <TableRow
                      key={act.id}
                      onClick={() =>
                        navigate(
                          isStaffOnly
                            ? `/admin/activities/${act.id}/attendance`
                            : `/admin/activities/${act.id}`,
                        )
                      }
                      className="cursor-pointer group"
                    >
                      <TableCell className="max-w-64">
                        <div className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                          {act.name}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs truncate">
                          <span className={act.campaignName ? "text-primary truncate" : "text-muted-foreground italic truncate"}>
                            {act.campaignName || "Hoạt động độc lập"}
                          </span>
                          {act.requiresRegistration === false && (
                            <Badge variant="outline" className="px-1.5 py-0 text-[10px] bg-info/10 text-info border-info/25 shrink-0">
                              Không cần ĐK
                            </Badge>
                          )}
                        </div>
                        {upperStatus === "REJECTED" && act.rejectionReason && (
                          <p
                            className="mt-1 text-[11px] text-destructive truncate"
                            title={act.rejectionReason}
                          >
                            Lý do từ chối: {act.rejectionReason}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-xs max-w-44 truncate">
                        {act.organizationName}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div>{formatDateTimeVN(act.startTime)}</div>
                        <div className="text-muted-foreground">
                          → {formatDateTimeVN(act.endTime)}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div>
                          Chỉ tiêu:{" "}
                          <strong>{act.capacity || "Không GH"}</strong>
                        </div>
                        <div className="text-success font-medium">
                          +{act.creditDays} ngày
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={statusCfg.className}
                        >
                          {statusCfg.label}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className="text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                          {canSubmitForApproval && (
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={submittingApprovalId === act.id}
                              onClick={() => handleSubmitForApproval(act)}
                              className="gap-1 text-primary border-primary/30 hover:bg-primary/10 hover:text-primary cursor-pointer"
                              title="Trình duyệt hoạt động lên cấp trên"
                            >
                              <Send className="size-3.5" />
                              {submittingApprovalId === act.id
                                ? "Đang gửi..."
                                : "Trình duyệt"}
                            </Button>
                          )}
                          {canReviewApproval && (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => setApprovingActivity(act)}
                              className="gap-1 text-warning border-warning/40 hover:bg-warning/10 hover:text-warning cursor-pointer"
                              title="Phê duyệt hoặc từ chối hoạt động"
                            >
                              <ClipboardCheck className="size-3.5" />
                              Phê duyệt
                            </Button>
                          )}
                          {canPublishActivity && (
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={publishingActivityId === act.id}
                              onClick={() => handlePublishActivity(act)}
                              className="gap-1 text-success border-success/40 hover:bg-success/10 hover:text-success cursor-pointer"
                              title="Công bố hoạt động để bắt đầu mở đăng ký / triển khai"
                            >
                              <Globe className="size-3.5" />
                              {publishingActivityId === act.id
                                ? "Đang công bố..."
                                : "Công bố"}
                            </Button>
                          )}
                          {!isPreApproval && (
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={isCompleted || upperStatus === "CANCELLED"}
                              onClick={() =>
                                navigate(
                                  `/admin/activities/${act.id}/attendance`,
                                )
                              }
                              className="gap-1 text-success border-success/30 hover:bg-success/10 hover:text-success cursor-pointer disabled:cursor-not-allowed"
                              title={
                                isCompleted
                                  ? "Hoạt động đã hoàn thành, không thể điểm danh"
                                  : "Điểm danh và danh sách tình nguyện viên"
                              }
                            >
                              <ScanFace className="size-3.5" />
                              Điểm danh
                            </Button>
                          )}
                          {!isStaffOnly && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  size="icon-xs"
                                  variant="ghost"
                                  className="text-muted-foreground hover:text-foreground"
                                  aria-label="Thao tác khác"
                                  title="Thao tác khác"
                                >
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="min-w-48">
                                {!isPreApproval && (
                                  <DropdownMenuItem
                                    disabled={
                                      isCompleted || upperStatus === "CANCELLED"
                                    }
                                    onSelect={() => setReviewActivity(act)}
                                  >
                                    <Users className="size-4 text-primary" />
                                    Duyệt danh sách đăng ký
                                  </DropdownMenuItem>
                                )}
                                {canAssignCoordinators && (
                                  <DropdownMenuItem
                                    onSelect={() => setCoordinatorsActivity(act)}
                                  >
                                    <UserPlus className="size-4 text-info" />
                                    Ủy quyền điểm danh (STAFF)
                                  </DropdownMenuItem>
                                )}
                                {(!isPreApproval || canAssignCoordinators) && (
                                  <DropdownMenuSeparator />
                                )}
                                <DropdownMenuItem
                                  disabled={isLockedForPendingApproval}
                                  onSelect={() => openEditModal(act)}
                                >
                                  <Pencil className="size-4" />
                                  {isLockedForPendingApproval
                                    ? "Chỉnh sửa (Đang chờ duyệt)"
                                    : "Chỉnh sửa hoạt động"}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  variant="destructive"
                                  disabled={isLockedForPendingApproval}
                                  onSelect={() => handleDelete(act)}
                                >
                                  <Trash2 className="size-4" />
                                  {isLockedForPendingApproval
                                    ? "Xóa (Đang chờ duyệt)"
                                    : "Xóa hoạt động"}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="p-0">
                    <EmptyState
                      icon={<CalendarHeart />}
                      title={
                        hasActiveFilters
                          ? "Không tìm thấy hoạt động phù hợp"
                          : "Chưa có hoạt động tình nguyện nào"
                      }
                      description={
                        hasActiveFilters
                          ? "Hãy thử thay đổi từ khóa hoặc xóa bộ lọc hiện tại."
                          : "Bấm nút bên dưới để tạo hoạt động tình nguyện đầu tiên cho đơn vị."
                      }
                      action={
                        hasActiveFilters ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={resetFilters}
                          >
                            Xóa bộ lọc
                          </Button>
                        ) : (
                          <Button size="sm" onClick={openCreateModal} className="gap-1.5">
                            <Plus className="size-4" />
                            Tạo Hoạt động mới
                          </Button>
                        )
                      }
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Dialog Tạo / Cập nhật Hoạt động */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingActivity
                ? "Cập nhật Hoạt động Tình nguyện"
                : "Tạo Hoạt động Tình nguyện mới"}
            </DialogTitle>
            <DialogDescription>
              Thiết lập thông tin hoạt động, số ngày/giờ công và tìm kiếm / ghim
              tọa độ vùng điểm danh GPS Geofence trực tiếp trên bản đồ.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {!editingActivity && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Chiến dịch trực thuộc (Tùy chọn)</Label>
                  <Select
                    value={selectedCampaign ? selectedCampaign.id : "NONE"}
                    onValueChange={(val) => {
                      if (val === "NONE") {
                        setSelectedCampaign(null);
                      } else {
                        const c = campaigns.find((item) => item.id === val) || null;
                        setSelectedCampaign(c);
                        if (c) {
                          const nextTimes = getDefaultActivityTimesForCampaign(c);
                          setStartDate(new Date(nextTimes.start));
                          setEndDate(new Date(nextTimes.end));
                          setRegistrationDeadline(nextTimes.deadline);
                        }
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Không thuộc chiến dịch (Hoạt động độc lập)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">
                        Không thuộc chiến dịch (Hoạt động độc lập)
                      </SelectItem>
                      {campaigns.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name} ({c.organizationName})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedCampaign && (
                    <p className="text-xs text-primary font-medium">
                      Khung thời gian chiến dịch: {selectedCampaign.startDate} →{" "}
                      {selectedCampaign.endDate}
                    </p>
                  )}
                </div>

                {!selectedCampaign && organizations.length > 0 && (
                  <div className="space-y-1.5">
                    <Label>Đơn vị tổ chức *</Label>
                    <Select
                      value={selectedOrgId}
                      onValueChange={setSelectedOrgId}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Chọn đơn vị tổ chức..." />
                      </SelectTrigger>
                      <SelectContent>
                        {organizations.map((org) => (
                          <SelectItem key={org.id} value={org.id}>
                            {org.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Tên hoạt động</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Ra quân Chủ nhật xanh - Dọn vệ sinh khuôn viên khu B"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Mô tả nhiệm vụ</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả chi tiết công việc, trang phục áo xanh thanh niên, dụng cụ mang theo..."
                rows={3}
              />
            </div>

            <div className="grid grid-col-2 gap-3 ">
              <div className="space-y-1.5">
                <Label>Thời gian bắt đầu hoạt động *</Label>
                <DateTimePicker
                  value={startDate}
                  onChange={handleStartDateChange}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Thời gian kết thúc hoạt động *</Label>
                <DateTimePicker
                  value={endDate}
                  onChange={handleEndDateChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Chỉ tiêu TNV (Để trống = Không giới hạn)</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="VD: 50 hoặc để trống"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ngày công (+Ngày)</Label>
                <Input
                  type="number"
                  step="0.5"
                  min={0}
                  value={creditDays}
                  onChange={(e) => setCreditDays(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-secondary/40 px-3.5 py-3">
              <div className="space-y-0.5">
                <Label
                  htmlFor="activity-requires-registration"
                  className="text-sm font-medium text-foreground cursor-pointer"
                >
                  Bắt buộc đăng ký trước &amp; chờ duyệt
                </Label>
                <p className="text-xs text-muted-foreground">
                  {requiresRegistration
                    ? "Tình nguyện viên phải gửi đơn đăng ký và được cán bộ duyệt trước khi điểm danh."
                    : "Tham gia tự do — tình nguyện viên không cần đăng ký trước, chỉ cần đến quét QR điểm danh trực tiếp."}
                </p>
              </div>
              <Switch
                id="activity-requires-registration"
                checked={requiresRegistration}
                onCheckedChange={setRequiresRegistration}
              />
            </div>

            {requiresRegistration && (
              <div className="space-y-1.5">
                <Label>Hạn chót đăng ký *</Label>
                <DateTimePicker
                  value={registrationDeadline}
                  onChange={setRegistrationDeadline}
                />
                <p className="text-xs text-muted-foreground">
                  Phải lớn hơn thời điểm hiện tại và không muộn hơn thời gian bắt đầu hoạt động.
                </p>
              </div>
            )}

            {editingActivity && (
              <div className="space-y-1.5">
                <Label>Trạng thái hoạt động</Label>
                <Combobox<StatusOption>
                  items={ACTIVITY_STATUS_LIST}
                  value={selectedStatus}
                  onValueChange={(opt) => {
                    if (opt) setSelectedStatus(opt);
                  }}
                  itemToStringValue={(opt) => opt.value}
                  itemToStringLabel={(opt) => opt.label}
                >
                  <ComboboxInput className="w-full" />
                  <ComboboxContent>
                    <ComboboxList>
                      {(opt: StatusOption) => (
                        <ComboboxItem key={opt.value} value={opt}>
                          {opt.label}
                        </ComboboxItem>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>
            )}

            {/* Bản đồ Tương tác Tìm kiếm Địa điểm & Ghim Tọa độ GPS Geofence */}
            {locations.map((loc, idx) => (
              <LocationMapPicker
                key={idx}
                value={loc}
                onChange={(nextLoc) => {
                  const next = [...locations];
                  next[idx] = nextLoc;
                  setLocations(next);
                }}
              />
            ))}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingActivity
                    ? "Lưu thay đổi"
                    : "Tạo hoạt động"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Duyệt danh sách TNV Đăng ký */}
      <AdminRegistrationsDialog
        activity={reviewActivity}
        open={Boolean(reviewActivity)}
        onOpenChange={(open) => {
          if (!open) {
            setReviewActivity(null);
            onRefresh();
          }
        }}
      />

      {/* Dialog Phê duyệt / Từ chối hoạt động trình duyệt */}
      <AdminActivityReviewDialog
        activity={approvingActivity}
        onClose={() => setApprovingActivity(null)}
        onSuccess={onRefresh}
      />

      {/* Dialog Ủy quyền điểm danh cho STAFF */}
      <AdminActivityCoordinatorsDialog
        activity={coordinatorsActivity}
        onClose={() => setCoordinatorsActivity(null)}
      />

      {/* Hộp thoại xác nhận xóa chuẩn AlertDialog của dthu-kit */}
      <ConfirmDialog
        open={Boolean(deletingActivity)}
        onOpenChange={(open) => !open && setDeletingActivity(null)}
        title="Xác nhận xóa hoạt động?"
        description={
          deletingActivity
            ? `Bạn có chắc chắn muốn xóa hoạt động "${deletingActivity.name}"? Thao tác này sẽ xóa vĩnh viễn và không thể hoàn tác.`
            : undefined
        }
        confirmLabel="Xóa hoạt động"
        cancelLabel="Hủy"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
