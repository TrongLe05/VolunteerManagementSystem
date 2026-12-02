import { useMemo, useState } from "react";
import {
  Bot,
  Calendar,
  Check,
  Copy,
  FileCode,
  Globe,
  Layers,
  Table as TableIcon,
  User,
  UserX,
} from "lucide-react";

import type { AuditLogItem } from "@/types/auditLog.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface AdminAuditLogDetailDialogProps {
  log: AuditLogItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AdminAuditLogDetailDialog({
  log,
  open,
  onOpenChange,
}: AdminAuditLogDetailDialogProps) {
  const [activeTab, setActiveTab] = useState<"diff" | "json">("diff");
  const [copied, setCopied] = useState(false);

  // Parse JSON an toàn
  const oldParsed = useMemo<Record<string, unknown> | null>(() => {
    if (!log?.oldValues) return null;
    try {
      return JSON.parse(log.oldValues);
    } catch {
      return null;
    }
  }, [log?.oldValues]);

  const newParsed = useMemo<Record<string, unknown> | null>(() => {
    if (!log?.newValues) return null;
    try {
      return JSON.parse(log.newValues);
    } catch {
      return null;
    }
  }, [log?.newValues]);

  // Danh sách các key thay đổi (cho trường hợp UPDATE)
  const diffKeys = useMemo<string[]>(() => {
    const keys = new Set<string>();
    if (oldParsed) Object.keys(oldParsed).forEach((k) => keys.add(k));
    if (newParsed) Object.keys(newParsed).forEach((k) => keys.add(k));
    return Array.from(keys);
  }, [oldParsed, newParsed]);

  const resolvedActorType = log
    ? log.actorType ||
      (log.userId || log.userEmail
        ? "USER"
        : log.ipAddress
          ? "ANONYMOUS"
          : "SYSTEM")
    : "SYSTEM";

  const handleCopyJson = () => {
    if (!log) return;
    const payload = {
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      actorType: resolvedActorType,
      userEmail: log.userEmail,
      ipAddress: log.ipAddress,
      createdAt: log.createdAt,
      oldValues: oldParsed,
      newValues: newParsed,
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatValue = (val: unknown): string => {
    if (val === null || val === undefined) return "—";
    if (typeof val === "boolean") return val ? "true (Có)" : "false (Không)";
    if (typeof val === "object") return JSON.stringify(val);
    return String(val);
  };

  const getActionBadge = (action: string) => {
    switch (action?.toUpperCase()) {
      case "CREATE":
        return <Badge variant="success">TẠO MỚI (CREATE)</Badge>;
      case "UPDATE":
        return <Badge variant="info">CẬP NHẬT (UPDATE)</Badge>;
      case "DELETE":
        return <Badge variant="destructive">XOÁ (DELETE)</Badge>;
      case "LOGIN":
        return <Badge variant="violet">ĐĂNG NHẬP (LOGIN)</Badge>;
      default:
        return <Badge variant="outline">{action}</Badge>;
    }
  };

  if (!log) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-5 pb-4 border-b border-border bg-secondary/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <DialogTitle className="font-semibold text-lg text-foreground">
                Chi tiết sự kiện kiểm toán
              </DialogTitle>
              {getActionBadge(log.action)}
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant={activeTab === "diff" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={() => setActiveTab("diff")}
              >
                <TableIcon className="size-3.5" />
                Bảng so sánh
              </Button>
              <Button
                variant={activeTab === "json" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={() => setActiveTab("json")}
              >
                <FileCode className="size-3.5" />
                JSON thô
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs ml-1"
                onClick={handleCopyJson}
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-success" />
                    <span className="text-success">Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Sao chép
                  </>
                )}
              </Button>
            </div>
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Mã định danh nhật ký:{" "}
            <code className="text-foreground font-mono bg-secondary px-1 py-0.5 rounded">
              {log.id}
            </code>
          </DialogDescription>
        </DialogHeader>

        {/* Thông tin Meta */}
        <div className="p-5 border-b border-border bg-card grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="flex flex-col gap-1">
            <span className="text-subtle-foreground flex items-center gap-1 font-medium">
              <Layers className="size-3.5" /> Thực thể
            </span>
            <span className="font-semibold text-foreground">
              {log.entityType}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-subtle-foreground flex items-center gap-1 font-medium">
              <User className="size-3.5" /> Người thực hiện
            </span>
            {resolvedActorType === "USER" && log.userEmail ? (
              <span
                className="font-semibold text-foreground truncate"
                title={log.userEmail}
              >
                {log.userEmail}
              </span>
            ) : resolvedActorType === "ANONYMOUS" ? (
              <span
                className="inline-flex items-center gap-1 font-semibold text-warning"
                title="Yêu cầu HTTP chưa đăng nhập (Anonymous)"
              >
                <UserX className="size-3.5 text-warning" />
                Anonymous
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 font-semibold text-primary"
                title="Tác vụ tự động của hệ thống (Background Worker / System)"
              >
                <Bot className="size-3.5 text-primary" />
                Hệ thống
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-subtle-foreground flex items-center gap-1 font-medium">
              <Globe className="size-3.5" /> Địa chỉ IP
            </span>
            <span className="font-semibold font-mono text-foreground">
              {log.ipAddress || "—"}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-subtle-foreground flex items-center gap-1 font-medium">
              <Calendar className="size-3.5" /> Thời gian
            </span>
            <span className="font-semibold text-foreground">
              {new Date(log.createdAt).toLocaleString("vi-VN")}
            </span>
          </div>

          {log.entityId && (
            <div className="col-span-2 sm:col-span-4 pt-1 flex items-center gap-2 text-muted-foreground">
              <span className="text-subtle-foreground">Entity ID:</span>
              <code className="font-mono bg-secondary px-1.5 py-0.5 rounded text-[11px] text-foreground">
                {log.entityId}
              </code>
            </div>
          )}
        </div>

        {/* Nội dung thay đổi (Body) */}
        <div className="flex-1 overflow-y-auto p-5 bg-frame">
          {activeTab === "diff" ? (
            <div className="border border-border rounded-lg bg-card overflow-hidden shadow-sm">
              <table className="w-full text-xs text-left">
                <thead className="bg-secondary border-b border-border text-muted-foreground font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 w-1/4">Thuộc tính (Trường)</th>
                    <th className="py-2.5 px-3 w-[37.5%]">
                      {log.action === "CREATE"
                        ? "Dữ liệu ban đầu"
                        : "Giá trị trước khi sửa (Cũ)"}
                    </th>
                    <th className="py-2.5 px-3 w-[37.5%]">
                      {log.action === "DELETE"
                        ? "Trạng thái sau xoá"
                        : "Giá trị sau khi sửa (Mới)"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {diffKeys.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-8 text-center text-subtle-foreground italic"
                      >
                        Không có chi tiết trường thay đổi cụ thể
                      </td>
                    </tr>
                  ) : (
                    diffKeys.map((key) => {
                      const oldVal = oldParsed ? oldParsed[key] : undefined;
                      const newVal = newParsed ? newParsed[key] : undefined;
                      const isChanged = oldVal !== newVal;

                      return (
                        <tr
                          key={key}
                          className={
                            isChanged
                              ? "bg-warning/5 hover:bg-warning/10"
                              : "hover:bg-secondary/50"
                          }
                        >
                          <td className="py-2 px-3 font-medium text-foreground font-mono">
                            {key}
                          </td>
                          <td className="py-2 px-3 text-muted-foreground font-mono break-all">
                            {oldVal !== undefined ? (
                              <span
                                className={
                                  isChanged && log.action === "UPDATE"
                                    ? "text-destructive line-through bg-destructive/10 px-1 py-0.5 rounded"
                                    : ""
                                }
                              >
                                {formatValue(oldVal)}
                              </span>
                            ) : (
                              <span className="text-subtle-foreground">—</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-foreground font-mono break-all">
                            {newVal !== undefined ? (
                              <span
                                className={
                                  isChanged && log.action === "UPDATE"
                                    ? "text-success font-semibold bg-success/10 px-1 py-0.5 rounded"
                                    : ""
                                }
                              >
                                {formatValue(newVal)}
                              </span>
                            ) : log.action === "DELETE" ? (
                              <span className="text-destructive italic">
                                [Đã xoá]
                              </span>
                            ) : (
                              <span className="text-subtle-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-foreground">
                  Old Values (JSON)
                </span>
                <pre className="p-3 bg-navy-900 text-sidebar-foreground rounded-lg text-xs font-mono overflow-x-auto max-h-[350px]">
                  {log.oldValues
                    ? JSON.stringify(oldParsed, null, 2)
                    : "null"}
                </pre>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-foreground">
                  New Values (JSON)
                </span>
                <pre className="p-3 bg-navy-900 text-sidebar-foreground rounded-lg text-xs font-mono overflow-x-auto max-h-[350px]">
                  {log.newValues
                    ? JSON.stringify(newParsed, null, 2)
                    : "null"}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="p-3.5 px-5 border-t border-border bg-secondary flex items-center justify-end">
          <Button
            variant="default"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
