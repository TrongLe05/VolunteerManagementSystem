import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import type { Organization } from "@/types/auth.types";
import type { VolunteerProfile } from "@/types/volunteer.types";
import { volunteerApi } from "@/api/volunteerApi";
import { AdminVolunteerFormDialog } from "@/components/admin/AdminVolunteerFormDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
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
import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
import { toast } from "@/components/ui/toaster";
import { AdminTableRowSkeleton } from "@/components/common/Skeletons";

interface AdminVolunteersTabProps {
  organizations: Organization[];
  onCountChanged?: (count: number) => void;
}

export function AdminVolunteersTab({
  organizations,
  onCountChanged,
}: AdminVolunteersTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [volunteers, setVolunteers] = useState<VolunteerProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isImporting, setIsImporting] = useState(false);

  // CRUD Dialog states
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingVolunteer, setEditingVolunteer] =
    useState<VolunteerProfile | null>(null);
  const [deletingVolunteer, setDeletingVolunteer] =
    useState<VolunteerProfile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const selectedOrgObj = useMemo(
    () => organizations.find((o) => o.id === selectedOrgId) ?? null,
    [organizations, selectedOrgId],
  );

  const fetchVolunteers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await volunteerApi.getAll({
        searchTerm: searchTerm.trim() || undefined,
        organizationId: selectedOrgId || undefined,
        pageNumber,
        pageSize: 12,
      });
      setVolunteers(res.items || []);
      setTotalPages(res.totalPages || 1);
      onCountChanged?.(res.totalCount || 0);
    } catch {
      setVolunteers([]);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, selectedOrgId, pageNumber, onCountChanged]);

  useEffect(() => {
    fetchVolunteers();
  }, [fetchVolunteers]);

  useDashboardRealtime({
    onVolunteerChanged: fetchVolunteers,
    onOrganizationChanged: fetchVolunteers,
  });

  const handleDownloadTemplate = () => {
    const headers = [
      "Email",
      "Họ và tên",
      "MSSV",
      "Lớp",
      "Giới tính",
      "Ngày sinh",
      "Số điện thoại",
    ];
    const sampleRows = [
      ["an.nguyen@dthu.edu.vn", "Nguyễn Văn An", "22115053122101", "ĐH CNTT 22A", "Nam", "15/08/2004", "0912345678"],
      ["bich.tran@dthu.edu.vn", "Trần Thị Bích", "22115053122102", "ĐH CNTT 22A", "Nữ", "20/11/2004", "0987654321"],
      ["long.le@dthu.edu.vn", "Lê Hoàng Long", "", "Tình nguyện viên tự do", "Nam", "05/03/2004", "0901234567"],
    ];

    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...sampleRows.map((r) => r.map((c) => `"${c}"`).join(","))].join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "Mau_Danh_Sach_Tinh_Nguyen_Vien.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    const targetOrgId = selectedOrgId || organizations[0]?.id;
    if (!targetOrgId) {
      toast.warning("Vui lòng chọn đơn vị Đoàn trước khi Import Excel.");
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const targetOrgId = selectedOrgId || organizations[0]?.id;
    if (!targetOrgId) return;

    setIsImporting(true);
    try {
      await toast.promise(volunteerApi.importExcel(file, targetOrgId), {
        loading: "Đang đọc và import danh sách Tình nguyện viên từ Excel...",
        success: "Import danh sách Tình nguyện viên thành công!",
        error: (err) =>
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
              err.response?.data?.detail ||
              "Không thể import file Excel. Vui lòng kiểm tra định dạng cột."
            : "Lỗi kết nối máy chủ.",
      });
      fetchVolunteers();
    } catch {
      // Handled
    } finally {
      setIsImporting(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingVolunteer(null);
    setFormDialogOpen(true);
  };

  const handleOpenEdit = (vol: VolunteerProfile) => {
    setEditingVolunteer(vol);
    setFormDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingVolunteer || isDeleting) return;
    setIsDeleting(true);
    try {
      const res = await volunteerApi.delete(deletingVolunteer.id);
      toast.success(res.message || "Đã xóa hồ sơ tình nguyện viên.");
      setDeletingVolunteer(null);
      fetchVolunteers();
    } catch (err: unknown) {
      let msg = "Không thể xóa hồ sơ tình nguyện viên.";
      if (axios.isAxiosError(err)) {
        const data = err.response?.data;
        msg = data?.message || data?.detail || data?.title || msg;
      }
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-border bg-card shadow-sm">
        <CardContent className="p-3.5">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Input
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPageNumber(1);
                }}
                placeholder="Tìm theo Họ tên, Email, MSSV, Mã TNV..."
                className="h-9"
              />

              <Combobox<Organization>
                items={organizations}
                value={selectedOrgObj}
                onValueChange={(org) => {
                  setSelectedOrgId(org ? org.id : "");
                  setPageNumber(1);
                }}
                itemToStringValue={(org) => String(org.id)}
                itemToStringLabel={(org) => org.name}
              >
                <ComboboxInput
                  placeholder="Lọc theo Đơn vị Đoàn - Hội (đích khi Import)"
                  className="w-full"
                  showClear={Boolean(selectedOrgId)}
                />
                <ComboboxContent>
                  <ComboboxEmpty>Không tìm thấy đơn vị.</ComboboxEmpty>
                  <ComboboxList>
                    {(org: Organization) => (
                      <ComboboxItem key={org.id} value={org}>
                        {org.name}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                size="sm"
                onClick={handleOpenCreate}
                className="h-9 gap-1.5"
              >
                <Plus className="size-4" />
                Thêm TNV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadTemplate}
                className="h-9 gap-1.5"
              >
                <Download className="size-4" />
                Tải file mẫu
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                disabled={isImporting}
                onClick={handleImportClick}
                className="h-9 gap-1.5"
              >
                <FileSpreadsheet className="size-4" />
                {isImporting ? "Đang Import..." : "Import Excel"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bảng danh sách tình nguyện viên nằm độc lập bên ngoài Card */}
      {!isLoading && volunteers.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <EmptyState
            title="Chưa có tình nguyện viên nào"
            description="Không tìm thấy hồ sơ phù hợp với bộ lọc tìm kiếm. Bạn có thể Import danh sách sinh viên từ file Excel."
            action={
              <Button onClick={handleImportClick} size="sm">
                <FileSpreadsheet className="size-4 mr-1.5" />
                Import file Excel ngay
              </Button>
            }
          />
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-secondary">
                <TableRow>
                  <TableHead>Mã TNV</TableHead>
                  <TableHead>Họ và tên / Email</TableHead>
                  <TableHead>MSSV / Lớp</TableHead>
                  <TableHead>Đơn vị Đoàn - Hội</TableHead>
                  <TableHead>Liên kết TK</TableHead>
                  <TableHead>Xác thực (NĐ13)</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <AdminTableRowSkeleton columns={7} rows={5} />
                ) : (
                  volunteers.map((vol) => (
                    <TableRow
                      key={vol.id}
                      className={vol.isActive === false ? "opacity-60" : ""}
                    >
                      <TableCell className="font-mono text-xs font-semibold text-primary">
                        <div>{vol.volunteerCode}</div>
                        {vol.isActive === false && (
                          <Badge variant="destructive" className="mt-1 text-[10px]">
                            Đã khóa
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        <div>{vol.fullName}</div>
                        {vol.email && (
                          <div className="text-xs font-normal text-muted-foreground">
                            {vol.email}
                          </div>
                        )}
                        {vol.phone && (
                          <div className="text-[11px] font-normal text-muted-foreground">
                            {vol.phone}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-foreground">
                          {vol.studentCode || (
                            <span className="text-muted-foreground font-normal italic">
                              Không có MSSV
                            </span>
                          )}
                        </div>
                        <div className="text-muted-foreground">
                          {vol.className || "—"}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs max-w-48 truncate">
                        {vol.organizationName}
                      </TableCell>
                      <TableCell>
                        {vol.userId ? (
                          <Badge variant="success">Đã liên kết</Badge>
                        ) : (
                          <Badge variant="warning">Chờ đăng ký</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {vol.consentFaceAuth ? (
                          <Badge variant="success" className="gap-1">
                            <ShieldCheck className="size-3" />
                            Đã đồng ý NĐ13
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="gap-1 text-muted-foreground"
                          >
                            <ShieldAlert className="size-3" />
                            Chưa đồng ý
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Chỉnh sửa hồ sơ"
                            onClick={() => handleOpenEdit(vol)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            title="Xóa / Khóa hồ sơ"
                            onClick={() => setDeletingVolunteer(vol)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center border-t border-border p-4">
              <Pagination
                page={pageNumber}
                pageCount={totalPages}
                onPageChange={(p) => setPageNumber(p)}
              />
            </div>
          )}
        </div>
      )}

      {/* Dialog Thêm / Sửa hồ sơ TNV */}
      <AdminVolunteerFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        organizations={organizations}
        defaultOrganizationId={selectedOrgId || organizations[0]?.id}
        volunteer={editingVolunteer}
        onSaved={fetchVolunteers}
      />

      {/* AlertDialog Xác nhận xóa hồ sơ TNV */}
      <AlertDialog
        open={Boolean(deletingVolunteer)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeletingVolunteer(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa hồ sơ tình nguyện viên?</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn đang thao tác trên hồ sơ{" "}
              <strong className="text-foreground">
                {deletingVolunteer?.fullName}
              </strong>{" "}
              ({deletingVolunteer?.volunteerCode}). Nếu hồ sơ chưa liên kết tài
              khoản và chưa có lịch sử hoạt động sẽ bị xóa vĩnh viễn; ngược lại
              hệ thống sẽ chuyển sang trạng thái <strong>Ngưng hoạt động</strong>{" "}
              để bảo toàn dữ liệu ngày công.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Đang xử lý..." : "Xác nhận"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
