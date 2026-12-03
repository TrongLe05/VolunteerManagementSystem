import { Link } from "react-router";
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Flag,
  MapPin,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";

import type { Activity, Campaign } from "@/types/volunteer.types";
import {
  formatDateTimeVN,
  getActivityStatusConfig,
} from "@/lib/activity-helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Timeline,
  TimelineItem,
  type TimelineStatus,
} from "@/components/ui/timeline";

interface GuestLandingSectionsProps {
  campaigns: Campaign[];
  activities: Activity[];
  isLoading?: boolean;
}

const SYSTEM_FEATURES = [
  {
    icon: MapPin,
    tone: "bg-accent text-primary",
    title: "Điểm danh GPS Geofencing",
    description:
      "Xác thực vị trí thực tế của tình nguyện viên ngay trong bán kính điểm tập kết trên bản đồ số, đảm bảo tính chính xác và minh bạch.",
  },
  {
    icon: ScanFace,
    tone: "bg-success/10 text-success",
    title: "Xác thực Khuôn mặt AI",
    description:
      "Ứng dụng nhận diện sinh trắc học ArcFace chống điểm danh hộ, tuân thủ quy định bảo vệ dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP.",
  },
  {
    icon: Award,
    tone: "bg-warning/10 text-warning",
    title: "Tích lũy Ngày CTXH tự động",
    description:
      "Tự động tổng hợp ngày tình nguyện ngay khi hoàn thành đủ 2 lượt Check-in vào và Check-out ra, hỗ trợ tra cứu lịch sử mọi lúc.",
  },
  {
    icon: Building2,
    tone: "bg-info/10 text-info",
    title: "Kết nối Cơ sở Đoàn - Hội DThU",
    description:
      "Quản lý xuyên suốt theo cây tổ chức từ Đoàn Trường Đại học Đồng Tháp đến từng Liên Chi đoàn Khoa, Chi đoàn và CLB trực thuộc.",
  },
];

const PARTICIPATION_STEPS: {
  step: string;
  icon: typeof UserPlus;
  status: TimelineStatus;
  title: string;
  description: string;
}[] = [
  {
    step: "Bước 01",
    icon: UserPlus,
    status: "primary",
    title: "Tạo tài khoản & Hồ sơ TNV",
    description:
      "Đăng ký bằng tài khoản sinh viên hoặc Google, cập nhật MSSV, đơn vị trực thuộc và kích hoạt khuôn mặt mẫu.",
  },
  {
    step: "Bước 02",
    icon: ClipboardCheck,
    status: "info",
    title: "Đăng ký Chiến dịch & Hoạt động",
    description:
      "Theo dõi các phong trào Mùa Hè Xanh, Chủ Nhật Xanh, Tiếp Sức Mùa Thi và đăng ký tham gia trực tuyến.",
  },
  {
    step: "Bước 03",
    icon: CheckCircle2,
    status: "success",
    title: "Điểm danh Thông minh & Nhận điểm",
    description:
      "Có mặt tại điểm tập kết, quét khuôn mặt và GPS khi Ban tổ chức mở phiên để ghi nhận ngày công tác xã hội.",
  },
];

