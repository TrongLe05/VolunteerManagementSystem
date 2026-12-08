import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";

import { volunteerApi } from "@/api/volunteerApi";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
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
import { toast } from "@/components/ui/toaster";
import type { Organization } from "@/types/auth.types";
import type { VolunteerProfile } from "@/types/volunteer.types";

interface AdminVolunteerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizations: Organization[];
  defaultOrganizationId?: string;
  volunteer?: VolunteerProfile | null;
  onSaved: () => void;
}

export function AdminVolunteerFormDialog({
  open,
  onOpenChange,
  organizations,
  defaultOrganizationId,
  volunteer,
  onSaved,
}: AdminVolunteerFormDialogProps) {
  const isEditing = Boolean(volunteer);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [organizationId, setOrganizationId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [className, setClassName] = useState("");
  const [gender, setGender] = useState<string>("MALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phone, setPhone] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (volunteer) {
      setOrganizationId(volunteer.organizationId || "");
      setFullName(volunteer.fullName || "");
      setEmail(volunteer.email || "");
      setStudentCode(volunteer.studentCode || "");
      setClassName(volunteer.className || "");
      setGender(volunteer.gender || "MALE");
      setDateOfBirth(volunteer.dateOfBirth || "");
      setPhone(volunteer.phone || "");
      setIsActive(volunteer.isActive ?? true);
    } else {
      setOrganizationId(defaultOrganizationId || organizations[0]?.id || "");
      setFullName("");
      setEmail("");
      setStudentCode("");
      setClassName("");
      setGender("MALE");
      setDateOfBirth("");
      setPhone("");
      setIsActive(true);
    }
  }, [open, volunteer, defaultOrganizationId, organizations]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!organizationId) {
      toast.warning("Vui lòng chọn Đơn vị Đoàn - Hội.");
      return;
    }
    if (!fullName.trim()) {
      toast.warning("Vui lòng nhập họ và tên tình nguyện viên.");
      return;
    }
    if (!isEditing && !email.trim()) {
      toast.warning("Vui lòng nhập Email định danh.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditing && volunteer) {
        await volunteerApi.update(volunteer.id, {
          id: volunteer.id,
          organizationId,
          fullName: fullName.trim(),
          email: email.trim() || null,
          studentCode: studentCode.trim() || null,
          className: className.trim() || null,
          gender: gender || null,
          dateOfBirth: dateOfBirth || null,
          phone: phone.trim() || null,
          isActive,
        });
        toast.success("Cập nhật hồ sơ tình nguyện viên thành công!");
      } else {
        await volunteerApi.create({
          organizationId,
          fullName: fullName.trim(),
          email: email.trim(),
          studentCode: studentCode.trim() || null,
          className: className.trim() || null,
          gender: gender || null,
          dateOfBirth: dateOfBirth || null,
          phone: phone.trim() || null,
        });
        toast.success("Thêm mới hồ sơ tình nguyện viên thành công!");
      }
      onOpenChange(false);
      onSaved();
    } catch (err: unknown) {
      let msg = isEditing
        ? "Không thể cập nhật hồ sơ tình nguyện viên."
        : "Không thể thêm hồ sơ tình nguyện viên.";
      if (axios.isAxiosError(err)) {
        const data = err.response?.data;
        msg = data?.message || data?.detail || data?.title || msg;
      }
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing
              ? "Chỉnh sửa hồ sơ tình nguyện viên"
              : "Thêm hồ sơ tình nguyện viên mới"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isEditing
              ? "Cập nhật thông tin định danh và đơn vị trực thuộc của tình nguyện viên."
              : "Hồ sơ tạo mới sẽ tự động liên kết khi tình nguyện viên đăng ký hoặc đăng nhập Google bằng Email này."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="vol-org" className="text-xs font-semibold">
              Đơn vị Đoàn - Hội <span className="text-destructive">*</span>
            </Label>
            <Select value={organizationId} onValueChange={setOrganizationId}>
              <SelectTrigger id="vol-org" className="w-full">
                <SelectValue placeholder="Chọn đơn vị trực thuộc" />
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

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vol-fullname" className="text-xs font-semibold">
                Họ và tên <span className="text-destructive">*</span>
              </Label>
              <Input
                id="vol-fullname"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="VD: Nguyễn Văn An"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vol-email" className="text-xs font-semibold">
                Email định danh{" "}
                {!isEditing && <span className="text-destructive">*</span>}
              </Label>
              <Input
                id="vol-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="VD: an.nguyen@dthu.edu.vn"
                required={!isEditing}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vol-student-code" className="text-xs font-semibold">
                Mã số sinh viên (Tùy chọn)
              </Label>
              <Input
                id="vol-student-code"
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value.toUpperCase())}
                placeholder="VD: 22115053122101"
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vol-class" className="text-xs font-semibold">
                Chi đoàn / Lớp
              </Label>
              <Input
                id="vol-class"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="VD: ĐH CNTT 22A"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="vol-gender" className="text-xs font-semibold">
                Giới tính
              </Label>
              <Select
                value={gender}
                onValueChange={(v) => setGender(v || "MALE")}
              >
                <SelectTrigger id="vol-gender" className="w-full">
                  <SelectValue placeholder="Chọn giới tính" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Nam</SelectItem>
                  <SelectItem value="FEMALE">Nữ</SelectItem>
                  <SelectItem value="OTHER">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vol-dob" className="text-xs font-semibold">
                Ngày sinh
              </Label>
              <DatePicker
                value={dateOfBirth ? new Date(dateOfBirth) : undefined}
                onChange={(d) =>
                  setDateOfBirth(d ? format(d, "yyyy-MM-dd") : "")
                }
                placeholder="Chọn ngày sinh..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vol-phone" className="text-xs font-semibold">
                Số điện thoại
              </Label>
              <Input
                id="vol-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="VD: 0912345678"
              />
            </div>
          </div>

          {isEditing && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 px-3.5 py-2.5">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Trạng thái hoạt động
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Tắt nếu muốn tạm khóa hồ sơ tình nguyện viên này.
                </p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                  Đang lưu...
                </>
              ) : isEditing ? (
                "Lưu thay đổi"
              ) : (
                "Thêm tình nguyện viên"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
