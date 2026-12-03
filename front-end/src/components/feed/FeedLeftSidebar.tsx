import { Link } from "react-router";
import {
  Award,
  Building2,
  CalendarCheck,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Hash,
} from "lucide-react";
import type { UserInfo } from "@/types/auth.types";
import type { VolunteerProfile } from "@/types/volunteer.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import huyHieuDoan from "@/assets/HuyHieuDoan.png";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";

interface FeedLeftSidebarProps {
  isAuthenticated: boolean;
  isVolunteer: boolean;
  user: UserInfo | null;
  profile: VolunteerProfile | null;
  totalDays: number;
  totalRegistered: number;
  organizations?: unknown;
  selectedOrgId?: string | null;
  onSelectOrg?: (orgId: string | null) => void;
}

export function FeedLeftSidebar({
  isAuthenticated,
  isVolunteer,
  user,
  profile,
  totalDays,
  totalRegistered,
}: FeedLeftSidebarProps) {
  const displayName = profile?.fullName || user?.username || "Tình nguyện viên";
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(-2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "TN";

  return (
    <aside className="hidden lg:block lg:col-span-3">
      <div className="sticky top-22 space-y-4">
        {isAuthenticated ? (
          <Card className="overflow-hidden border-border bg-card shadow-sm">
            {/* Header Banner với gradient thương hiệu dthu-kit */}
            <div className="relative h-20 bg-gradient-hero overflow-hidden">
              <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:12px_12px]" />
              <div className="absolute -right-4 -bottom-6 size-24 rounded-full bg-white/10 blur-xs pointer-events-none" />
            </div>

            <CardContent className="space-y-4 px-4 pb-4 pt-0">
              {/* Avatar + Nút tắt vào trang Hồ sơ */}
              <div className="relative -mt-10 flex items-end justify-between">
                <div className="relative">
                  <Avatar className="size-16 rounded-2xl border-4 border-card bg-card shadow-md ring-1 ring-border">
                    <AvatarImage
                      src={user?.avatarUrl || ""}
                      alt={displayName}
                      className="rounded-xl object-cover"
                    />
                    <AvatarFallback className="rounded-xl bg-primary text-sm font-bold text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full border-2 border-card bg-success shadow-sm"
                    title="Đang hoạt động"
                  />
                </div>

                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="rounded-full border-border text-xs font-semibold hover:border-primary hover:text-primary shadow-sm"
                >
                  <Link to="/profile">Hồ sơ cá nhân</Link>
                </Button>
              </div>

              {/* Thông tin tên và vai trò */}
              <div>
                <h3 className="font-bold text-foreground text-base leading-snug truncate">
                  {displayName}
                </h3>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email || "Sinh viên Đại học Đồng Tháp"}
                </p>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <Badge variant="info" className="text-[11px]">
                    {isVolunteer ? "Đoàn viên - TNV" : "Cán bộ quản lý"}
                  </Badge>
                  {profile?.organizationName && (
                    <Badge
                      variant="outline"
                      className="rounded-full text-[11px] font-normal text-muted-foreground border-border"
                    >
                      {profile.organizationName}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Chi tiết học tập & đơn vị */}
              <div className="space-y-2 rounded-xl bg-secondary p-3 text-xs border border-border">
                {profile?.studentCode && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm border border-border">
                      <Hash className="size-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                        Mã sinh viên
                      </p>
                      <p className="font-semibold text-foreground">
                        {profile.studentCode}
                      </p>
                    </div>
                  </div>
                )}

                {profile?.className && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-card text-info shadow-sm border border-border">
                      <GraduationCap className="size-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                        Lớp sinh hoạt
                      </p>
                      <p className="font-semibold text-foreground truncate">
                        {profile.className}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2.5">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent text-primary shadow-sm">
                    <Building2 className="size-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                      Đơn vị trực thuộc
                    </p>
                    <p
                      className="truncate text-xs font-semibold text-foreground"
                      title={
                        profile?.organizationName ||
                        user?.organizationName ||
                        "Trường Đại học Đồng Tháp"
                      }
                    >
                      {profile?.organizationName ||
                        user?.organizationName ||
                        "Trường Đại học Đồng Tháp"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Thống kê và Nút điều hướng */}
              {isVolunteer && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/my-credits"
                      className="group rounded-xl border border-success/25 bg-success/10 p-2.5 transition-all hover:shadow-sm hover:border-success/50"
                      title="Xem thống kê chi tiết ngày công"
                    >
                      <div className="flex items-center justify-between text-success mb-1">
                        <span className="text-[11px] font-medium text-success">
                          Ngày tích lũy
                        </span>
                        <Award className="size-4 opacity-80" />
                      </div>
                      <p className="text-xl font-black text-success">
                        {totalDays}
                        <span className="text-xs font-normal text-success/80 ml-1">
                          ngày
                        </span>
                      </p>
                    </Link>

                    <Link
                      to="/my-registrations"
                      className="group rounded-xl border border-primary/20 bg-accent p-2.5 transition-all hover:shadow-sm hover:border-primary/40"
                      title="Xem danh sách hoạt động đã đăng ký"
                    >
                      <div className="flex items-center justify-between text-primary mb-1">
                        <span className="text-[11px] font-medium text-accent-foreground">
                          HĐ đăng ký
                        </span>
                        <CalendarCheck className="size-4 opacity-80" />
                      </div>
                      <p className="text-xl font-black text-primary">
                        {totalRegistered}
                        <span className="text-xs font-normal text-accent-foreground/80 ml-1">
                          HĐ
                        </span>
                      </p>
                    </Link>
                  </div>

                  <Button
                    asChild
                    size="sm"
                    className="w-full gap-2 shadow-sm transition-all font-medium text-xs h-9.5 rounded-lg"
                  >
                    <Link to="/my-registrations">
                      <ClipboardCheck className="size-4" />
                      <span>Quản lý hoạt động của tôi</span>
                      <ChevronRight className="ml-auto size-3.5 opacity-70" />
                    </Link>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <img
                  src={huyHieuDoan}
                  alt="Đoàn TNCS"
                  className="size-7 object-contain"
                />
                <CardTitle className="text-sm font-bold">
                  Dành cho Đoàn viên - Sinh viên
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Đăng nhập để đăng ký tham gia hoạt động, điểm danh GPS & AI và
                tích lũy ngày tình nguyện.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button size="sm" asChild className="w-full">
                <Link to="/login">Đăng nhập ngay</Link>
              </Button>
              <Button size="sm" variant="outline" asChild className="w-full">
                <Link to="/register">Tạo tài khoản mới</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </aside>
  );
}
