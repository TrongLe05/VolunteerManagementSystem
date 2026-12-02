import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bot,
  Eye,
  FileClock,
  Globe,
  Layers,
  RefreshCw,
  Search,
  User,
  UserX,
  X,
} from "lucide-react";

import type { AuditLogItem } from "@/types/auditLog.types";
import { auditLogApi } from "@/api/auditLogApi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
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
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { toast } from "@/components/ui/toaster";
import { AdminAuditLogDetailDialog } from "@/components/admin/AdminAuditLogDetailDialog";

const ENTITY_OPTIONS = [
  { value: "ALL", label: "Tất cả thực thể" },
  { value: "Activity", label: "Hoạt động (Activity)" },
  { value: "Campaign", label: "Chiến dịch (Campaign)" },
  { value: "Organization", label: "Đơn vị Đoàn (Organization)" },
  { value: "User", label: "Tài khoản (User)" },
  { value: "Volunteer", label: "Tình nguyện viên (Volunteer)" },
  { value: "Attendance", label: "Điểm danh (Attendance)" },
  { value: "ActivityRegistration", label: "Đăng ký (Registration)" },
  { value: "VolunteerCreditRecord", label: "Sổ cái ngày công (Credit)" },
];

const ACTION_OPTIONS = [
  { value: "ALL", label: "Tất cả hành động" },
  { value: "CREATE", label: "Tạo mới (CREATE)" },
  { value: "UPDATE", label: "Cập nhật (UPDATE)" },
  { value: "DELETE", label: "Xoá (DELETE)" },
  { value: "LOGIN", label: "Đăng nhập (LOGIN)" },
];

const ACTOR_OPTIONS = [
  { value: "ALL", label: "Tất cả định danh" },
  { value: "USER", label: "Người dùng (User)" },
  { value: "SYSTEM", label: "Hệ thống (System)" },
  { value: "ANONYMOUS", label: "Khách (Anonymous)" },
];

