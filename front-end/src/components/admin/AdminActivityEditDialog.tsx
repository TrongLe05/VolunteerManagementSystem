import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";

import type { Activity, ActivityLocationInput } from "@/types/volunteer.types";
import { activityApi } from "@/api/activityApi";
import { LocationMapPicker } from "./LocationMapPicker";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toaster";

const ACTIVITY_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Bản nháp" },
  { value: "OPEN", label: "Đang mở đăng ký" },
  { value: "ONGOING", label: "Đang diễn ra" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã hủy" },
];

interface AdminActivityEditDialogProps {
  activity: Activity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}

export function AdminActivityEditDialog({
  activity,
  open,
  onOpenChange,
  onUpdated,
}: AdminActivityEditDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [capacity, setCapacity] = useState("50");
  const [creditDays, setCreditDays] = useState("1");
  const [status, setStatus] = useState("OPEN");
  const [requiresRegistration, setRequiresRegistration] = useState(true);
  const [locations, setLocations] = useState<ActivityLocationInput[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!activity || !open) return;
    setName(activity.name);
    setDescription(activity.description || "");
    setStartDate(new Date(activity.startTime));
    setEndDate(new Date(activity.endTime));
    setCapacity(activity.capacity ? String(activity.capacity) : "");
    setCreditDays(String(activity.creditDays));
    setStatus(activity.status?.toUpperCase() || "OPEN");
    setRequiresRegistration(activity.requiresRegistration ?? true);
    setLocations(
      activity.locations && activity.locations.length > 0
        ? activity.locations.map((loc) => ({
            name: loc.name,
            address: loc.address || "",
            latitude: loc.latitude,
            longitude: loc.longitude,
            allowedRadiusMeters: loc.allowedRadiusMeters || 150,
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
  }, [activity, open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activity) return;
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên hoạt động.");
      return;
    }
    if (!startDate || !endDate) {
      toast.error("Vui lòng chọn thời gian bắt đầu và kết thúc.");
      return;
    }
    if (endDate <= startDate) {
      toast.error("Thời gian kết thúc phải sau thời gian bắt đầu.");
      return;
    }

    setIsSubmitting(true);
    try {
      await toast.promise(
        activityApi.update(activity.id, {
          id: activity.id,
          name: name.trim(),
          description: description.trim() || null,
          startTime: startDate.toISOString(),
          endTime: endDate.toISOString(),
          capacity: capacity ? Number(capacity) : null,
          creditDays: Number(creditDays),
          status,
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
      onOpenChange(false);
      onUpdated();
    } catch {
      // Handled by toast.promise
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa hoạt động</DialogTitle>
          <DialogDescription>
            Cập nhật thông tin, thời gian, trạng thái và vị trí GPS của hoạt
            động.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-act-name">Tên hoạt động *</Label>
            <Input
              id="edit-act-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Trạng thái</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTIVITY_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-act-capacity">Chỉ tiêu TNV</Label>
              <Input
                id="edit-act-capacity"
                type="number"
                min={1}
                placeholder="Để trống = Không giới hạn"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-act-credits">Ngày công</Label>
              <Input
                id="edit-act-credits"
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
                htmlFor="edit-act-requires-registration"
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
              id="edit-act-requires-registration"
              checked={requiresRegistration}
              onCheckedChange={setRequiresRegistration}
            />
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="space-y-1.5">
              <Label>Thời gian bắt đầu *</Label>
              <DateTimePicker value={startDate} onChange={setStartDate} />
            </div>
            <div className="space-y-1.5">
              <Label>Thời gian kết thúc *</Label>
              <DateTimePicker value={endDate} onChange={setEndDate} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-act-desc">Mô tả hoạt động</Label>
            <Textarea
              id="edit-act-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả chi tiết nội dung, yêu cầu, lưu ý cho tình nguyện viên..."
            />
          </div>

          <div className="space-y-2">
            <Label>Địa điểm & bán kính điểm danh GPS</Label>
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
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
