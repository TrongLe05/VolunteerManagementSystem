import { useMemo, useState } from "react";
import { BarChart3, PieChart } from "lucide-react";

import type { VolunteerCreditRecord } from "@/types/volunteer.types";
import { LineChart } from "@/components/blocks/dashboard/line-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface CreditAnalyticsGridProps {
  records: VolunteerCreditRecord[];
}

export const RECORD_TYPE_META: Record<
  string,
  {
    label: string;
    shortLabel: string;
    badgeVariant: "info" | "success" | "warning" | "destructive" | "violet" | "secondary";
    barTone: "primary" | "success" | "warning" | "destructive";
  }
> = {
  ACTIVITY_COMPLETION: {
    label: "Hoàn thành hoạt động",
    shortLabel: "Hoạt động",
    badgeVariant: "info",
    barTone: "primary",
  },
  BLOOD_DONATION: {
    label: "Hiến máu tình nguyện",
    shortLabel: "Hiến máu",
    badgeVariant: "destructive",
    barTone: "destructive",
  },
  MANUAL_AWARD: {
    label: "Khen thưởng / Cấp bổ sung",
    shortLabel: "Cấp bổ sung",
    badgeVariant: "success",
    barTone: "success",
  },
  ADJUSTMENT: {
    label: "Điều chỉnh ngày công",
    shortLabel: "Điều chỉnh",
    badgeVariant: "warning",
    barTone: "warning",
  },
  PENALTY: {
    label: "Khấu trừ / Kỷ luật",
    shortLabel: "Khấu trừ",
    badgeVariant: "destructive",
    barTone: "destructive",
  },
};

export function getRecordTypeMeta(type: string) {
  return (
    RECORD_TYPE_META[type?.toUpperCase()] ?? {
      label: type || "Khác",
      shortLabel: type || "Khác",
      badgeVariant: "secondary" as const,
      barTone: "primary" as const,
    }
  );
}

export function CreditAnalyticsGrid({ records }: CreditAnalyticsGridProps) {
  const [monthsRange, setMonthsRange] = useState<6 | 12>(6);

  const officialRecords = useMemo(
    () => records.filter((r) => r.status?.toUpperCase() === "OFFICIAL"),
    [records],
  );

  // 1. Tính dữ liệu biểu đồ xu hướng theo tháng (6 hoặc 12 tháng gần nhất)
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const buckets: { key: string; label: string; days: number; count: number }[] = [];

    for (let i = monthsRange - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets.push({
        key,
        label: `T${d.getMonth() + 1}/${String(d.getFullYear()).slice(-2)}`,
        days: 0,
        count: 0,
      });
    }

    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    for (const rec of officialRecords) {
      const d = new Date(rec.awardedAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.days = Number((bucket.days + (rec.creditDays || 0)).toFixed(2));
        bucket.count += 1;
      }
    }

    return {
      labels: buckets.map((b) => b.label),
      daysValues: buckets.map((b) => b.days),
      countValues: buckets.map((b) => b.count),
    };
  }, [officialRecords, monthsRange]);

  // 2. Tính cơ cấu ngày công theo nguồn ghi nhận
  const breakdown = useMemo(() => {
    const map = new Map<string, { days: number; count: number }>();
    let positiveTotal = 0;

    for (const rec of officialRecords) {
      const key = rec.recordType?.toUpperCase() || "OTHER";
      const prev = map.get(key) ?? { days: 0, count: 0 };
      prev.days = Number((prev.days + (rec.creditDays || 0)).toFixed(2));
      prev.count += 1;
      map.set(key, prev);
      if (rec.creditDays > 0) positiveTotal += rec.creditDays;
    }

    return Array.from(map.entries())
      .map(([type, stat]) => ({
        type,
        meta: getRecordTypeMeta(type),
        days: stat.days,
        count: stat.count,
        percent:
          positiveTotal > 0 && stat.days > 0
            ? Math.min(100, Math.round((stat.days / positiveTotal) * 100))
            : 0,
      }))
      .sort((a, b) => b.days - a.days);
  }, [officialRecords]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Cột trái (8/12): Biểu đồ đường xu hướng ngày công theo tháng */}
      <Card className="border-border bg-card shadow-sm lg:col-span-8">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
              <BarChart3 className="size-4 text-primary" />
              Xu hướng tích lũy ngày công theo tháng
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Số ngày CTXH chính thức và số lượt ghi nhận trong {monthsRange}{" "}
              tháng gần nhất.
            </CardDescription>
          </div>

          <div
            role="group"
            aria-label="Chọn khoảng thời gian biểu đồ"
            className="inline-flex rounded-lg border border-border bg-secondary p-0.5 self-start sm:self-auto"
          >
            {([6, 12] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={monthsRange === m}
                onClick={() => setMonthsRange(m)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  monthsRange === m
                    ? "bg-card text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m} tháng
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="pt-2">
          <LineChart
            labels={monthlyTrend.labels}
            series={[
              {
                id: "days",
                label: "Ngày công tích lũy",
                values: monthlyTrend.daysValues,
                tone: "primary",
              },
              {
                id: "count",
                label: "Số lượt ghi nhận",
                values: monthlyTrend.countValues,
                tone: "success",
              },
            ]}
            height={215}
            ariaLabel={`Biểu đồ ngày công tình nguyện trong ${monthsRange} tháng gần nhất`}
            firstColumnLabel="Tháng"
          />
        </CardContent>
      </Card>

      {/* Cột phải (4/12): Cơ cấu nguồn ngày công */}
      <Card className="border-border bg-card shadow-sm lg:col-span-4">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
            <PieChart className="size-4 text-primary" />
            Cơ cấu theo nguồn ghi nhận
          </CardTitle>
          <CardDescription className="text-xs mt-0.5">
            Phân bổ ngày công chính thức theo từng loại hình tham gia.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {breakdown.length > 0 ? (
            breakdown.map((item) => (
              <div key={item.type} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground truncate">
                    {item.meta.label}
                  </span>
                  <span className="font-mono font-bold text-primary shrink-0 tabular-nums">
                    {item.days > 0 ? `+${item.days}` : item.days} ngày
                  </span>
                </div>
                <Progress
                  aria-label={item.meta.label}
                  value={item.percent}
                  tone={item.meta.barTone}
                  className="h-2"
                />
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{item.count} lượt ghi nhận</span>
                  <span className="font-mono tabular-nums">{item.percent}%</span>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-8 text-center">
              <p className="text-xs font-medium text-foreground">
                Chưa có dữ liệu phân bổ
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Hoàn thành đủ 2 lượt điểm danh tại hoạt động để hệ thống ghi nhận
                ngày công chính thức.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
