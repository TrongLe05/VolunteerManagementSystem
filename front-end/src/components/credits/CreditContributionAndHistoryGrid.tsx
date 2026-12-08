import { useMemo } from "react";
import { Link } from "react-router";
import { ArrowRight, History } from "lucide-react";

import { isCompletedBothAttendanceSessions } from "@/lib/activity-helpers";
import type { MyActivityRegistration } from "@/types/volunteer.types";

interface CreditContributionAndHistoryGridProps {
  registrations: MyActivityRegistration[];
}

function formatDateShortVN(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function getRecentStatusBadge(reg: MyActivityRegistration) {
  if (isCompletedBothAttendanceSessions(reg.attendances)) {
    return {
      label: "Hoàn thành",
      className: "bg-emerald-50 text-emerald-700",
    };
  }
  switch (reg.registrationStatus?.toUpperCase()) {
    case "APPROVED":
      return {
        label: "Đã duyệt",
        className: "bg-emerald-50 text-emerald-700",
      };
    case "REGISTERED":
    case "PENDING":
      return {
        label: "Chờ duyệt",
        className: "bg-amber-50 text-amber-700",
      };
    case "REJECTED":
      return {
        label: "Từ chối",
        className: "bg-rose-50 text-rose-700",
      };
    case "CANCELLED":
      return {
        label: "Đã hủy",
        className: "bg-slate-100 text-slate-600",
      };
    default:
      return {
        label: reg.registrationStatus || "Đã đăng ký",
        className: "bg-slate-100 text-slate-600",
      };
  }
}

export function CreditContributionAndHistoryGrid({
  registrations,
}: CreditContributionAndHistoryGridProps) {
  const recentActivities = useMemo(() => {
    return [...registrations]
      .sort(
        (a, b) =>
          new Date(b.registeredAt || b.startTime).getTime() -
          new Date(a.registeredAt || a.startTime).getTime(),
      )
      .slice(0, 5);
  }, [registrations]);

  return (
    <section className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
      <div>
        <div className="flex items-center gap-2 mb-5">
          <History className="size-4 text-[#16317e]" />
          <h2 className="text-[15px] font-bold text-slate-900">
            Hoạt động gần đây
          </h2>
        </div>

        {recentActivities.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Chưa có hoạt động tình nguyện nào gần đây.
          </div>
        ) : (
          <div className="space-y-4">
            {recentActivities.map((reg) => {
              const statusBadge = getRecentStatusBadge(reg);
              return (
                <div
                  key={reg.registrationId}
                  className="flex items-start gap-3"
                >
                  <span className="mt-1 size-3 shrink-0 rounded-full border-[2.5px] border-[#16317e] bg-white" />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/activities/${reg.activityId}`}
                      className="block truncate text-sm font-bold text-slate-900 hover:text-[#16317e] transition-colors"
                    >
                      {reg.activityName}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-slate-400 tabular-nums">
                        {formatDateShortVN(reg.startTime || reg.registeredAt)}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-6 pt-2">
        <Link
          to="/my-registrations"
          className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#16317e] hover:text-blue-700 transition-colors"
        >
          <span>Xem toàn bộ lịch sử</span>
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </section>
  );
}
