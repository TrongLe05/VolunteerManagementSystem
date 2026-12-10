import { useState } from "react";
import axios from "axios";
import { KeyRound } from "lucide-react";

import { authApi } from "@/api/authApi";
import {
  ChangePasswordForm as DthuChangePasswordForm,
  type ChangePasswordValues,
} from "@/components/blocks/auth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toaster";

interface AdminChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AdminChangePasswordDialog({
  open,
  onOpenChange,
}: AdminChangePasswordDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setError(undefined);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async ({ current, password }: ChangePasswordValues) => {
    setSubmitting(true);
    setError(undefined);
    try {
      await authApi.changePassword(current, password, password);
      toast.success("Đổi mật khẩu thành công!");
      onOpenChange(false);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const resData = err.response?.data;
        const msg =
          resData?.message ||
          resData?.detail ||
          resData?.title ||
          "Mật khẩu hiện tại không đúng hoặc không thể đổi mật khẩu.";
        setError(msg);
      } else {
        setError("Lỗi kết nối máy chủ. Vui lòng thử lại sau.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" />
            Đổi mật khẩu
          </DialogTitle>
          <DialogDescription>
            Nhập mật khẩu hiện tại và mật khẩu mới để cập nhật bảo mật tài khoản.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <DthuChangePasswordForm
            submitting={submitting}
            error={error}
            onSubmit={handleSubmit}
            submitLabel="Cập nhật mật khẩu"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
