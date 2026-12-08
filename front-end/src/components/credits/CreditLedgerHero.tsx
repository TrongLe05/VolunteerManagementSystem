import { Link } from "react-router";
import {
  BadgeCheck,
  Calendar,
  Camera,
  Flag,
  IdCard,
  Pencil,
  Trophy,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type {
  VolunteerCreditSummary,
  VolunteerProfile,
} from "@/types/volunteer.types";

interface CreditLedgerHeroProps {
  profile: VolunteerProfile | null;
  summary: VolunteerCreditSummary | null;
  userFullName?: string | null;
  username?: string | null;
  avatarUrl?: string | null;
  activitiesCount: number;
  checkInCount: number;
  officialRecordsCount: number;
  onOpenIdCard: () => void;
}

export function getVolunteerRank(totalDays: number) {
  if (totalDays >= 30) {
    return {
      name: "Thủ lĩnh",
      nextName: null as string | null,
      min: 30,
      nextTarget: 30,
      remaining: 0,
      percent: 100,
    };
  }
  if (totalDays >= 15) {
    const remaining = Number((30 - totalDays).toFixed(1));
    return {
      name: "Tiên phong",
      nextName: "Thủ lĩnh",
      min: 15,
      nextTarget: 30,
      remaining,
      percent: Math.min(100, Math.round(((totalDays - 15) / 15) * 100)),
    };
  }
  if (totalDays >= 5) {
    const remaining = Number((15 - totalDays).toFixed(1));
    return {
      name: "Chiến sĩ",
      nextName: "Tiên phong",
      min: 5,
      nextTarget: 15,
      remaining,
      percent: Math.min(100, Math.round(((totalDays - 5) / 10) * 100)),
    };
  }
  const remaining = Number(Math.max(0, 5 - totalDays).toFixed(1));
  return {
    name: "Tân binh",
    nextName: "Chiến sĩ",
    min: 0,
    nextTarget: 5,
    remaining,
    percent: Math.min(100, Math.round((totalDays / 5) * 100)),
  };
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function CreditLedgerHero({
  profile,
  summary,
  userFullName,
  username,
  avatarUrl,
  activitiesCount,
  checkInCount,
  officialRecordsCount,
  onOpenIdCard,
}: CreditLedgerHeroProps) {
  const totalDays = summary?.totalCreditDays ?? 0;
  const fullName =
    profile?.fullName?.trim() ||
    summary?.fullName?.trim() ||
    userFullName?.trim() ||
    username?.trim() ||
    "Tình nguyện viên";
  const unitLabel = profile?.className
    ? `Chi đoàn ${profile.className}`
    : profile?.organizationName || "Đoàn Trường ĐH Đồng Tháp";
  const joinedYear = profile?.joinedAt
    ? String(new Date(profile.joinedAt).getFullYear())
    : String(new Date().getFullYear());

  const rank = getVolunteerRank(totalDays);
  const barWidth =
    totalDays > 0 ? Math.max(3, rank.percent) : Math.max(0, rank.percent);

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0e225c] via-[#173380] to-[#1e43a6] px-6 py-6 sm:px-8 sm:py-7 text-white shadow-md">
      {/* Vòng sáng trang trí góc phải giống mẫu */}
      <div className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-white/[0.06]" />
      <div className="pointer-events-none absolute -bottom-28 right-24 size-56 rounded-full bg-blue-300/[0.06] blur-2xl" />

      <div className="relative z-10 space-y-5">
        {/* Hàng 1: Avatar + Thông tin TNV + 3 nút hành động */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar className="size-15 sm:size-16 shrink-0 border-2 border-white/25 bg-white/10 shadow-sm">
              {avatarUrl ? (
                <AvatarImage src={avatarUrl} alt={fullName} />
              ) : null}
              <AvatarFallback className="bg-[#1b3a8a] text-lg font-bold text-white">
                {getInitials(fullName)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 space-y-1.5">
              <h1 className="truncate text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                {fullName}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-blue-100/95">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 backdrop-blur-xs">
                  <BadgeCheck className="size-3 text-blue-200" />
                  Đoàn viên
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 backdrop-blur-xs">
                  <Flag className="size-3 text-blue-200" />
                  {unitLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 backdrop-blur-xs">
                  <Calendar className="size-3 text-blue-200" />
                  Thành viên từ {joinedYear}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              asChild
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-1.5 rounded-lg border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20 hover:text-white"
            >
              <Link to="/profile">
                <Camera className="size-3.5" />
                Đổi ảnh
              </Link>
            </Button>

            <Button
              asChild
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-1.5 rounded-lg border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20 hover:text-white"
            >
              <Link to="/profile">
                <Pencil className="size-3.5" />
                Chỉnh sửa
              </Link>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={onOpenIdCard}
              className="h-9 gap-1.5 rounded-lg bg-white px-4 text-xs font-bold text-[#142d73] hover:bg-blue-50 shadow-xs cursor-pointer"
            >
              <IdCard className="size-3.5" />
              Thẻ ID
            </Button>
          </div>
        </div>

        {/* Hàng 2: Thanh tiến độ hạng & ngày công */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-blue-100/90">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Trophy className="size-3.5 text-amber-300" />
              {rank.name} · {totalDays} ngày công
            </span>
            <span className="font-medium text-blue-100/85">
              {rank.nextName
                ? `Còn ${rank.remaining} ngày công đến ${rank.nextName}`
                : "Đã đạt hạng cao nhất"}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-amber-400 transition-all duration-500"
              style={{ width: `${barWidth}%` }}
            />
          </div>
        </div>

        {/* Hàng 3: 4 chỉ số tổng quan ngăn cách bởi đường kẻ dọc mờ */}
        <div className="grid grid-cols-2 gap-y-4 pt-3 sm:grid-cols-4 sm:divide-x sm:divide-white/15">
          <div className="text-center px-2">
            <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
              {activitiesCount}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-blue-100/80">
              Hoạt động
            </p>
          </div>
          <div className="text-center px-2">
            <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
              {checkInCount}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-blue-100/80">
              Check-in
            </p>
          </div>
          <div className="text-center px-2">
            <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
              {totalDays}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-blue-100/80">
              Ngày công
            </p>
          </div>
          <div className="text-center px-2">
            <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
              {officialRecordsCount}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-blue-100/80">
              Chứng nhận
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
