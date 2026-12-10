import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import axios from "axios";
import { CheckCircle2, KeyRound } from "lucide-react";

import { authApi } from "@/api/authApi";
import {
  AuthLayout,
  AuthLink,
  ChangePasswordForm as DthuChangePasswordForm,
  defaultAuthBrand,
  ResetPasswordPage as DthuResetPasswordPage,
  type ChangePasswordValues,
} from "@/components/blocks/auth";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toaster";
import { useAuth } from "@/context/AuthContext";

export const ChangePasswordPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, resetPassword } = useAuth();

  // Nhận email và mã OTP từ location.state (chuyển tiếp từ VerifyOtpPage)
  // hoặc từ URL query params (?email=...&token=... hoặc ?otp=...)
  const state = location.state as {
    email?: string;
    otp?: string;
    isVerifying?: boolean;
  } | null;

  const email = state?.email || searchParams.get("email") || "";
  const otp =
    state?.otp || searchParams.get("token") || searchParams.get("otp") || "";

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined,
  );
  const [done, setDone] = useState(false);

  // Chế độ 1: Người dùng đã đăng nhập và không đi qua luồng quên mật khẩu OTP -> Đổi mật khẩu hiện tại
  const isAuthenticatedChangeMode = isAuthenticated && !otp;

  const handleChangePassword = async ({
    current,
    password,
  }: ChangePasswordValues) => {
    setSubmitting(true);
    setErrorMessage(undefined);
    try {
      await authApi.changePassword(current, password, password);
      toast.success("Đổi mật khẩu thành công!");
      setDone(true);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const resData = err.response?.data;
        const msg =
          resData?.message ||
          resData?.detail ||
          resData?.title ||
          "Mật khẩu hiện tại không đúng hoặc không thể đổi mật khẩu.";
        setErrorMessage(msg);
        toast.error(msg);
      } else {
        const msg = "Lỗi kết nối máy chủ. Vui lòng thử lại sau.";
        setErrorMessage(msg);
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticatedChangeMode) {
    return (
      <AuthLayout
        {...defaultAuthBrand}
        icon={done ? <CheckCircle2 /> : <KeyRound />}
        tone={done ? "success" : "primary"}
        title={done ? "Đổi mật khẩu thành công" : "Đổi mật khẩu"}
        subtitle={
          done ? (
            "Mật khẩu mới của bạn đã được cập nhật và có hiệu lực ngay."
          ) : (
            <>
              Tài khoản{" "}
              <b className="font-semibold text-foreground">
                {user?.username || user?.email}
              </b>
              . Nhập mật khẩu hiện tại và mật khẩu mới bên dưới.
            </>
          )
        }
      >
        {done ? (
          <div className="grid gap-3">
            <Button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full"
            >
              Quay lại trang trước
            </Button>
          </div>
        ) : (
          <div className="grid gap-[15px]">
            <DthuChangePasswordForm
              submitting={submitting}
              error={errorMessage}
              onSubmit={handleChangePassword}
              submitLabel="Cập nhật mật khẩu"
            />
            <div className="text-center">
              <AuthLink onClick={() => navigate(-1)}>
                Quay lại trang trước
              </AuthLink>
            </div>
          </div>
        )}
      </AuthLayout>
    );
  }

  // Chế độ 2: Quên mật khẩu qua OTP (giữ nguyên luồng ResetPasswordPage)
  const tokenState = !otp ? "invalid" : "valid";

  const handleReset = async ({ password }: { password: string }) => {
    if (!email || !otp) {
      toast.error(
        "Thiếu thông tin email hoặc mã OTP xác thực. Vui lòng thử lại từ đầu.",
      );
      return;
    }

    setSubmitting(true);
    setErrorMessage(undefined);
    try {
      await resetPassword(email, otp, password, password);
      toast.success("Đặt lại mật khẩu thành công!");
      setDone(true);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const resData = err.response?.data;
        const msg =
          resData?.message ||
          resData?.detail ||
          resData?.title ||
          "Mã xác thực đã hết hạn hoặc không hợp lệ. Vui lòng yêu cầu mã mới.";
        toast.error(msg);
      } else {
        const msg = "Lỗi kết nối máy chủ. Vui lòng thử lại sau.";
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DthuResetPasswordPage
      {...defaultAuthBrand}
      tokenState={tokenState}
      username={email}
      submitting={submitting}
      error={errorMessage}
      done={done}
      onSubmit={handleReset}
      onLogin={() => navigate("/login", { state: { registeredEmail: email } })}
      onRequestNewLink={() => navigate("/forgot-password")}
    />
  );
};
