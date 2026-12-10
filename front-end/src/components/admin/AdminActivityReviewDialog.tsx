import { useState } from "react";
import axios from "axios";
import { CheckCircle2, ClipboardCheck, Loader2, XCircle } from "lucide-react";

import { activityApi } from "@/api/activityApi";
import { formatDateTimeVN } from "@/lib/activity-helpers";
import type { Activity } from "@/types/volunteer.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toaster";

interface AdminActivityReviewDialogProps {
  activity: Activity | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminActivityReviewDialog({
  activity,
  onClose,
  onSuccess,
}: AdminActivityReviewDialogProps) {
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setRejectionReason("");
      setShowRejectForm(false);
      onClose();
    }
  };

  const handleDecision = async (decision: "APPROVED" | "REJECTED") => {
    if (!activity) return;

    if (decision === "REJECTED" && !rejectionReason.trim()) {
      toast.warning("Vui lòng nhập lý do từ chối để đơn vị chỉnh sửa lại.");
      return;
    }

    setIsSubmitting(true);
    try {
      await activityApi.reviewActivity(activity.id, {
        approve: decision === "APPROVED",
        rejectionReason: decision === "REJECTED" ? rejectionReason.trim() : null,
      });

      if (decision === "APPROVED") {
        toast.success("Đã phê duyệt hoạt động! Đơn vị có thể chủ động bấm Công bố khi sẵn sàng.");
      } else {
        toast.success("Đã từ chối hoạt động và gửi lý do về đơn vị.");
      }

      setRejectionReason("");
      setShowRejectForm(false);
      onSuccess();
      onClose();
    } catch (error) {
      const msg =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : "Không thể xử lý phê duyệt hoạt động.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={!!activity} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="size-5 text-primary" />
            Phê duyệt hoạt động tình nguyện
          </DialogTitle>
          <DialogDescription>
            Kiểm tra thông tin trước khi phê duyệt hoặc từ chối trả về đơn vị chỉnh sửa. Sau khi được phê duyệt, đơn vị sẽ chủ động bấm công bố hoạt động.
          </DialogDescription>
        </DialogHeader>

        {activity && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-secondary/40 p-3.5 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-semibold text-foreground leading-snug">
                  {activity.name}
                </h4>
                <Badge
                  variant="outline"
                  className="bg-warning/10 text-warning border-warning/25 shrink-0"
                >
                  Chờ phê duyệt
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-muted-foreground">
                <div>
                  <span className="font-medium text-foreground">Đơn vị:</span>{" "}
                  {activity.organizationName}
                </div>
                <div>
                  <span className="font-medium text-foreground">Ngày công:</span>{" "}
                  +{activity.creditDays} ngày
                </div>
                <div>
                  <span className="font-medium text-foreground">Bắt đầu:</span>{" "}
                  {formatDateTimeVN(activity.startTime)}
                </div>
                <div>
                  <span className="font-medium text-foreground">Kết thúc:</span>{" "}
                  {formatDateTimeVN(activity.endTime)}
                </div>
                <div>
                  <span className="font-medium text-foreground">Chỉ tiêu:</span>{" "}
                  {activity.capacity ? `${activity.capacity} TNV` : "Không giới hạn"}
                </div>
                {activity.submittedAt && (
                  <div>
                    <span className="font-medium text-foreground">Trình duyệt lúc:</span>{" "}
                    {formatDateTimeVN(activity.submittedAt)}
                  </div>
                )}
              </div>
              {activity.description && (
                <p className="text-xs text-muted-foreground pt-1 border-t border-border/60 line-clamp-3">
                  {activity.description}
                </p>
              )}
            </div>

            {showRejectForm && (
              <div className="space-y-2">
                <Label htmlFor="rejection-reason" className="text-xs font-medium">
                  Lý do từ chối <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="rejection-reason"
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Nhập nội dung cần đơn vị bổ sung hoặc điều chỉnh (ví dụ: thời gian, địa điểm, chỉ tiêu...)"
                  disabled={isSubmitting}
                />
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          {!showRejectForm ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowRejectForm(true)}
                disabled={isSubmitting}
                className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
              >
                <XCircle className="size-4" />
                Từ chối
              </Button>
              <Button
                type="button"
                onClick={() => handleDecision("APPROVED")}
                disabled={isSubmitting}
                className="gap-1.5"
              >
                {isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-4" />
                )}
                Phê duyệt
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowRejectForm(false)}
                disabled={isSubmitting}
              >
                Quay lại
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => handleDecision("REJECTED")}
                disabled={isSubmitting || !rejectionReason.trim()}
                className="gap-1.5"
              >
                {isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <XCircle className="size-4" />
                )}
                Xác nhận từ chối
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
