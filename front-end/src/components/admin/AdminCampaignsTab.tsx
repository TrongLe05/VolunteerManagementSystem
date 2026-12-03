import { useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { format } from "date-fns";
import { Flag, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";

import type { Organization } from "@/types/auth.types";
import type { Campaign } from "@/types/volunteer.types";
import { useAuth } from "@/context/AuthContext";
import { campaignApi } from "@/api/campaignApi";
import { getActivityStatusConfig } from "@/lib/activity-helpers";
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

interface AdminCampaignsTabProps {
  campaigns: Campaign[];
  organizations: Organization[];
  onRefresh: () => void;
  isLoading?: boolean;
}

interface StatusOption {
  value: string;
  label: string;
}

const CAMPAIGN_STATUS_LIST: StatusOption[] = [
  { value: "DRAFT", label: "Bản nháp (DRAFT)" },
  { value: "UPCOMING", label: "Sắp diễn ra (UPCOMING)" },
  { value: "ONGOING", label: "Đang diễn ra (ONGOING)" },
  { value: "COMPLETED", label: "Đã kết thúc (COMPLETED)" },
  { value: "CANCELLED", label: "Đã hủy (CANCELLED)" },
];

const inferCampaignStatus = (
  start: string,
  end: string,
  currentStatus: string,
) => {
  if (currentStatus === "DRAFT" || currentStatus === "CANCELLED")
    return currentStatus;
  if (!start || !end) return currentStatus;
  const today = format(new Date(), "yyyy-MM-dd");
  if (end < today) return "COMPLETED";
  if (start <= today) return "ONGOING";
  return "UPCOMING";
};

export function AdminCampaignsTab({
  campaigns,
  organizations,
  onRefresh,
  isLoading = false,
}: AdminCampaignsTabProps) {
  const { user } = useAuth();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [deletingCampaign, setDeletingCampaign] = useState<Campaign | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bộ lọc danh sách chiến dịch
  const [searchTerm, setSearchTerm] = useState("");
  const [filterOrgId, setFilterOrgId] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const filteredCampaigns = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return campaigns.filter((camp) => {
      if (filterOrgId !== "ALL" && camp.organizationId !== filterOrgId) {
        return false;
      }
      if (
        filterStatus !== "ALL" &&
        camp.status?.toUpperCase() !== filterStatus
      ) {
        return false;
      }
      if (q) {
        const hay = `${camp.name} ${camp.description || ""} ${camp.organizationName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [campaigns, searchTerm, filterOrgId, filterStatus]);

  const hasActiveFilters = Boolean(
    searchTerm.trim() || filterOrgId !== "ALL" || filterStatus !== "ALL",
  );

  const resetFilters = () => {
    setSearchTerm("");
    setFilterOrgId("ALL");
    setFilterStatus("ALL");
  };

  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<StatusOption>(
    CAMPAIGN_STATUS_LIST[1],
  );

  const openCreateModal = () => {
    setEditingCampaign(null);
    const defaultOrg =
      organizations.find((o) => o.id === user?.organizationId) ||
      organizations[0] ||
      null;
    setSelectedOrg(defaultOrg);
    setName("");
    setDescription("");
    const today = format(new Date(), "yyyy-MM-dd");
    setStartDate(today);
    setEndDate(today);
    setSelectedStatus(CAMPAIGN_STATUS_LIST[1]);
    setIsFormOpen(true);
  };

  const openEditModal = (camp: Campaign) => {
    setEditingCampaign(camp);
    setSelectedOrg(
      organizations.find((o) => o.id === camp.organizationId) || null,
    );
    setName(camp.name);
    setDescription(camp.description || "");
    setStartDate(camp.startDate);
    setEndDate(camp.endDate);
    setSelectedStatus(
      CAMPAIGN_STATUS_LIST.find((s) => s.value === camp.status) ||
        CAMPAIGN_STATUS_LIST[1],
    );
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCampaign && !selectedOrg) {
      toast.error("Vui lòng chọn đơn vị tổ chức chiến dịch.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCampaign) {
        await toast.promise(
          campaignApi.update(editingCampaign.id, {
            id: editingCampaign.id,
            name,
            description: description || null,
            startDate,
            endDate,
            status: selectedStatus.value,
          }),
          {
            loading: "Đang cập nhật chiến dịch...",
            success: "Cập nhật chiến dịch thành công!",
            error: (err) =>
              axios.isAxiosError(err)
                ? err.response?.data?.message ||
                  err.response?.data?.detail ||
                  "Không thể cập nhật chiến dịch."
                : "Lỗi kết nối máy chủ.",
          },
        );
      } else {
        await toast.promise(
          campaignApi.create({
            organizationId: selectedOrg!.id,
            name,
            description: description || null,
            startDate,
            endDate,
          }),
          {
            loading: "Đang tạo chiến dịch...",
            success: "Tạo chiến dịch mới thành công!",
            error: (err) =>
              axios.isAxiosError(err)
                ? err.response?.data?.message ||
                  err.response?.data?.detail ||
                  "Không thể tạo chiến dịch."
                : "Lỗi kết nối máy chủ.",
          },
        );
      }

      setIsFormOpen(false);
      onRefresh();
    } catch {
      // Handled
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (camp: Campaign) => {
    setDeletingCampaign(camp);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCampaign) return;
    try {
      await toast.promise(campaignApi.remove(deletingCampaign.id), {
        loading: "Đang xóa chiến dịch...",
        success: "Đã xóa chiến dịch.",
        error: (err) =>
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
              err.response?.data?.detail ||
              "Chỉ có thể xóa chiến dịch đang ở trạng thái DRAFT."
            : "Lỗi kết nối máy chủ.",
      });
      setDeletingCampaign(null);
      onRefresh();
    } catch {
      // Handled
    }
  };

  const handleStartDateChange = (d: Date | undefined) => {
    const nextDate = d ? format(d, "yyyy-MM-dd") : "";
    setStartDate(nextDate);

    if (editingCampaign) {
      const nextStatusValue = inferCampaignStatus(
        nextDate,
        endDate,
        selectedStatus.value,
      );
      const matched = CAMPAIGN_STATUS_LIST.find(
        (s) => s.value === nextStatusValue,
      );
      if (matched) setSelectedStatus(matched);
    }
  };

  const handleEndDateChange = (d: Date | undefined) => {
    const nextDate = d ? format(d, "yyyy-MM-dd") : "";
    setEndDate(nextDate);

    if (editingCampaign) {
      const nextStatusValue = inferCampaignStatus(
        nextDate,
        endDate,
        selectedStatus.value,
      );
      const matched = CAMPAIGN_STATUS_LIST.find(
        (s) => s.value === nextStatusValue,
      );
      if (matched) setSelectedStatus(matched);
    }
  };

  return (
    <div className="space-y-4">
      {/* Card Bộ lọc dữ liệu & Nút tạo chiến dịch mới */}
      <Card className="border-border bg-card shadow-sm">
        <CardContent className="p-3.5">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm tên chiến dịch, mô tả, đơn vị..."
                className="pl-9 h-9 text-xs sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={filterOrgId} onValueChange={setFilterOrgId}>
                <SelectTrigger className="w-full sm:w-52 h-9 text-xs">
                  <SelectValue placeholder="Tất cả đơn vị" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả đơn vị</SelectItem>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-44 h-9 text-xs">
                  <SelectValue placeholder="Tất cả trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                  <SelectItem value="DRAFT">Bản nháp</SelectItem>
                  <SelectItem value="UPCOMING">Sắp diễn ra</SelectItem>
                  <SelectItem value="ONGOING">Đang diễn ra</SelectItem>
                  <SelectItem value="COMPLETED">Đã hoàn thành</SelectItem>
                  <SelectItem value="CANCELLED">Đã hủy</SelectItem>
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
                className="h-9 gap-1.5 shrink-0 sm:ml-auto"
              >
                <Plus className="size-4" />
                Tạo Chiến dịch mới
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bảng danh sách chiến dịch nằm độc lập bên ngoài Card */}
      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-secondary">
              <TableRow>
                <TableHead>Tên chiến dịch</TableHead>
                <TableHead>Đơn vị tổ chức</TableHead>
                <TableHead>Thời gian</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <AdminTableRowSkeleton columns={5} />
              ) : filteredCampaigns.length > 0 ? (
                filteredCampaigns.map((camp) => {
                  const statusCfg = getActivityStatusConfig(camp.status);
                  return (
                    <TableRow key={camp.id}>
                      <TableCell className="max-w-64">
                        <div className="font-semibold text-foreground truncate">
                          {camp.name}
                        </div>
                        {camp.description && (
                          <div className="text-xs text-muted-foreground truncate">
                            {camp.description}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {camp.organizationName}
                      </TableCell>
                      <TableCell className="text-xs">
                        {camp.startDate} → {camp.endDate}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={statusCfg.className}
                        >
                          {statusCfg.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="icon-xs"
                            variant="ghost"
                            onClick={() => openEditModal(camp)}
                            title="Chỉnh sửa chiến dịch"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            size="icon-xs"
                            variant="ghost"
                            onClick={() => handleDelete(camp)}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            title="Xóa chiến dịch"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="p-0">
                    <EmptyState
                      icon={<Flag />}
                      title={
                        hasActiveFilters
                          ? "Không tìm thấy chiến dịch phù hợp"
                          : "Chưa có chiến dịch nào"
                      }
                      description={
                        hasActiveFilters
                          ? "Hãy thử thay đổi từ khóa hoặc xóa bộ lọc hiện tại."
                          : "Tạo chiến dịch tình nguyện mới để bắt đầu tổ chức các hoạt động cho đơn vị."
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
                            Tạo Chiến dịch mới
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
              {editingCampaign
                ? "Cập nhật Chiến dịch"
                : "Tạo Chiến dịch Tình nguyện mới"}
            </DialogTitle>
            <DialogDescription>
              Chiến dịch mới tạo sẽ ở trạng thái DRAFT, bạn có thể chuyển sang
              UPCOMING hoặc ONGOING để công bố lên Bảng tin.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {!editingCampaign && (
              <div className="space-y-1.5">
                <Label>Đơn vị Đoàn - Hội tổ chức</Label>
                <Combobox<Organization>
                  items={organizations}
                  value={selectedOrg}
                  onValueChange={(org) => setSelectedOrg(org)}
                  itemToStringValue={(org) => String(org.id)}
                  itemToStringLabel={(org) => org.name}
                >
                  <ComboboxInput
                    placeholder="Chọn đơn vị..."
                    className="w-full"
                  />
                  <ComboboxContent>
                    <ComboboxEmpty>Không có đơn vị nào.</ComboboxEmpty>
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
            )}

            <div className="space-y-1.5">
              <Label>Tên chiến dịch</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Chiến dịch Mùa Hè Xanh 2026"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Mô tả chiến dịch</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mục tiêu, ý nghĩa và phạm vi triển khai chiến dịch..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Ngày bắt đầu</Label>
                <DatePicker
                  value={startDate ? new Date(startDate) : undefined}
                  onChange={handleStartDateChange}
                  placeholder="Chọn ngày bắt đầu..."
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ngày kết thúc</Label>
                <DatePicker
                  value={endDate ? new Date(endDate) : undefined}
                  onChange={handleEndDateChange}
                  placeholder="Chọn ngày kết thúc..."
                />
              </div>
            </div>

            {editingCampaign && (
              <div className="space-y-1.5">
                <Label>Trạng thái chiến dịch</Label>
                <Combobox<StatusOption>
                  items={CAMPAIGN_STATUS_LIST}
                  value={selectedStatus}
                  onValueChange={(opt) => {
                    if (opt) setSelectedStatus(opt);
                  }}
                  itemToStringValue={(opt) => opt.value}
                  itemToStringLabel={(opt) => opt.label}
                >
                  <ComboboxInput className="w-full" />
                  <ComboboxContent>
                    <ComboboxList>
                      {(opt: StatusOption) => (
                        <ComboboxItem key={opt.value} value={opt}>
                          {opt.label}
                        </ComboboxItem>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>
            )}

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
                {isSubmitting ? "Đang lưu..." : "Lưu chiến dịch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Hộp thoại xác nhận xóa chuẩn AlertDialog của dthu-kit */}
      <ConfirmDialog
        open={Boolean(deletingCampaign)}
        onOpenChange={(open) => !open && setDeletingCampaign(null)}
        title="Xác nhận xóa chiến dịch?"
        description={
          deletingCampaign
            ? `Bạn có chắc muốn xóa chiến dịch "${deletingCampaign.name}"? Hành động này sẽ xóa toàn bộ các thiết lập liên quan và không thể hoàn tác.`
            : undefined
        }
        confirmLabel="Xóa chiến dịch"
        cancelLabel="Hủy"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
