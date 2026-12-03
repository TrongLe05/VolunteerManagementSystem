import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Award,
  Calendar,
  ExternalLink,
  Search,
  UserCheck,
  X,
} from "lucide-react";

import type { VolunteerCreditRecord } from "@/types/volunteer.types";
import { formatDateTimeVN } from "@/lib/activity-helpers";
import { getRecordTypeMeta } from "./CreditAnalyticsGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface CreditRecordsTableProps {
  records: VolunteerCreditRecord[];
}

const STATUS_TABS = [
  { value: "ALL", label: "Tất cả" },
  { value: "OFFICIAL", label: "Chính thức" },
  { value: "REVOKED", label: "Đã thu hồi" },
];

export function CreditRecordsTable({ records }: CreditRecordsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== "ALL" && rec.status?.toUpperCase() !== statusFilter) {
        return false;
      }
      if (typeFilter !== "ALL" && rec.recordType?.toUpperCase() !== typeFilter) {
        return false;
      }
      if (q) {
        const hay = [
          rec.activityName,
          rec.reason,
          rec.awardedByName,
          getRecordTypeMeta(rec.recordType).label,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, searchTerm, statusFilter, typeFilter]);

  const hasFilters = Boolean(
    searchTerm.trim() || statusFilter !== "ALL" || typeFilter !== "ALL",
  );

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("ALL");
    setTypeFilter("ALL");
  };

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="space-y-4 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-bold text-foreground">
              Sổ chi tiết lịch sử ngày công ({filteredRecords.length})
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Mọi khoản cộng, thưởng hoặc điều chỉnh ngày tình nguyện đều được
              lưu vết minh bạch.
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab.value
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bộ lọc tìm kiếm & loại bản ghi */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên hoạt động, lý do ghi nhận, cán bộ duyệt..."
              className="pl-9 h-9 text-xs sm:text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-52 h-9 text-xs">
                <SelectValue placeholder="Loại ngày công" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả loại ghi nhận</SelectItem>
                <SelectItem value="ACTIVITY_COMPLETION">
                  Hoàn thành hoạt động
                </SelectItem>
                <SelectItem value="BLOOD_DONATION">
                  Hiến máu tình nguyện
                </SelectItem>
                <SelectItem value="MANUAL_AWARD">
                  Khen thưởng / Cấp bổ sung
                </SelectItem>
                <SelectItem value="ADJUSTMENT">Điều chỉnh ngày công</SelectItem>
                <SelectItem value="PENALTY">Khấu trừ / Kỷ luật</SelectItem>
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-9 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0 cursor-pointer"
                title="Xóa bộ lọc"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {filteredRecords.length > 0 ? (
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-secondary">
                  <TableRow>
                    <TableHead className="w-[155px]">Thời gian</TableHead>
                    <TableHead>Hoạt động / Lý do ghi nhận</TableHead>
                    <TableHead className="w-[175px]">Loại hình</TableHead>
                    <TableHead className="w-[120px] text-right">
                      Số ngày công
                    </TableHead>
                    <TableHead className="w-[120px]">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map((rec) => {
                    const meta = getRecordTypeMeta(rec.recordType);
                    const isOfficial = rec.status?.toUpperCase() === "OFFICIAL";
                    const isPositive = rec.creditDays >= 0;

                    return (
                      <TableRow key={rec.id} className="hover:bg-secondary/50">
                        <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-primary shrink-0" />
                            {formatDateTimeVN(rec.awardedAt)}
                          </span>
                        </TableCell>

                        <TableCell className="max-w-sm">
                          <div className="space-y-0.5">
                            {rec.activityId && rec.activityName ? (
                              <Link
                                to={`/activities/${rec.activityId}`}
                                className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary transition-colors text-xs sm:text-sm"
                              >
                                <span className="line-clamp-1">
                                  {rec.activityName}
                                </span>
                                <ExternalLink className="size-3 shrink-0 opacity-70" />
                              </Link>
                            ) : (
                              <p className="font-semibold text-foreground text-xs sm:text-sm">
                                {rec.activityName || meta.label}
                              </p>
                            )}

                            {rec.reason && (
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {rec.reason}
                              </p>
                            )}

                            {rec.awardedByName && (
                              <p className="inline-flex items-center gap-1 text-[11px] text-subtle-foreground">
                                <UserCheck className="size-3" />
                                Ghi nhận bởi: {rec.awardedByName}
                              </p>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge variant={meta.badgeVariant} className="text-[11px]">
                            {meta.shortLabel}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-right font-mono font-bold tabular-nums whitespace-nowrap">
                          <span
                            className={
                              !isOfficial
                                ? "text-muted-foreground line-through"
                                : isPositive
                                  ? "text-success"
                                  : "text-destructive"
                            }
                          >
                            {isPositive ? `+${rec.creditDays}` : rec.creditDays}{" "}
                            ngày
                          </span>
                        </TableCell>

                        <TableCell>
                          {isOfficial ? (
                            <Badge variant="success" dot>
                              Chính thức
                            </Badge>
                          ) : (
                            <Badge variant="destructive" dot>
                              Đã thu hồi
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : (
          <div className="py-8">
            <EmptyState
              icon={<Award className="size-8 text-subtle-foreground" />}
              title={
                hasFilters
                  ? "Không tìm thấy bản ghi ngày công phù hợp"
                  : "Bạn chưa có bản ghi ngày công nào"
              }
              description={
                hasFilters
                  ? "Hãy thử thay đổi từ khóa hoặc xóa bộ lọc để xem toàn bộ lịch sử."
                  : "Đăng ký tham gia hoạt động tình nguyện và hoàn thành đủ 2 lượt điểm danh để bắt đầu tích lũy ngày CTXH."
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Xóa bộ lọc
                  </Button>
                ) : (
                  <Button size="sm" asChild>
                    <Link to="/activities">Khám phá Hoạt động ngay</Link>
                  </Button>
                )
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
