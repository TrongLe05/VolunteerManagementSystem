import { Award, Download, RefreshCw, Sparkles, Target } from "lucide-react";

import type {
  VolunteerCreditSummary,
  VolunteerProfile,
} from "@/types/volunteer.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface CreditLedgerHeroProps {
  profile: VolunteerProfile | null;
  summary: VolunteerCreditSummary | null;
  pendingCreditDays: number;
  targetDays: number;
  onTargetDaysChange: (days: number) => void;
  onRefresh: () => void;
  onExportCsv: () => void;
  isLoading: boolean;
}

const MILESTONE_OPTIONS = [
  { value: 5, label: "Mốc năm học (5 ngày)" },
  { value: 15, label: "Mốc toàn khóa (15 ngày)" },
];

export function CreditLedgerHero({
  profile,
  summary,
  pendingCreditDays,
  targetDays,
  onTargetDaysChange,
  onRefresh,
  onExportCsv,
  isLoading,
}: CreditLedgerHeroProps) {
  const totalDays = summary?.totalCreditDays ?? 0;
  const percent = Math.min(100, Math.round((totalDays / targetDays) * 100));
  const remaining = Math.max(0, Number((targetDays - totalDays).toFixed(1)));
  const isGoalMet = totalDays >= targetDays;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-sidebar-border bg-gradient-hero p-6 sm:p-8 text-white shadow-lg">
      {/* Họa tiết ánh sáng nhẹ */}
      <div className="pointer-events-none absolute -top-24 -right-20 size-80 rounded-full bg-accent-cyan/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 size-72 rounded-full bg-faculty-gold/10 blur-3xl" />

      <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
        {/* Trái: Định danh TNV & Tổng ngày công */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-white/20 bg-white/10 text-sidebar-foreground gap-1.5 text-[11px] font-semibold">
              <Sparkles className="size-3.5 text-faculty-gold" />
              Sổ theo dõi ngày công tác xã hội • DThU
            </Badge>
            {profile?.studentCode && (
              <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-sidebar-foreground">
                MSSV: {profile.studentCode}
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Thống kê Ngày công Tình nguyện
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-sidebar-foreground">
              {profile?.fullName || summary?.fullName || "Tình nguyện viên"}
              {profile?.organizationName ? ` • ${profile.organizationName}` : ""}
              {profile?.className ? ` • Lớp ${profile.className}` : ""}
            </p>
          </div>

          {/* Số ngày công lớn (Differentiation Anchor) */}
          <div className="flex flex-wrap items-end gap-6 pt-1">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/80">
                Tổng ngày công chính thức
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-4xl sm:text-5xl font-black tracking-tight text-faculty-gold tabular-nums">
                  {totalDays}
                </span>
                <span className="text-sm font-semibold text-sidebar-foreground">
                  ngày CTXH
                </span>
              </div>
            </div>

            {pendingCreditDays > 0 && (
              <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 backdrop-blur-xs">
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/80">
                  Dự kiến đang tham gia
                </p>
                <p className="font-mono text-lg font-bold text-accent-cyan tabular-nums">
                  +{pendingCreditDays} ngày
                </p>
              </div>
            )}
          </div>

          {/* Nút hành động */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onRefresh}
              disabled={isLoading}
              className="gap-1.5 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white cursor-pointer"
            >
              <RefreshCw
                className={`size-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
              Đồng bộ dữ liệu
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onExportCsv}
              disabled={isLoading || !summary || summary.records.length === 0}
              className="gap-1.5 bg-faculty-gold text-navy-900 hover:bg-faculty-gold/90 font-bold cursor-pointer"
            >
              <Download className="size-3.5" />
              Xuất bảng kê CSV
            </Button>
          </div>
        </div>

        {/* Phải: Khung mục tiêu rèn luyện */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Target className="size-4 text-faculty-gold" />
                <span>Tiến độ hoàn thành mục tiêu</span>
              </div>
              <span className="font-mono text-sm font-extrabold text-faculty-gold tabular-nums">
                {percent}%
              </span>
            </div>

            {/* Chọn mốc mục tiêu */}
            <div
              role="group"
              aria-label="Chọn mốc ngày công mục tiêu"
              className="grid grid-cols-2 gap-1.5 rounded-lg bg-black/20 p-1"
            >
              {MILESTONE_OPTIONS.map((opt) => {
                const active = targetDays === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onTargetDaysChange(opt.value)}
                    className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-white text-navy-900 shadow-sm"
                        : "text-sidebar-foreground hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <Progress
              aria-label="Tiến độ đạt mục tiêu ngày công"
              value={percent}
              tone={isGoalMet ? "success" : "primary"}
              className="h-2.5 bg-white/20"
            />

            <div className="flex items-center justify-between gap-2 text-xs text-sidebar-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Award className="size-3.5 text-faculty-gold shrink-0" />
                {isGoalMet ? (
                  <strong className="text-white">
                    Đã hoàn thành vượt mốc {targetDays} ngày!
                  </strong>
                ) : (
                  <span>
                    Cần thêm{" "}
                    <strong className="text-white font-mono">
                      {remaining} ngày
                    </strong>{" "}
                    để đạt mốc
                  </span>
                )}
              </span>
              <span className="font-mono text-[11px] shrink-0 tabular-nums">
                {totalDays}/{targetDays}d
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
