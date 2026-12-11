import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import {
  Building2,
  ChevronsDownUp,
  ChevronsUpDown,
  FolderTree,
  GitBranch,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import type { Organization } from "@/types/auth.types";
import { useAuth } from "@/context/AuthContext";
import { organizationApi } from "@/api/organizationApi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { TreeView, type TreeNode } from "@/components/ui/tree-view";
import { toast } from "@/components/ui/toaster";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/ui/empty-state";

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
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);

  // Bộ lọc danh sách đơn vị
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  // Trạng thái TreeView
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const orgMap = useMemo(
    () => new Map(organizations.map((o) => [o.id, o])),
    [organizations],
  );

  // Lọc đơn vị và giữ nguyên tổ tiên để không gãy cây khi tìm kiếm
  const visibleOrgIds = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const matched = organizations.filter((org) => {
      if (filterStatus === "ACTIVE" && !org.isActive) return false;
      if (filterStatus === "INACTIVE" && org.isActive) return false;
      if (q) {
        const hay =
          `${org.code} ${org.name} ${org.description || ""} ${org.parentName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const ids = new Set<string>();
    for (const org of matched) {
      ids.add(org.id);
      let currParentId = org.parentId;
      while (currParentId && orgMap.has(currParentId) && !ids.has(currParentId)) {
        ids.add(currParentId);
        currParentId = orgMap.get(currParentId)?.parentId ?? null;
      }
    }
    return ids;
  }, [organizations, orgMap, searchTerm, filterStatus]);

  const childrenCountMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const org of organizations) {
      if (org.parentId) {
        counts.set(org.parentId, (counts.get(org.parentId) ?? 0) + 1);
      }
    }
    return counts;
  }, [organizations]);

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

  const openCreateModal = (defaultParent?: Organization | null) => {
    setEditingOrg(null);
    const resolvedParent =
      defaultParent !== undefined
        ? defaultParent
        : organizations.find((o) => o.id === user?.organizationId) ||
          organizations[0] ||
          null;
    setParentOrg(resolvedParent);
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

  const handleToggleStatus = async (org: Organization, nextActive: boolean) => {
    setTogglingStatusId(org.id);
    try {
      await organizationApi.toggleStatus(org.id, nextActive);
      toast.success(
        nextActive
          ? `Đã kích hoạt lại đơn vị "${org.name}".`
          : `Đã ngừng hoạt động đơn vị "${org.name}".`,
      );
      onRefresh();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) &&
        (err.response?.data?.message || err.response?.data?.detail)
          ? err.response.data.message || err.response.data.detail
          : "Không thể thay đổi trạng thái đơn vị.";
      toast.error(msg);
    } finally {
      setTogglingStatusId(null);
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
      if (selectedIds[0] === deletingOrg.id) {
        setSelectedIds([]);
      }
      setDeletingOrg(null);
      onRefresh();
    } catch {
      // Handled
    }
  };

  // Dựng dữ liệu TreeNode[] từ danh sách đơn vị
  const { treeNodes, expandableIds } = useMemo(() => {
    const visibleOrgs = organizations.filter((o) => visibleOrgIds.has(o.id));
    const childrenByParent = new Map<string | null, Organization[]>();

    for (const org of visibleOrgs) {
      const parentKey =
        org.parentId && visibleOrgIds.has(org.parentId) ? org.parentId : null;
      const list = childrenByParent.get(parentKey) ?? [];
      list.push(org);
      childrenByParent.set(parentKey, list);
    }

    const parentIdsWithChildren: string[] = [];

    const buildNode = (org: Organization, isRoot: boolean): TreeNode => {
      const kids = childrenByParent.get(org.id) ?? [];
      if (kids.length > 0) {
        parentIdsWithChildren.push(org.id);
      }

      return {
        id: org.id,
        label: org.name,
        icon: isRoot ? <Building2 /> : <GitBranch />,
        children: kids.length > 0 ? kids.map((k) => buildNode(k, false)) : undefined,
        meta: (
          <div
            className="flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="hidden sm:inline font-mono text-[11px] font-medium text-primary/80">
              {org.code}
            </span>
            <Badge
              variant={org.isActive ? "success" : "secondary"}
              dot
              className="text-[10px] px-1.5 py-0"
            >
              {org.isActive ? "Hoạt động" : "Ngừng"}
            </Badge>
            <div className="flex items-center gap-0.5 ml-1">
              <Button
                size="icon-xs"
                variant="ghost"
                onClick={() => openCreateModal(org)}
                title={`Thêm đơn vị con trực thuộc ${org.name}`}
              >
                <Plus className="size-3.5" />
              </Button>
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
          </div>
        ),
      };
    };

    const roots = childrenByParent.get(null) ?? [];
    return {
      treeNodes: roots.map((r) => buildNode(r, true)),
      expandableIds: parentIdsWithChildren,
    };
  }, [organizations, visibleOrgIds]);

  // Mặc định mở rộng toàn bộ cây khi tải dữ liệu hoặc khi tìm kiếm
  useEffect(() => {
    setExpandedIds(expandableIds);
  }, [expandableIds]);

  // Tự động chọn đơn vị gốc đầu tiên nếu chưa chọn gì
  useEffect(() => {
    if (treeNodes.length > 0 && (!selectedIds[0] || !orgMap.has(selectedIds[0]))) {
      setSelectedIds([treeNodes[0].id]);
    }
  }, [treeNodes, selectedIds, orgMap]);

  const selectedOrg = selectedIds[0] ? orgMap.get(selectedIds[0]) ?? null : null;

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
                onClick={() => openCreateModal()}
                className="h-9 gap-1.5 shrink-0"
              >
                <Plus className="size-4" />
                Thêm Đơn vị con
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cây cơ cấu tổ chức (TreeView dthu-kit) + Panel chi tiết đơn vị */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-8 border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-2 py-3 px-4 border-b border-border">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <FolderTree className="size-4 text-primary" />
              Cây cơ cấu tổ chức Đoàn - Hội
              <Badge variant="secondary" className="text-[11px] font-medium">
                {visibleOrgIds.size} đơn vị
              </Badge>
            </CardTitle>
            {expandableIds.length > 0 && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setExpandedIds(expandableIds)}
                  className="gap-1 text-xs text-muted-foreground"
                >
                  <ChevronsUpDown className="size-3.5" />
                  Mở tất cả
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setExpandedIds([])}
                  className="gap-1 text-xs text-muted-foreground"
                >
                  <ChevronsDownUp className="size-3.5" />
                  Thu gọn
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="p-3">
            {isLoading ? (
              <div className="space-y-2 p-2">
                <Skeleton className="h-9 w-full rounded-md" />
                <Skeleton className="h-9 w-[92%] ml-auto rounded-md" />
                <Skeleton className="h-9 w-[92%] ml-auto rounded-md" />
                <Skeleton className="h-9 w-[84%] ml-auto rounded-md" />
              </div>
            ) : treeNodes.length > 0 ? (
              <TreeView
                aria-label="Cây đơn vị Đoàn - Hội"
                nodes={treeNodes}
                selectionMode="single"
                selected={selectedIds}
                onSelectedChange={setSelectedIds}
                expanded={expandedIds}
                onExpandedChange={setExpandedIds}
                onActivate={(node) => {
                  const org = orgMap.get(node.id);
                  if (org) openEditModal(org);
                }}
              />
            ) : (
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
                    <Button variant="outline" size="sm" onClick={resetFilters}>
                      Xóa bộ lọc
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => openCreateModal()}
                      className="gap-1.5"
                    >
                      <Plus className="size-4" />
                      Thêm Đơn vị con
                    </Button>
                  )
                }
              />
            )}
          </CardContent>
        </Card>

        {/* Panel thông tin chi tiết đơn vị đang chọn */}
        <Card className="lg:col-span-4 border-border bg-card shadow-sm">
          <CardHeader className="py-3 px-4 border-b border-border">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Building2 className="size-4 text-primary" />
              Chi tiết đơn vị
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {selectedOrg ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {selectedOrg.code}
                    </span>
                    <Badge
                      variant={selectedOrg.isActive ? "success" : "secondary"}
                      dot
                    >
                      {selectedOrg.isActive
                        ? "Đang hoạt động"
                        : "Ngừng hoạt động"}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-foreground leading-snug">
                    {selectedOrg.name}
                  </h3>
                </div>

                <Separator />

                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground shrink-0">
                      Đơn vị cấp trên
                    </dt>
                    <dd className="font-medium text-foreground text-right">
                      {selectedOrg.parentName || "Cấp cao nhất (Root)"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground shrink-0">
                      Đơn vị trực thuộc
                    </dt>
                    <dd className="font-medium text-foreground text-right">
                      {childrenCountMap.get(selectedOrg.id) ?? 0} đơn vị con
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <dt className="text-muted-foreground shrink-0">
                      Trạng thái hoạt động
                    </dt>
                    <dd
                      className="flex items-center gap-2"
                      title={
                        !selectedOrg.parentId
                          ? "Đơn vị gốc cao nhất luôn hoạt động, không thể tắt"
                          : undefined
                      }
                    >
                      <Switch
                        id="selected-org-status-switch"
                        checked={selectedOrg.isActive}
                        disabled={
                          !selectedOrg.parentId ||
                          togglingStatusId === selectedOrg.id
                        }
                        onCheckedChange={(checked) =>
                          handleToggleStatus(selectedOrg, checked)
                        }
                      />
                      <Label
                        htmlFor="selected-org-status-switch"
                        className={`text-xs font-medium ${
                          !selectedOrg.parentId
                            ? "text-muted-foreground cursor-not-allowed"
                            : "cursor-pointer"
                        }`}
                      >
                        {!selectedOrg.parentId
                          ? "Luôn hoạt động (Gốc)"
                          : selectedOrg.isActive
                            ? "Kích hoạt"
                            : "Ngừng"}
                      </Label>
                    </dd>
                  </div>
                  <div className="space-y-1 pt-1">
                    <dt className="text-muted-foreground">Mô tả</dt>
                    <dd className="text-foreground leading-relaxed">
                      {selectedOrg.description || (
                        <span className="italic text-muted-foreground">
                          Chưa có mô tả
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>

                <Separator />

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openCreateModal(selectedOrg)}
                    className="flex-1 gap-1.5 text-xs"
                  >
                    <Plus className="size-3.5" />
                    Thêm đơn vị con
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openEditModal(selectedOrg)}
                    className="gap-1.5 text-xs"
                  >
                    <Pencil className="size-3.5" />
                    Sửa
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    onClick={() => handleDelete(selectedOrg)}
                    className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                    title="Xóa đơn vị"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-6">
                Chọn một đơn vị trên cây để xem thông tin chi tiết.
              </p>
            )}
          </CardContent>
        </Card>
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

            {editingOrg && (
              <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/40 px-3 py-2.5">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="org-edit-active-switch"
                    className="text-xs font-semibold cursor-pointer"
                  >
                    Trạng thái hoạt động
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    {!editingOrg.parentId
                      ? "Đơn vị gốc cao nhất luôn ở trạng thái hoạt động."
                      : isActive
                        ? "Đơn vị đang hoạt động bình thường."
                        : "Đơn vị đang ngừng hoạt động."}
                  </p>
                </div>
                <Switch
                  id="org-edit-active-switch"
                  checked={isActive}
                  disabled={!editingOrg.parentId}
                  onCheckedChange={setIsActive}
                />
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
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Đang lưu..." : "Lưu đơn vị"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Hộp thoại xác nhận ngừng hoạt động (xóa mềm) chuẩn AlertDialog của dthu-kit */}
      <ConfirmDialog
        open={Boolean(deletingOrg)}
        onOpenChange={(open) => !open && setDeletingOrg(null)}
        title="Ngừng hoạt động đơn vị?"
        description={
          deletingOrg
            ? `Đơn vị "${deletingOrg.name}" sẽ được chuyển sang trạng thái Ngừng hoạt động (xóa mềm) để bảo toàn lịch sử hoạt động và tình nguyện viên. Bạn có thể kích hoạt lại bất cứ lúc nào.`
            : undefined
        }
        confirmLabel="Ngừng hoạt động"
        cancelLabel="Hủy"
        variant="destructive"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