export function AdminAuditLogsTab() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEntity, setSelectedEntity] = useState("ALL");
  const [selectedAction, setSelectedAction] = useState("ALL");
  const [selectedActor, setSelectedActor] = useState("ALL");
  const [fromDate, setFromDate] = useState<Date | undefined>();
  const [toDate, setToDate] = useState<Date | undefined>();

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modal Detail
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await auditLogApi.getAll({
        search: searchTerm.trim() || undefined,
        entityType: selectedEntity !== "ALL" ? selectedEntity : undefined,
        action: selectedAction !== "ALL" ? selectedAction : undefined,
        actorType: selectedActor !== "ALL" ? selectedActor : undefined,
        fromDate: fromDate ? new Date(fromDate).toISOString() : undefined,
        toDate: toDate ? new Date(toDate).toISOString() : undefined,
        pageNumber: page,
        pageSize,
      });

      setLogs(res.items || []);
      setTotalCount(res.totalCount || 0);
      setTotalPages(res.totalPages || 1);
    } catch {
      toast.error(
        "Không thể lấy danh sách nhật ký hệ thống. Vui lòng thử lại!",
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    searchTerm,
    selectedEntity,
    selectedAction,
    selectedActor,
    fromDate,
    toDate,
    page,
    pageSize,
  ]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedEntity("ALL");
    setSelectedAction("ALL");
    setSelectedActor("ALL");
    setFromDate(undefined);
    setToDate(undefined);
    setPage(1);
  };

  const getActionBadge = (action: string) => {
    switch (action?.toUpperCase()) {
      case "CREATE":
        return <Badge variant="success">TẠO MỚI</Badge>;
      case "UPDATE":
        return <Badge variant="info">CẬP NHẬT</Badge>;
      case "DELETE":
        return <Badge variant="destructive">XOÁ</Badge>;
      case "LOGIN":
        return <Badge variant="violet">ĐĂNG NHẬP</Badge>;
      default:
        return <Badge variant="outline">{action}</Badge>;
    }
  };

  const getEntityBadge = (entityType: string) => {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-secondary text-foreground border border-border">
        <Layers className="size-3 text-muted-foreground" />
        {entityType}
      </span>
    );
  };

  const renderActorIdentity = (item: AuditLogItem) => {
    const resolvedType =
      item.actorType ||
      (item.userId || item.userEmail
        ? "USER"
        : item.ipAddress
          ? "ANONYMOUS"
          : "SYSTEM");

    if (resolvedType === "USER" && (item.userEmail || item.userId)) {
      return (
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <User className="size-3.5 text-primary shrink-0" />
          <span
            className="truncate max-w-[170px]"
            title={item.userEmail || item.userId || "Người dùng"}
          >
            {item.userEmail || item.userId}
          </span>
        </div>
      );
    }

    if (resolvedType === "ANONYMOUS") {
      return (
        <span
          className="inline-flex items-center gap-1.5 rounded-md bg-warning/10 px-2 py-0.5 text-xs font-semibold text-warning border border-warning/20"
          title="Thao tác từ khách hoặc người dùng chưa xác thực qua HTTP Request"
        >
          <UserX className="size-3.5 text-warning shrink-0" />
          Anonymous
        </span>
      );
    }

    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground border border-primary/20"
        title="Tác vụ tự động của hệ thống (Background Worker / Hệ thống)"
      >
        <Bot className="size-3.5 text-primary shrink-0" />
        Hệ thống
      </span>
    );
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchTerm.trim()) count++;
    if (selectedEntity !== "ALL") count++;
    if (selectedAction !== "ALL") count++;
    if (selectedActor !== "ALL") count++;
    if (fromDate) count++;
    if (toDate) count++;
    return count;
  }, [
    searchTerm,
    selectedEntity,
    selectedAction,
    selectedActor,
    fromDate,
    toDate,
  ]);

  return (
    <div className="space-y-4">
      {/* Header Giới thiệu & Thống kê */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-card p-4 rounded-xl border border-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-lg bg-accent border border-primary/20 flex items-center justify-center text-primary">
            <FileClock className="size-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-foreground flex items-center gap-2">
              Nhật ký hệ thống (Audit Trail)
              <Badge variant="violet" className="text-[11px]">
                SUPER_ADMIN ONLY
              </Badge>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Theo dõi lịch sử thêm, sửa, xoá và giám sát an ninh toàn bộ các
              thực thể trên hệ thống.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={isLoading}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw
              className={`size-3.5 ${isLoading ? "animate-spin text-primary" : ""}`}
            />
            Làm mới
          </Button>
        </div>
      </div>

      {/* Card Bộ lọc */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            {/* Search */}
            <div className="relative sm:col-span-2 lg:col-span-3">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-subtle-foreground" />
              <Input
                placeholder="Tìm email, user, ID thực thể, thay đổi..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="pl-9 h-9 text-xs"
              />
            </div>

            {/* Entity Type Filter */}
            <div className="sm:col-span-1 lg:col-span-2">
              <Select
                value={selectedEntity}
                onValueChange={(val) => {
                  setSelectedEntity(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Chọn thực thể" />
                </SelectTrigger>
                <SelectContent>
                  {ENTITY_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-xs"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Action Filter */}
            <div className="sm:col-span-1 lg:col-span-2">
              <Select
                value={selectedAction}
                onValueChange={(val) => {
                  setSelectedAction(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Chọn hành động" />
                </SelectTrigger>
                <SelectContent>
                  {ACTION_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-xs"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Actor Type Filter */}
            <div className="sm:col-span-1 lg:col-span-2">
              <Select
                value={selectedActor}
                onValueChange={(val) => {
                  setSelectedActor(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Chọn định danh" />
                </SelectTrigger>
                <SelectContent>
                  {ACTOR_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-xs"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date range trigger / clear */}
            <div className="sm:col-span-1 lg:col-span-3 flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <DatePicker
                  value={fromDate}
                  onChange={(d) => {
                    setFromDate(d);
                    setPage(1);
                  }}
                  placeholder="Từ ngày"
                  className="h-9 text-xs w-full"
                />
              </div>
              <div className="flex-1 min-w-0">
                <DatePicker
                  value={toDate}
                  onChange={(d) => {
                    setToDate(d);
                    setPage(1);
                  }}
                  placeholder="Đến ngày"
                  className="h-9 text-xs w-full"
                />
              </div>
              {activeFilterCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-9 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                  title="Xoá tất cả bộ lọc"
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Danh sách dữ liệu bảng */}
      <Card>
        <CardContent className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-secondary border-b">
                <TableRow>
                  <TableHead className="w-[170px] text-xs font-semibold">
                    Thời gian
                  </TableHead>
                  <TableHead className="w-[200px] text-xs font-semibold">
                    Người thực hiện
                  </TableHead>
                  <TableHead className="w-[120px] text-xs font-semibold">
                    Hành động
                  </TableHead>
                  <TableHead className="w-[160px] text-xs font-semibold">
                    Thực thể
                  </TableHead>
                  <TableHead className="w-[220px] text-xs font-semibold">
                    Mã ID thực thể
                  </TableHead>
                  <TableHead className="w-[130px] text-xs font-semibold">
                    Địa chỉ IP
                  </TableHead>
                  <TableHead className="w-[100px] text-xs font-semibold text-right">
                    Chi tiết
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-44 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground text-xs">
                        <RefreshCw className="size-5 animate-spin text-primary" />
                        <span>Đang tải nhật ký kiểm toán...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-44">
                      <EmptyState
                        icon={<FileClock className="size-8 text-subtle-foreground" />}
                        title="Chưa có bản ghi nhật ký nào"
                        description={
                          activeFilterCount > 0
                            ? "Không tìm thấy sự kiện kiểm toán khớp với bộ lọc hiện tại."
                            : "Hệ thống sẽ tự động ghi vết khi có thao tác thêm, sửa hoặc xoá dữ liệu."
                        }
                        action={
                          activeFilterCount > 0 ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleResetFilters}
                              className="text-xs"
                            >
                              Xoá bộ lọc
                            </Button>
                          ) : undefined
                        }
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((item) => (
                    <TableRow
                      key={item.id}
                      className="hover:bg-secondary/60 transition-colors cursor-pointer"
                      onClick={() => {
                        setSelectedLog(item);
                        setIsDetailOpen(true);
                      }}
                    >
                      {/* Thời gian */}
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {new Date(item.createdAt).toLocaleString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </TableCell>

                      {/* Người thực hiện */}
                      <TableCell className="text-xs">
                        {renderActorIdentity(item)}
                      </TableCell>

                      {/* Hành động */}
                      <TableCell className="text-xs">
                        {getActionBadge(item.action)}
                      </TableCell>

                      {/* Thực thể */}
                      <TableCell className="text-xs">
                        {getEntityBadge(item.entityType)}
                      </TableCell>

                      {/* Mã ID thực thể */}
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {item.entityId ? (
                          <span
                            className="bg-secondary px-1.5 py-0.5 rounded text-[11px]"
                            title={item.entityId}
                          >
                            {item.entityId.slice(0, 18)}...
                          </span>
                        ) : (
                          <span className="text-subtle-foreground">—</span>
                        )}
                      </TableCell>

                      {/* IP */}
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Globe className="size-3 text-subtle-foreground shrink-0" />
                          <span>{item.ipAddress || "—"}</span>
                        </div>
                      </TableCell>

                      {/* Thao tác */}
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs gap-1 text-primary hover:text-primary hover:bg-accent"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLog(item);
                            setIsDetailOpen(true);
                          }}
                        >
                          <Eye className="size-3.5" />
                          Xem
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Phân trang & Tổng số */}
          {!isLoading && logs.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-border bg-secondary/40 text-xs text-muted-foreground">
              <div>
                Hiển thị{" "}
                <span className="font-semibold text-foreground">
                  {Math.min((page - 1) * pageSize + 1, totalCount)}
                </span>{" "}
                đến{" "}
                <span className="font-semibold text-foreground">
                  {Math.min(page * pageSize, totalCount)}
                </span>{" "}
                trong tổng số{" "}
                <span className="font-semibold text-foreground">
                  {totalCount}
                </span>{" "}
                sự kiện
              </div>
              <Pagination
                page={page}
                pageCount={totalPages}
                onPageChange={(p) => setPage(p)}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog chi tiết thay đổi */}
      <AdminAuditLogDetailDialog
        log={selectedLog}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
      />
    </div>
  );
}
