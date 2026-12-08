import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import axios from "axios";
import {
  CheckCircle2,
  Loader2,
  MailCheck,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { authApi } from "@/api/authApi";
import { Logo } from "@/components/layout/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";

type VerifyState = "verifying" | "success" | "error";

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";

  const [state, setState] = useState<VerifyState>(
    token ? "verifying" : "error",
  );
  const [message, setMessage] = useState<string>(
    token
      ? "Đang xác thực đường link email và liên kết hồ sơ..."
      : "Đường link xác thực không hợp lệ hoặc thiếu mã xác thực.",
  );
  const [linkedToExisting, setLinkedToExisting] = useState(false);

  const [resendEmail, setResendEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const hasCalledRef = useRef(false);

  useEffect(() => {
    if (!token || hasCalledRef.current) return;
    hasCalledRef.current = true;

    authApi
      .verifyEmail(token)
      .then((res) => {
        setState("success");
        setLinkedToExisting(Boolean(res.linkedToExistingProfile));
        setMessage(
          res.message ||
            "Xác thực email thành công! Bạn đã có thể đăng nhập vào hệ thống.",
        );
      })
      .catch((err: unknown) => {
        setState("error");
        if (axios.isAxiosError(err)) {
          const data = err.response?.data;
          setMessage(
            data?.message ||
              data?.detail ||
              data?.title ||
              "Đường link xác thực đã hết hạn hoặc không hợp lệ.",
          );
        } else {
          setMessage("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
        }
      });
  }, [token]);

  const handleResend = async () => {
    if (!resendEmail.trim()) {
      toast.warning("Vui lòng nhập email đã đăng ký.");
      return;
    }
    setIsResending(true);
    try {
      const res = await authApi.resendVerificationEmail(resendEmail.trim());
      toast.success(
        res.message || "Đã gửi lại email xác thực. Vui lòng kiểm tra hộp thư!",
      );
    } catch (err: unknown) {
      let msg = "Không thể gửi lại email xác thực.";
      if (axios.isAxiosError(err)) {
        const data = err.response?.data;
        msg = data?.message || data?.detail || data?.title || msg;
      }
      toast.error(msg);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <Card className="w-full max-w-md border-slate-200/90 shadow-md">
        <CardHeader className="items-center text-center space-y-3 pb-4">
          <Logo />
          {state === "verifying" && (
            <div className="flex size-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Loader2 className="size-7 animate-spin" />
            </div>
          )}
          {state === "success" && (
            <div className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="size-8" />
            </div>
          )}
          {state === "error" && (
            <div className="flex size-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <XCircle className="size-8" />
            </div>
          )}

          <CardTitle className="text-xl font-bold text-slate-900">
            {state === "verifying" && "Đang xác thực Email..."}
            {state === "success" && "Xác thực Email thành công!"}
            {state === "error" && "Xác thực Email thất bại"}
          </CardTitle>
          <CardDescription className="text-sm leading-relaxed text-slate-600">
            {message}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {state === "success" && linkedToExisting && (
            <div className="flex items-center justify-center">
              <Badge
                variant="success"
                className="gap-1.5 px-3 py-1 text-xs font-semibold"
              >
                <MailCheck className="size-3.5" />
                Đã tự động liên kết hồ sơ Tình nguyện viên từ Đoàn trường
              </Badge>
            </div>
          )}

          {state === "error" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <p className="text-xs font-medium text-slate-700">
                Link hết hạn hoặc chưa nhận được email? Nhập địa chỉ email đã
                đăng ký để nhận đường link mới:
              </p>
              <div className="flex gap-2">
                <Input
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="VD: an.nguyen@dthu.edu.vn"
                  className="h-9 bg-white"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={isResending}
                  onClick={handleResend}
                  className="h-9 shrink-0 gap-1.5"
                >
                  <RefreshCw
                    className={`size-3.5 ${isResending ? "animate-spin" : ""}`}
                  />
                  Gửi lại
                </Button>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-2 pt-2">
          <Button asChild className="w-full">
            <Link to="/login">
              {state === "success" ? "Đăng nhập ngay" : "Quay về trang Đăng nhập"}
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
