import { Award, Building2, Calendar, Hash, IdCard, ShieldCheck } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { VolunteerProfile } from "@/types/volunteer.types";

interface VolunteerIdCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: VolunteerProfile | null;
  fullName: string;
  avatarUrl?: string | null;
  rankName: string;
  totalCreditDays: number;
  joinedYear: string;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function VolunteerIdCardDialog({
  open,
  onOpenChange,
  profile,
  fullName,
  avatarUrl,
  rankName,
  totalCreditDays,
  joinedYear,
}: VolunteerIdCardDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0 bg-transparent shadow-none">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          {/* Header thẻ xanh đậm DThU */}
          <div className="relative bg-gradient-to-r from-[#0e225c] via-[#16317e] to-[#1e40af] p-6 text-white">
            <div className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-white/10" />
            <DialogHeader className="relative z-10 text-left space-y-1">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-100">
                  <IdCard className="size-3.5 text-amber-300" />
                  Thẻ Tình Nguyện Viên • DThU
                </span>
                <Badge className="border-white/25 bg-white/15 text-white text-[10px] hover:bg-white/20">
                  {rankName}
                </Badge>
              </div>
              <DialogTitle className="sr-only">Thẻ Tình Nguyện Viên</DialogTitle>
              <DialogDescription className="sr-only">
                Thông tin định danh tình nguyện viên điện tử
              </DialogDescription>
            </DialogHeader>

            <div className="relative z-10 mt-4 flex items-center gap-4">
              <Avatar className="size-16 border-2 border-white/30 bg-white/10 shadow-md">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt={fullName} />
                ) : null}
                <AvatarFallback className="bg-[#1b3a8a] text-lg font-bold text-white">
                  {getInitials(fullName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-lg font-bold tracking-tight truncate">
                  {fullName}
                </p>
                <p className="text-xs text-blue-100/90 truncate">
                  {profile?.organizationName || "Đoàn Trường ĐH Đồng Tháp"}
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white">
                  <ShieldCheck className="size-3 text-emerald-300" />
                  Đoàn viên chính thức
                </div>
              </div>
            </div>
          </div>

          {/* Nội dung chi tiết thẻ */}
          <div className="p-5 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <p className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Hash className="size-3" /> Mã số sinh viên
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                  {profile?.studentCode || "Chưa cập nhật"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <p className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Award className="size-3 text-amber-500" /> Ngày công CTXH
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-[#16317e]">
                  {totalCreditDays} ngày
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Building2 className="size-3.5" /> Chi đoàn / Lớp
                </span>
                <span className="font-semibold text-slate-800 text-right">
                  {profile?.className || "Chưa cập nhật"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <IdCard className="size-3.5" /> Mã TNV
                </span>
                <span className="font-mono font-semibold text-slate-800">
                  {profile?.volunteerCode || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Calendar className="size-3.5" /> Thành viên từ
                </span>
                <span className="font-semibold text-slate-800">
                  {joinedYear}
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
