import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Loader2, Trash2, UserCheck, UserPlus, Users } from "lucide-react";

import { activityApi } from "@/api/activityApi";
import { userApi } from "@/api/userApi";
import { formatDateTimeVN } from "@/lib/activity-helpers";
import type { UserAccount } from "@/types/user.types";
import type { Activity, ActivityCoordinator } from "@/types/volunteer.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";

interface AdminActivityCoordinatorsDialogProps {
  activity: Activity | null;
  onClose: () => void;
}

export function AdminActivityCoordinatorsDialog({
  activity,
  onClose,
}: AdminActivityCoordinatorsDialogProps) {
  const [coordinators, setCoordinators] = useState<ActivityCoordinator[]>([]);
  const [staffCandidates, setStaffCandidates] = useState<UserAccount[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!activity) return;
    setIsLoading(true);
    try {
      const [coordRes, staffRes] = await Promise.all([
        activityApi.getCoordinators(activity.id),
        userApi.getAll({
          organizationId: activity.organizationId,
          includeSubOrganizations: true,
          role: "STAFF",
          isActive: true,
          pageNumber: 1,
          pageSize: 100,
        }),
      ]);
      setCoordinators(coordRes || []);
      // Giữ các tài khoản STAFF thuộc đơn vị tổ chức hoạt động và các đơn vị cấp dưới trực thuộc
      const eligibleStaff = (staffRes.items || []).filter((u) =>
        u.roles.includes("STAFF"),
      );
      setStaffCandidates(eligibleStaff);
    } catch {
      toast.error("Không thể tải danh sách cán bộ ủy quyền điểm danh.");
    } finally {
      setIsLoading(false);
    }
  }, [activity]);

  useEffect(() => {
    if (activity) {
      setSelectedUserId("");
      fetchData();
    }
  }, [activity, fetchData]);

  const availableStaff = useMemo(() => {
    const assignedIds = new Set(coordinators.map((c) => c.userId));
    return staffCandidates.filter((s) => !assignedIds.has(s.id));
  }, [staffCandidates, coordinators]);

  const handleAssign = async () => {
    if (!activity || !selectedUserId) return;
    setIsAssigning(true);
    try {
      const added = await activityApi.assignCoordinator(activity.id, {
        userId: selectedUserId,
      });
      setCoordinators((prev) => [added, ...prev]);
      setSelectedUserId("");
      toast.success(
        `Đã ủy quyền điểm danh cho ${added.fullName || added.username}.`,
      );
    } catch (error) {
      const msg =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : "Không thể ủy quyền cho tài khoản này.";
      toast.error(msg);
    } finally {
      setIsAssigning(false);
    }
  };

  const handleRemove = async (coord: ActivityCoordinator) => {
    if (!activity) return;
    setRemovingUserId(coord.userId);
    try {
      await activityApi.removeCoordinator(activity.id, coord.userId);
      setCoordinators((prev) => prev.filter((c) => c.userId !== coord.userId));
      toast.success(
        `Đã thu hồi quyền điểm danh của ${coord.fullName || coord.username}.`,
      );
    } catch (error) {
      const msg =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : "Không thể thu hồi quyền điểm danh.";
      toast.error(msg);
    } finally {
      setRemovingUserId(null);
    }
  };

  return (
    <Dialog open={!!activity} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="size-5 text-primary" />
            Ủy quyền điểm danh hoạt động
          </DialogTitle>
          <DialogDescription>
            Phân công tài khoản <strong>STAFF</strong> thuộc{" "}
            <strong>{activity?.organizationName}</strong> hoặc các đơn vị trực
            thuộc thực hiện mở/đóng phiên và điểm danh thủ công cho hoạt động{" "}
            <strong>{activity?.name}</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Form chọn STAFF để ủy quyền */}
          <div className="flex flex-col sm:flex-row gap-2">
            <Select
              value={selectedUserId}
              onValueChange={setSelectedUserId}
              disabled={isLoading || isAssigning || availableStaff.length === 0}
            >
              <SelectTrigger className="flex-1 h-9 text-xs">
                <SelectValue
                  placeholder={
                    isLoading
                      ? "Đang tải danh sách STAFF..."
                      : availableStaff.length === 0
                        ? "Không còn tài khoản STAFF khả dụng của đơn vị"
                        : "Chọn cán bộ STAFF của đơn vị..."
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {availableStaff.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {staff.fullName || staff.username}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {staff.email}
                        {staff.organizationName
                          ? ` • ${staff.organizationName}`
                          : ""}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              onClick={handleAssign}
              disabled={!selectedUserId || isAssigning}
              className="h-9 gap-1.5 shrink-0"
            >
              {isAssigning ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <UserPlus className="size-4" />
              )}
              Ủy quyền
            </Button>
          </div>

          {/* Danh sách đã ủy quyền */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Users className="size-3.5" />
                Cán bộ đang phụ trách điểm danh ({coordinators.length})
              </span>
            </div>

            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
              </div>
            ) : coordinators.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
                Chưa có cán bộ STAFF nào được ủy quyền cho hoạt động này.
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {coordinators.map((coord) => (
                  <div
                    key={coord.userId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground truncate">
                          {coord.fullName || coord.username}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 bg-info/10 text-info border-info/25"
                        >
                          STAFF
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {coord.email}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Ủy quyền bởi {coord.assignedByName} •{" "}
                        {formatDateTimeVN(coord.assignedAt)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      disabled={removingUserId === coord.userId}
                      onClick={() => handleRemove(coord)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                      title="Thu hồi quyền điểm danh"
                    >
                      {removingUserId === coord.userId ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
