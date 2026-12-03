import { useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { Building2, Pencil, Plus, Search, Trash2, X } from "lucide-react";

import type { Organization } from "@/types/auth.types";
import { useAuth } from "@/context/AuthContext";
import { organizationApi } from "@/api/organizationApi";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toaster";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminTableRowSkeleton } from "@/components/common/Skeletons";

interface AdminOrganizationsTabProps {
  organizations: Organization[];
  isLoading?: boolean;
  onRefresh: () => void;
}

export function AdminOrganizationsTab({
  organizations,
  isLoading = false,
  onRefresh,
}: AdminOrganizationsTabProps) {
  const { user } = useAuth();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<Organization | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bộ lọc danh sách đơn vị
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const filteredOrganizations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return organizations.filter((org) => {
      if (filterStatus === "ACTIVE" && !org.isActive) return false;
      if (filterStatus === "INACTIVE" && org.isActive) return false;
      if (q) {
        const hay = `${org.code} ${org.name} ${org.description || ""} ${org.parentName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [organizations, searchTerm, filterStatus]);

  const hasActiveFilters = Boolean(searchTerm.trim() || filterStatus !== "ALL");

  const resetFilters = () => {
    setSearchTerm("");
    setFilterStatus("ALL");
  };

  const [parentOrg, setParentOrg] = useState<Organization | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const openCreateModal = () => {
    setEditingOrg(null);
    const defaultParent =
      organizations.find((o) => o.id === user?.organizationId) ||
      organizations[0] ||
      null;
    setParentOrg(defaultParent);
    setCode("");
    setName("");
    setDescription("");
    setIsActive(true);
    setIsFormOpen(true);
  };

  const openEditModal = (org: Organization) => {
    setEditingOrg(org);
    setParentOrg(
      org.parentId
        ? organizations.find((o) => o.id === org.parentId) || null
        : null,
    );
    setCode(org.code);
    setName(org.name);
    setDescription(org.description || "");
    setIsActive(org.isActive);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingOrg) {
        await organizationApi.update(editingOrg.id, {
          id: editingOrg.id,
          parentId: parentOrg ? parentOrg.id : null,
          code,
          name,
          description: description || null,
          isActive,
        });
      } else {
        await organizationApi.create({
          parentId: parentOrg ? parentOrg.id : null,
          code,
          name,
          description: description || null,
        });
      }
      setIsFormOpen(false);
      onRefresh();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const resData = err.response?.data;
        const msg =
          resData?.message ||
          resData?.detail ||
          resData?.title ||
          "Không thể lưu đơn vị. Vui lòng kiểm tra lại.";
        toast.error(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (org: Organization) => {
    setDeletingOrg(org);
  };

  const handleConfirmDelete = async () => {
    if (!deletingOrg) return;
    try {
      await toast.promise(organizationApi.remove(deletingOrg.id), {
        loading: "Đang xóa đơn vị...",
        success: "Đã xóa đơn vị.",
        error: (err) =>
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
              err.response?.data?.detail ||
              "Không thể xóa đơn vị (đang có đơn vị con hoặc dữ liệu ràng buộc)."
            : "Lỗi kết nối máy chủ.",
      });
      setDeletingOrg(null);
      onRefresh();
    } catch {
      // Handled
    }
  };

  return (
    <div className="space-y-4">
      {/* Card Bộ lọc dữ liệu & Nút thêm đơn vị mới */}
      <Card className="border-border bg-card shadow-sm">
        <CardContent className="p-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm theo mã đơn vị, tên đơn vị, đơn vị cấp trên..."
                className="pl-9 h-9 text-xs sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-44 h-9 text-xs">
                  <SelectValue placeholder="Tất cả trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                  <SelectItem value="ACTIVE">Đang hoạt động</SelectItem>
                  <SelectItem value="INACTIVE">Ngừng hoạt động</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-9 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0 cursor-pointer"
                  title="Xóa tất cả bộ lọc"
                >
                  <X className="size-4" />
                </Button>
              )}

              <Button
                size="sm"
                onClick={openCreateModal}
                className="h-9 gap-1.5 shrink-0"
              >
                <Plus className="size-4" />
                Thêm Đơn vị con
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bảng danh sách đơn vị nằm độc lập bên ngoài Card */}
      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-secondary">
              <TableRow>
                <TableHead>Mã đơn vị</TableHead>
                <TableHead>Tên đơn vị Đoàn - Hội</TableHead>
                <TableHead>Đơn vị cấp trên</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <AdminTableRowSkeleton columns={5} rows={4} />
              ) : filteredOrganizations.length > 0 ? (
                filteredOrganizations.map((org) => (
                  <TableRow key={org.id}>
                    <TableCell className="font-mono text-xs font-semibold text-primary">
                      {org.code}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-foreground">
                        {org.name}
                      </div>
                      {org.description && (
                        <div className="text-xs text-muted-foreground truncate max-w-64">
                          {org.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {org.parentName || "Cấp cao nhất (Root)"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={org.isActive ? "success" : "secondary"}
                        dot
                      >
                        {org.isActive ? "Đang hoạt động" : "Ngừng hoạt động"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          onClick={() => openEditModal(org)}
                          title="Chỉnh sửa đơn vị"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          onClick={() => handleDelete(org)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          title="Xóa đơn vị"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="p-0">
                    <EmptyState
                      icon={<Building2 />}
                      title={
                        hasActiveFilters
                          ? "Không tìm thấy đơn vị phù hợp"
                          : "Chưa có đơn vị nào"
                      }
                      description={
                        hasActiveFilters
                          ? "Hãy thử thay đổi từ khóa hoặc xóa bộ lọc hiện tại."
                          : "Thêm đơn vị Đoàn - Hội trực thuộc để xây dựng cây cơ cấu tổ chức."
                      }
                      action={
                        hasActiveFilters ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={resetFilters}
                          >
                            Xóa bộ lọc
                          </Button>
                        ) : (
                          <Button size="sm" onClick={openCreateModal} className="gap-1.5">
                            <Plus className="size-4" />
                            Thêm Đơn vị con
                          </Button>
                        )
                      }
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingOrg
                ? "Cập nhật Đơn vị Đoàn - Hội"
                : "Thêm Đơn vị Đoàn - Hội mới"}
            </DialogTitle>
            <DialogDescription>
              Thiết lập mã định danh, tên gọi và đơn vị cấp trên trong cây tổ
              chức.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Đơn vị cấp trên</Label>
              <Combobox<Organization>
                items={organizations.filter((o) => o.id !== editingOrg?.id)}
                value={parentOrg}
                onValueChange={(org) => setParentOrg(org)}
                itemToStringValue={(org) => String(org.id)}
                itemToStringLabel={(org) => org.name}
              >
                <ComboboxInput
                  placeholder="Chọn đơn vị cấp trên..."
                  className="w-full"
                  showClear={Boolean(parentOrg)}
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

            <div className="space-y-1.5">
              <Label>Mã đơn vị (Code)</Label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VD: CHI_DOAN_CNTT_23A"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Tên đơn vị</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Chi đoàn ĐH CNTT 23A"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Mô tả</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả chức năng, nhiệm vụ của đơn vị..."
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Đang lưu..." : "Lưu đơn vị"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Hộp thoại xác nhận xóa chuẩn AlertDialog của dthu-kit */}
      <ConfirmDialog
        open={Boolean(deletingOrg)}
        onOpenChange={(open) => !open && setDeletingOrg(null)}
        title="Xác nhận xóa đơn vị?"
        description={
          deletingOrg
            ? `Bạn có chắc muốn xóa đơn vị "${deletingOrg.name}"? Hành động này sẽ xóa dữ liệu đơn vị khỏi cây tổ chức và không thể hoàn tác.`
            : undefined
        }
        confirmLabel="Xóa đơn vị"
        cancelLabel="Hủy"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