export function GuestLandingSections({
  campaigns,
  activities,
  isLoading = false,
}: GuestLandingSectionsProps) {
  const featuredActivities = activities.slice(0, 3);
  const featuredCampaigns = campaigns.slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      {/* 1. Giới thiệu Tính năng nổi bật của Hệ thống */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <Badge variant="info" className="gap-1.5">
            <Sparkles className="size-3" />
            Nền tảng chuyển đổi số công tác Đoàn - Hội
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Giải pháp quản lý hoạt động tình nguyện toàn diện
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Thiết kế riêng cho đoàn viên, sinh viên và cán bộ Đoàn Trường Đại
            học Đồng Tháp — tối ưu từ khâu phát động chiến dịch đến điểm danh và
            tổng hợp ngày công.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SYSTEM_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="border-border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <CardContent className="p-5 space-y-3">
                  <div
                    className={`flex size-11 items-center justify-center rounded-xl ${feature.tone}`}
                  >
                    <Icon className="size-5" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 2. Quy trình 3 bước tham gia */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Cột trái: Giới thiệu ngắn & nút CTA */}
          <div className="space-y-4 lg:col-span-5 lg:pr-4">
            <Badge variant="info" className="gap-1.5">
              <ShieldCheck className="size-3.5" />
              Quy trình tham gia minh bạch
            </Badge>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-snug">
              3 bước đồng hành cùng Tuổi trẻ DThU
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Từ lúc đăng ký tài khoản đến khi nhận ngày công tác xã hội đều
              được số hóa liền mạch, giúp sinh viên theo dõi tiến độ rõ ràng và
              minh bạch.
            </p>

            <div className="space-y-2 pt-1 text-xs text-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-success shrink-0" />
                <span>Đăng ký trực tuyến chỉ trong 1 phút</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-success shrink-0" />
                <span>Lưu trữ ảnh selfie & tọa độ GPS đối soát minh bạch</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-success shrink-0" />
                <span>Tự động tổng hợp ngày CTXH khi hoàn thành đủ 2 lượt</span>
              </div>
            </div>

            <div className="pt-2">
              <Button variant="outline" size="sm" asChild className="gap-1.5">
                <Link to="/activities">
                  Khám phá hoạt động
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Cột phải: Timeline dọc 3 bước chuẩn dthu-kit */}
          <div className="lg:col-span-7 rounded-xl border border-border bg-secondary/50 p-5 sm:p-6">
            <Timeline layout="left">
              {PARTICIPATION_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <TimelineItem
                    key={item.step}
                    icon={<Icon />}
                    status={item.status}
                    title={
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-primary bg-accent px-2 py-0.5 rounded-full">
                          {item.step}
                        </span>
                        <span className="text-sm font-bold text-foreground">
                          {item.title}
                        </span>
                      </div>
                    }
                    description={
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    }
                  />
                );
              })}
            </Timeline>
          </div>
        </div>
      </section>

      {/* 3. Chiến dịch & Hoạt động công khai nổi bật */}
      {!isLoading && (featuredCampaigns.length > 0 || featuredActivities.length > 0) && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Compass className="size-4" />
                Đang triển khai tại Trường ĐH Đồng Tháp
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Chiến dịch & Hoạt động nổi bật
              </h2>
            </div>
            <Button variant="outline" size="sm" asChild className="self-start sm:self-auto gap-1.5">
              <Link to="/activities">
                Xem tất cả hoạt động
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>

          {/* Chiến dịch công khai */}
          {featuredCampaigns.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {featuredCampaigns.map((camp) => {
                const statusCfg = getActivityStatusConfig(camp.status);
                return (
                  <Link
                    key={camp.id}
                    to={`/activities?campaignId=${camp.id}`}
                    className="group block"
                  >
                    <Card className="h-full overflow-hidden border-border bg-card shadow-sm transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
                      <div className="h-1.5 bg-gradient-hero" />
                      <CardContent className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary truncate">
                            <Flag className="size-3 shrink-0" />
                            {camp.organizationName}
                          </span>
                          <Badge
                            variant="outline"
                            className={`text-[10px] shrink-0 ${statusCfg.className}`}
                          >
                            {statusCfg.label}
                          </Badge>
                        </div>
                        <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                          {camp.name}
                        </h3>
                        {camp.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {camp.description}
                          </p>
                        )}
                        <p className="pt-1 text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                          <Calendar className="size-3 text-primary" />
                          {camp.startDate} → {camp.endDate}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Hoạt động công khai mới nhất */}
          {featuredActivities.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {featuredActivities.map((act) => {
                const statusCfg = getActivityStatusConfig(act.status);
                const loc = act.locations?.[0];
                return (
                  <Link
                    key={act.id}
                    to={`/activities/${act.id}`}
                    className="group block"
                  >
                    <Card className="h-full border-border bg-card shadow-sm transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
                      <CardContent className="p-4 flex h-full flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <Badge
                              variant="outline"
                              className={`text-[10px] ${statusCfg.className}`}
                            >
                              {statusCfg.label}
                            </Badge>
                            {act.creditDays > 0 && (
                              <Badge variant="warning" className="text-[10px] gap-1">
                                <Award className="size-3" />+{act.creditDays} ngày
                              </Badge>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                            {act.name}
                          </h3>
                          <p className="text-xs text-muted-foreground truncate">
                            {act.organizationName}
                          </p>
                        </div>

                        <div className="space-y-1 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                          <div className="flex items-center gap-1.5 truncate">
                            <Calendar className="size-3 text-primary shrink-0" />
                            <span>{formatDateTimeVN(act.startTime)}</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <MapPin className="size-3 text-destructive shrink-0" />
                            <span className="truncate">
                              {loc ? loc.name : "Trường Đại học Đồng Tháp"}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 4. CTA Banner kêu gọi tham gia */}
      <section className="relative overflow-hidden rounded-2xl border border-sidebar-border bg-gradient-hero p-6 sm:p-10 text-white shadow-md">
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Sẵn sàng tham gia các hoạt động tình nguyện cùng DThU?
            </h2>
            <p className="text-xs sm:text-sm text-sidebar-foreground leading-relaxed">
              Đăng nhập ngay để xem bảng tin hoạt động chi tiết, đăng ký tham
              gia trực tuyến và theo dõi số ngày tình nguyện tích lũy của bạn.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              size="lg"
              asChild
              className="bg-faculty-gold text-navy-900 hover:bg-faculty-gold/90 font-bold"
            >
              <Link to="/register">Đăng ký ngay</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link to="/login">Đăng nhập</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
