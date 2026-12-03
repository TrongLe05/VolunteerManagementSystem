import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Award,
  CalendarCheck,
  CheckCircle2,
  Clock,
  TrendingUp,
} from "lucide-react";

import { activityApi } from "@/api/activityApi";
import { volunteerApi } from "@/api/volunteerApi";
import { CreditAnalyticsGrid, getRecordTypeMeta } from "@/components/credits/CreditAnalyticsGrid";
import { CreditLedgerHero } from "@/components/credits/CreditLedgerHero";
import { CreditRecordsTable } from "@/components/credits/CreditRecordsTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
import {
  formatDateTimeVN,
  isCompletedBothAttendanceSessions,
} from "@/lib/activity-helpers";
import type {
  MyActivityRegistration,
  VolunteerCreditSummary,
  VolunteerProfile,
} from "@/types/volunteer.types";

export function VolunteerCreditsPage() {
  const [summary, setSummary] = useState<VolunteerCreditSummary | null>(null);
  const [profile, setProfile] = useState<VolunteerProfile | null>(null);
  const [registrations, setRegistrations] = useState<MyActivityRegistration[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [targetDays, setTargetDays] = useState<number>(5);

  const fetchCreditData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [creditRes, profRes, regRes] = await Promise.allSettled([
        volunteerApi.getMyCredits(),
        volunteerApi.getMyProfile(),
        activityApi.getMyRegistrations({ pageNumber: 1, pageSize: 100 }),
      ]);

      if (creditRes.status === "fulfilled") {
        setSummary(creditRes.value);
      } else {
        setSummary(null);
      }

      if (profRes.status === "fulfilled") {
        setProfile(profRes.value);
      }

      if (regRes.status === "fulfilled") {
        setRegistrations(regRes.value.items || []);
      }
    } catch {
      toast.error("Không thể tải dữ liệu thống kê ngày công lúc này.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCreditData();
  }, [fetchCreditData]);

  useDashboardRealtime({
    onActivityChanged: fetchCreditData,
  });

  // Tính toán các chỉ số KPI
  const kpi = useMemo(() => {
    const records = summary?.records ?? [];
    const officialRecords = records.filter(
      (r) => r.status?.toUpperCase() === "OFFICIAL",
    );

    const now = new Date();
    const currentYear = now.getFullYear();
    const thisYearDays = officialRecords
      .filter((r) => {
        const d = new Date(r.awardedAt);
        return !Number.isNaN(d.getTime()) && d.getFullYear() === currentYear;
      })
      .reduce((acc, r) => acc + (r.creditDays || 0), 0);

    // Các hoạt động đã duyệt nhưng chưa hoàn thành đủ 2 lượt -> ngày công dự kiến
    const pendingRegs = registrations.filter(
      (r) =>
        r.registrationStatus === "APPROVED" &&
        r.activityStatus !== "CANCELLED" &&
        !isCompletedBothAttendanceSessions(r.attendances),
    );
    const pendingDays = pendingRegs.reduce(
      (acc, r) => acc + (r.creditDay || 0),
      0,
    );

    const avgPerRecord =
      officialRecords.length > 0
        ? Number(
            (
              (summary?.totalCreditDays ?? 0) / officialRecords.length
            ).toFixed(2),
          )
        : 0;

    return {
      totalOfficialRecords: summary?.totalOfficialRecords ?? officialRecords.length,
      thisYearDays: Number(thisYearDays.toFixed(1)),
      pendingDays: Number(pendingDays.toFixed(1)),
      pendingCount: pendingRegs.length,
      avgPerRecord,
      currentYear,
    };
  }, [summary, registrations]);

  // Xuất bảng kê CSV có BOM UTF-8 để mở chuẩn tiếng Việt trên Excel
  const handleExportCsv = () => {
    if (!summary || summary.records.length === 0) {
      toast.info("Chưa có dữ liệu ngày công để xuất.");
      return;
    }

    const headers = [
      "Thời gian ghi nhận",
      "Hoạt động / Nội dung",
      "Loại hình",
      "Số ngày công",
      "Trạng thái",
      "Lý do / Ghi chú",
      "Người ghi nhận",
    ];

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const rows = summary.records.map((rec) => [
      escapeCsv(formatDateTimeVN(rec.awardedAt)),
      escapeCsv(rec.activityName || getRecordTypeMeta(rec.recordType).label),
      escapeCsv(getRecordTypeMeta(rec.recordType).label),
      String(rec.creditDays),
      escapeCsv(
        rec.status?.toUpperCase() === "OFFICIAL" ? "Chính thức" : "Đã thu hồi",
      ),
      escapeCsv(rec.reason || ""),
      escapeCsv(rec.awardedByName || "Hệ thống"),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.map(escapeCsv).join(","), ...rows.map((r) => r.join(","))].join(
        "\n",
      );

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const code = profile?.studentCode || summary.studentCode || "TNV";
    link.download = `thong-ke-ngay-cong-${code}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Đã xuất bảng kê ngày công (CSV).");
  };

  if (isLoading && !summary) {
    return (
      <div className="min-h-screen bg-frame py-8">
        <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-56 w-full rounded-2xl" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Skeleton className="h-72 w-full rounded-xl lg:col-span-8" />
            <Skeleton className="h-72 w-full rounded-xl lg:col-span-4" />
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-frame py-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* 1. Hero Sổ Ngày Công & Tiến Độ Mục Tiêu */}
        <CreditLedgerHero
          profile={profile}
          summary={summary}
          pendingCreditDays={kpi.pendingDays}
          targetDays={targetDays}
          onTargetDaysChange={setTargetDays}
          onRefresh={fetchCreditData}
          onExportCsv={handleExportCsv}
          isLoading={isLoading}
        />

        {/* 2. Bốn Thẻ KPI Chi Tiết */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Card className="border-border bg-card shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-xl bg-accent p-2.5 text-primary shrink-0">
                <CalendarCheck className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground truncate">
                  Năm {kpi.currentYear}
                </p>
                <p className="font-mono text-xl sm:text-2xl font-black text-foreground tabular-nums">
                  {kpi.thisYearDays}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ngày
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-xl bg-success/10 p-2.5 text-success shrink-0">
                <CheckCircle2 className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground truncate">
                  Lượt ghi nhận chính thức
                </p>
                <p className="font-mono text-xl sm:text-2xl font-black text-success tabular-nums">
                  {kpi.totalOfficialRecords}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-xl bg-warning/10 p-2.5 text-warning shrink-0">
                <Clock className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground truncate">
                  Dự kiến chờ hoàn thành
                </p>
                <p className="font-mono text-xl sm:text-2xl font-black text-warning tabular-nums">
                  +{kpi.pendingDays}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({kpi.pendingCount} HĐ)
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-xl bg-info/10 p-2.5 text-info shrink-0">
                <TrendingUp className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground truncate">
                  Trung bình / lượt
                </p>
                <p className="font-mono text-xl sm:text-2xl font-black text-info tabular-nums">
                  {kpi.avgPerRecord}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ngày
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 3. Biểu đồ xu hướng & Cơ cấu nguồn ngày công */}
        <CreditAnalyticsGrid records={summary?.records ?? []} />

        {/* 4. Sổ chi tiết lịch sử ngày công */}
        <CreditRecordsTable records={summary?.records ?? []} />

        {/* 5. Thanh điều hướng nhanh xuống dưới */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4 text-xs text-muted-foreground shadow-sm">
          <div className="flex items-center gap-2">
            <Award className="size-4 text-primary shrink-0" />
            <span>
              Ngày công chỉ được tính chính thức sau khi hoàn thành đủ{" "}
              <strong className="text-foreground">
                2 lượt Check-in & Check-out
              </strong>{" "}
              (hoặc được Cán bộ Đoàn cấp bổ sung).
            </span>
          </div>
          <Button variant="outline" size="sm" asChild className="shrink-0">
            <Link to="/my-registrations">Xem hoạt động đã đăng ký</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
