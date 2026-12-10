import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Hash,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";

import { authApi } from "@/api/authApi";
import { useAuth } from "@/context/AuthContext";
import { formatDateTimeVN } from "@/lib/activity-helpers";
import type { StaffProfile } from "@/types/auth.types";
import { AdminChangePasswordDialog } from "@/components/admin/AdminChangePasswordDialog";
import {
  ProfilePage as DthuProfileTemplate,
  type ProfileField,
  type ProfileNavGroup,
  type ProfileSummary,
  type ProfileValues,
} from "@/components/blocks/dashboard/profile-page";
import { ProfileSkeleton } from "@/components/common/Skeletons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileUpload, type FileUploadItem } from "@/components/ui/file-upload";
import { toast } from "@/components/ui/toaster";

function getRoleLabel(code: string) {
  switch (code) {
    case "SUPER_ADMIN":
      return "Quản trị cấp cao";
    case "ORGANIZATION_ADMIN":
      return "Cán bộ Đoàn - Hội";
    case "STAFF":
      return "Cán bộ hỗ trợ (STAFF)";
    default:
      return code;
  }
}

export function AdminProfilePage() {
  const { user, updateAvatar } = useAuth();

  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeNav, setActiveNav] = useState("personal");
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  // Avatar upload dialog
  const [isAvatarDialogOpen, setIsAvatarDialogOpen] = useState(false);
  const [avatarFiles, setAvatarFiles] = useState<FileUploadItem[]>([]);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarFile = avatarFiles[0]?.file ?? null;

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const data = await authApi.getMyStaffProfile();
      setProfile(data);
    } catch {
      toast.error("Không thể tải thông tin hồ sơ cán bộ.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSaveProfile = async (values: ProfileValues) => {
    try {
      const updated = await authApi.updateMyStaffProfile({
        fullName: values.fullName?.trim() || profile?.username || "",
        staffCode: values.staffCode?.trim() || null,
        position: values.position?.trim() || null,
        phone: values.phone?.trim() || null,
      });
      setProfile(updated);
      toast.success("Đã cập nhật hồ sơ cán bộ thành công!");
    } catch (error) {
      const msg =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : "Không thể cập nhật hồ sơ cán bộ.";
      toast.error(msg);
      await fetchProfile();
    }
  };

  const handleSaveAvatar = async () => {
    if (!avatarFile) {
      toast.warning("Vui lòng chọn ảnh đại diện.");
      return;
    }

    setIsUploadingAvatar(true);
    try {
      await updateAvatar(avatarFile);
      toast.success("Đã cập nhật ảnh đại diện!");
      setAvatarFiles([]);
      setIsAvatarDialogOpen(false);
      await fetchProfile();
    } catch (error) {
      const msg =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : "Không thể tải lên ảnh đại diện.";
      toast.error(msg);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const roleLabels = useMemo(
    () => (profile?.roles || user?.roles || []).map(getRoleLabel),
    [profile?.roles, user?.roles],
  );

  const fields: ProfileField[] = useMemo(
    () => [
      {
        id: "fullName",
        icon: <User />,
        label: "Họ và tên",
        value: profile?.fullName || "",
        required: true,
      },
      {
        id: "staffCode",
        icon: <Hash />,
        label: "Mã cán bộ",
        value: profile?.staffCode || "",
      },
      {
        id: "position",
        icon: <Briefcase />,
        label: "Chức vụ",
        value: profile?.position || "",
      },
      {
        id: "phone",
        icon: <Phone />,
        label: "Số điện thoại",
        value: profile?.phone || "",
        type: "tel",
      },
    ],
    [profile],
  );

  const workFields: ProfileField[] = useMemo(
    () => [
      {
        id: "department",
        icon: <Building2 />,
        label: "Đơn vị công tác",
        value: profile?.organizationName || user?.organizationName || "—",
      },
      {
        id: "email",
        icon: <Mail />,
        label: "Email tài khoản",
        value: profile?.email || user?.email || "—",
      },
    ],
    [profile, user],
  );

  const filledCount = [
    profile?.fullName,
    profile?.staffCode,
    profile?.position,
    profile?.phone,
  ].filter((v) => Boolean(v && v.trim())).length;
  const completionPct = Math.round((filledCount / 4) * 100);

  const summaries: ProfileSummary[] = [
    {
      id: "completion",
      icon: <User />,
      label: "Hồ sơ cán bộ",
      value: `${completionPct}% hoàn thiện`,
      hint: `${filledCount}/4 thông tin công tác`,
      progress: completionPct,
      tone: completionPct === 100 ? "success" : "warning",
    },
    {
      id: "organization",
      icon: <Building2 />,
      label: "Đơn vị công tác",
      value: profile?.organizationName || user?.organizationName || "—",
      hint: "Đoàn - Hội ĐH Đồng Tháp",
      tone: "primary",
    },
    {
      id: "role",
      icon: <ShieldCheck />,
      label: "Vai trò hệ thống",
      value: roleLabels[0] || "Cán bộ",
      hint:
        roleLabels.length > 1
          ? `+${roleLabels.length - 1} vai trò khác`
          : "Phân quyền theo đơn vị",
      tone: "primary",
    },
    {
      id: "status",
      icon: <CheckCircle2 />,
      label: "Trạng thái",
      value: profile?.isActive !== false ? "Đang hoạt động" : "Tạm khóa",
      hint: "Tài khoản nội bộ",
      tone: profile?.isActive !== false ? "success" : "warning",
    },
  ];

  const nav: ProfileNavGroup[] = [
    {
      label: "Hồ sơ",
      items: [
        {
          id: "personal",
          label: "Thông tin cá nhân",
          icon: <User />,
          dot: completionPct < 100,
        },
        {
          id: "work",
          label: "Đơn vị & Công tác",
          icon: <Briefcase />,
        },
      ],
    },
    {
      label: "Bảo mật",
      items: [
        {
          id: "security",
          label: "Đổi mật khẩu",
          icon: <KeyRound />,
        },
      ],
    },
  ];

  const handleNavChange = (id: string) => {
    setActiveNav(id);
    if (id === "security") {
      document
        .getElementById("staff-security-section")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  const displayName = profile?.fullName || user?.username || "Cán bộ";
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .slice(-2)
      .map((s) => s[0])
      .join("")
      .toUpperCase() || "CB";

  return (
    <>
      <DthuProfileTemplate
        key={`${profile?.updatedAt ?? "init"}-${profile?.fullName ?? ""}`}
        avatarUrl={user?.avatarUrl || profile?.avatarUrl}
        onAvatarClick={() => setIsAvatarDialogOpen(true)}
        initials={initials}
        name={displayName}
        position={profile?.position || roleLabels[0] || "Cán bộ Đoàn - Hội"}
        department={
          profile?.organizationName ||
          user?.organizationName ||
          "Trường Đại học Đồng Tháp"
        }
        username={profile?.username || user?.username || ""}
        roles={roleLabels}
        lastAccess={
          profile?.updatedAt ? formatDateTimeVN(profile.updatedAt) : "Hôm nay"
        }
        summaries={summaries}
        nav={nav}
        activeNav={activeNav}
        onNavChange={handleNavChange}
        fields={fields}
        workFields={workFields}
        onSave={handleSaveProfile}
        workNote="Thông tin đơn vị và vai trò do quản trị viên Đoàn Trường cấp. Liên hệ quản trị hệ thống nếu cần điều chỉnh."
      >
        <section
          id="staff-security-section"
          aria-label="Bảo mật tài khoản"
          className="rounded-[14px] border border-(--bd-ke) bg-(--bd-mat) shadow-[0_1px_2px_#0b2e4a0d,0_4px_16px_#0b2e4a0f]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 max-md:px-4">
            <div className="flex items-start gap-3">
              <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-accent text-primary">
                <KeyRound className="size-[18px]" />
              </span>
              <div>
                <h2 className="m-0 text-lead leading-[1.35] font-semibold text-(--bd-chu)">
                  Bảo mật & Mật khẩu
                </h2>
                <p className="m-0 mt-0.5 text-small text-(--bd-chu-3)">
                  Nên đổi mật khẩu định kỳ để bảo vệ tài khoản quản trị & điểm danh.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsChangePasswordOpen(true)}
              className="gap-1.5"
            >
              <KeyRound className="size-4" />
              Đổi mật khẩu
            </Button>
          </div>
        </section>
      </DthuProfileTemplate>

      {/* Dialog cập nhật ảnh đại diện dùng FileUpload của dthu-kit */}
      <Dialog
        open={isAvatarDialogOpen}
        onOpenChange={(open) => {
          setIsAvatarDialogOpen(open);
          if (!open) setAvatarFiles([]);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cập nhật ảnh đại diện</DialogTitle>
            <DialogDescription>
              Chọn ảnh chân dung rõ nét (JPG, PNG, WEBP, tối đa 5MB).
            </DialogDescription>
          </DialogHeader>

          <FileUpload
            value={avatarFiles}
            onValueChange={setAvatarFiles}
            accept="image/*"
            maxFiles={1}
            maxSize={5 * 1024 * 1024}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAvatarDialogOpen(false)}
              disabled={isUploadingAvatar}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleSaveAvatar}
              disabled={!avatarFile || isUploadingAvatar}
              className="gap-1.5"
            >
              {isUploadingAvatar && <Loader2 className="size-4 animate-spin" />}
              {isUploadingAvatar ? "Đang lưu..." : "Lưu ảnh"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Đổi mật khẩu ngay trong trang */}
      <AdminChangePasswordDialog
        open={isChangePasswordOpen}
        onOpenChange={setIsChangePasswordOpen}
      />
    </>
  );
}
