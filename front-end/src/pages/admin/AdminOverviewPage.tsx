import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { dashboardApi } from "@/api/dashboardApi";
import type {
  DashboardPendingActivity,
  DashboardSchedule,
  DashboardSummary,
  DashboardTrends,
} from "@/types/dashboard.types";
import { formatDateTimeVN } from "@/lib/activity-helpers";
import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
import { AdminRegistrationsDialog } from "@/components/admin/AdminRegistrationsDialog";
import { Button } from "@/components/ui/button";
import { AdminDashboardSkeleton } from "@/components/common/Skeletons";
import {
  DashboardPage,
  type DashboardNotification,
  type DashboardScheduleEvent,
  type DashboardWeekLeader,
  type DashboardWidgetId,
  type StatCardProps,
} from "@/components/blocks/dashboard";

function getDateParamForWeekOffset(offsetWeeks: number): string | undefined {
  if (offsetWeeks === 0) return undefined;
  const target = new Date();
  target.setDate(target.getDate() + offsetWeeks * 7);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AdminOverviewPage() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<DashboardTrends | null>(null);
  const [pendingItems, setPendingItems] = useState<DashboardPendingActivity[]>(
    [],
  );
  const [schedule, setSchedule] = useState<DashboardSchedule | null>(null);
  const [todaySchedule, setTodaySchedule] = useState<DashboardSchedule | null>(
    null,
  );
  const [weekOffset, setWeekOffset] = useState(0);
  const weekOffsetRef = useRef(0);
  const [isWeekLoading, setIsWeekLoading] = useState(false);

  const [reviewActivity, setReviewActivity] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const fetchWeekSchedule = useCallback(async (offset: number) => {
    setIsWeekLoading(true);
    try {
      const data = await dashboardApi.getSchedule(
        getDateParamForWeekOffset(offset),
      );
      setSchedule(data);
      if (offset === 0) {
        setTodaySchedule(data);
      }
      return data;
    } catch {
      toast.error("Không thể tải lịch hoạt động tuần");
      return null;
    } finally {
      setIsWeekLoading(false);
    }
  }, []);

  const fetchOverview = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentOffset = weekOffsetRef.current;
      const dateParam = getDateParamForWeekOffset(currentOffset);
      const requests = [
        dashboardApi.getSummary(),
        dashboardApi.getTrends(6),
        dashboardApi.getPendingApprovals(5),
        dashboardApi.getSchedule(dateParam),
      ] as const;

      const [summaryRes, trendsRes, pendingRes, scheduleRes] =
        await Promise.allSettled(requests);

      if (summaryRes.status === "fulfilled") setSummary(summaryRes.value);
      if (trendsRes.status === "fulfilled") setTrends(trendsRes.value);
      if (pendingRes.status === "fulfilled")
        setPendingItems(pendingRes.value || []);
      if (scheduleRes.status === "fulfilled") {
        setSchedule(scheduleRes.value);
        if (currentOffset === 0) {
          setTodaySchedule(scheduleRes.value);
        }
      }

      if (currentOffset !== 0) {
        dashboardApi
          .getSchedule()
          .then((todayRes) => setTodaySchedule(todayRes))
          .catch(() => {});
      }
    } catch {
      // Ignore
    } finally {
      setIsLoading(false);
      setIsInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleWeekChange = useCallback(
    (nextOffset: number) => {
      weekOffsetRef.current = nextOffset;
      setWeekOffset(nextOffset);
      void fetchWeekSchedule(nextOffset);
    },
    [fetchWeekSchedule],
  );

  const handleReloadWidget = useCallback(
    async (id: DashboardWidgetId) => {
      try {
        switch (id) {
          case "stats": {
            const data = await dashboardApi.getSummary();
            setSummary(data);
            toast.success("Đã tải lại chỉ số tổng quan");
            break;
          }
          case "chart": {
            const data = await dashboardApi.getTrends(6);
            setTrends(data);
            toast.success("Đã tải lại biểu đồ xu hướng");
            break;
          }
          case "pending": {
            const data = await dashboardApi.getPendingApprovals(5);
            setPendingItems(data || []);
            toast.success("Đã tải lại danh sách chờ xử lý");
            break;
          }
          case "week": {
            const data = await fetchWeekSchedule(weekOffset);
            if (data) toast.success("Đã tải lại lịch hoạt động tuần");
            break;
          }
          case "today": {
            const data = await dashboardApi.getSchedule();
            setTodaySchedule(data);
            if (weekOffset === 0) setSchedule(data);
            toast.success("Đã tải lại lịch hôm nay");
            break;
          }
          case "notifications": {
            const [pendingData, todayDataRes] = await Promise.all([
              dashboardApi.getPendingApprovals(5),
              dashboardApi.getSchedule(),
            ]);
            setPendingItems(pendingData || []);
            setTodaySchedule(todayDataRes);
            toast.success("Đã tải lại thông báo");
            break;
          }
        }
      } catch {
        toast.error("Không thể tải lại dữ liệu widget");
      }
    },
    [fetchWeekSchedule, weekOffset],
  );

  useDashboardRealtime({
    onActivityChanged: fetchOverview,
    onCampaignChanged: fetchOverview,
    onOrganizationChanged: fetchOverview,
    onVolunteerChanged: fetchOverview,
  });

  // 1. Thẻ thống kê StatCards từ /api/dashboard/summary
  const stats: StatCardProps[] = useMemo(
    () => [
      {
        label: "Đơn vị Đoàn - Hội",
        value: summary?.totalOrganizations ?? 0,
        unit: "đơn vị",
        description: "Khoa, Ban, CLB & Đội trực thuộc",
        onClick: () => navigate("/admin/organizations"),
      },
      {
        label: "Chiến dịch Tình nguyện",
        value: summary?.totalCampaigns ?? 0,
        unit: "chiến dịch",
        description: `${summary?.activeCampaigns ?? 0} đang diễn ra / sắp tới`,
        onClick: () => navigate("/admin/campaigns"),
      },
      {
        label: "Hoạt động Tình nguyện",
        value: summary?.totalActivities ?? 0,
        unit: "hoạt động",
        description: `${summary?.openOrOngoingActivities ?? 0} đang mở ĐK / diễn ra`,
        highlight: true,
        onClick: () => navigate("/admin/activities"),
      },
      {
        label: "Tình nguyện viên",
        value: summary?.totalVolunteers ?? 0,
        unit: "sinh viên",
        description: `${summary?.totalPendingRegistrations ?? 0} đơn ĐK đang chờ duyệt`,
        onClick: () => navigate("/admin/volunteers"),
      },
    ],
    [summary, navigate],
  );

  // 2. Biểu đồ xu hướng LineChart thật 6 tháng từ /api/dashboard/trends
  const chartLabels = trends?.labels ?? [];
  const chartSeries = useMemo(
    () => [
      {
        id: "activities",
        label: "Hoạt động tổ chức",
        values: trends?.activityCounts ?? [],
        tone: "primary" as const,
      },
      {
        id: "registrations",
        label: "Lượt đăng ký sinh viên",
        values: trends?.registrationCounts ?? [],
        tone: "success" as const,
      },
    ],
    [trends],
  );

  // 3. Hoạt động chờ phê duyệt & hoạt động có đơn ĐK chờ duyệt từ /api/dashboard/pending-approvals
  const pending = useMemo(
    () => ({
      subtitle: "Phê duyệt hoạt động trình duyệt và đơn đăng ký tình nguyện viên",
      emptyTitle: "Không có hoạt động cần duyệt:",
      emptyHint:
        "Tất cả hoạt động trình duyệt và yêu cầu đăng ký tham gia tình nguyện đã được xử lý xong.",
      items: pendingItems.map((item) => {
        const isActivityApproval = item.status === "PENDING_APPROVAL";
        return {
          id: item.activityId,
          title: item.activityName,
          subtitle: `${item.organizationName} • Khởi hành: ${formatDateTimeVN(item.startTime)}`,
          statusBadge: isActivityApproval
            ? "Chờ phê duyệt"
            : `${item.pendingRegistrationCount} ĐK chờ duyệt`,
          statusTone: (isActivityApproval ? "warning" : "info") as
            | "warning"
            | "info",
          actionLabel: isActivityApproval ? "Phê duyệt" : "Duyệt ĐK",
          onAction: () =>
            isActivityApproval
              ? navigate(`/admin/activities/${item.activityId}`)
              : setReviewActivity({
                  id: item.activityId,
                  name: item.activityName,
                }),
        };
      }),
      onViewAll: () => navigate("/admin/activities"),
    }),
    [pendingItems, navigate],
  );

  // 4. Lịch hoạt động tuần thật từ /api/dashboard/schedule
  const weekData = useMemo(() => {
    const leaders: DashboardWeekLeader[] = [
      {
        id: "all",
        name: "Đoàn - Hội ĐH Đồng Tháp",
        role: "Ban Chấp hành Đoàn Trường & Liên Chi đoàn",
      },
    ];

    const days = (schedule?.days ?? []).map((day) => ({
      ...day,
      events: day.events.map((ev) => ({
        id: ev.id,
        time: ev.time,
        title: ev.title,
        place: ev.place,
        leaderId: "all",
        session: ev.session,
      })),
    }));

    return {
      title: "Lịch hoạt động tình nguyện tuần",
      rangeLabel: schedule?.rangeLabel ?? "",
      days,
      leaders,
      emptyText: "Tuần này chưa có hoạt động tình nguyện nào khởi hành.",
    };
  }, [schedule]);

  // 5. Lịch hôm nay từ ngày today trong todaySchedule (luôn giữ đúng hôm nay kể cả khi xem tuần khác)
  const todayData = useMemo(() => {
    const source = todaySchedule ?? schedule;
    const todayObj = source?.days.find((d) => d.today);
    const dateLabel = todayObj ? todayObj.date : "Hôm nay";
    const events: DashboardScheduleEvent[] = (todayObj?.events ?? []).map(
      (ev) => ({
        id: ev.id,
        time: ev.time,
        title: ev.title,
        place: ev.place,
        leaderId: "all",
        session: ev.session,
      }),
    );

    return {
      dateLabel,
      events,
    };
  }, [todaySchedule, schedule]);

  // 6. Thông báo nhanh từ danh sách đơn chờ duyệt & lịch tuần
  const notifications: DashboardNotification[] = useMemo(() => {
    if (pendingItems.length > 0) {
      return pendingItems.slice(0, 4).map((item) => ({
        id: item.activityId,
        title: `"${item.activityName}" có ${item.pendingRegistrationCount} đơn chờ duyệt`,
        sender: item.organizationName,
        time: formatDateTimeVN(item.startTime),
        unread: true,
      }));
    }

    const weekEvents = (schedule?.days ?? []).flatMap((d) => d.events);
    return weekEvents.slice(0, 4).map((ev) => ({
      id: ev.id,
      title: `Hoạt động "${ev.title}"`,
      sender: ev.organizationName,
      time: ev.time,
      unread: false,
    }));
  }, [pendingItems, schedule]);

  // Nhãn ngày hiện tại
  const currentDateLabel = useMemo(() => {
    const daysVN = [
      "Chủ Nhật",
      "Thứ Hai",
      "Thứ Ba",
      "Thứ Tư",
      "Thứ Năm",
      "Thứ Sáu",
      "Thứ Bảy",
    ];
    const now = new Date();
    const dayName = daysVN[now.getDay()];
    const date = now.getDate();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    return `${dayName}, ngày ${date} tháng ${month} năm ${year} • Hệ thống Quản trị Đoàn - Hội`;
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={fetchOverview}
          disabled={isLoading}
          className="gap-1.5"
        >
          <RefreshCw
            className={`size-3.5 ${isLoading ? "animate-spin" : ""}`}
          />
          Làm mới số liệu
        </Button>
      </div>

      {isInitialLoading ? (
        <AdminDashboardSkeleton />
      ) : (
        <DashboardPage
          dateLabel={currentDateLabel}
          stats={stats}
          chart={{
            title: "Xu hướng Hoạt động & Đăng ký Tình nguyện",
            subtitle: "Số liệu tổng hợp 6 tháng gần nhất",
            labels: chartLabels,
            series: chartSeries,
          }}
          pending={pending}
          week={weekData}
          today={todayData}
          notifications={notifications}
          onWeekPrev={() => handleWeekChange(weekOffset - 1)}
          onWeekNext={() => handleWeekChange(weekOffset + 1)}
          onWeekToday={weekOffset !== 0 ? () => handleWeekChange(0) : undefined}
          weekLoading={isWeekLoading}
          onReloadWidget={handleReloadWidget}
          onViewAllNotifications={() => navigate("/admin/activities")}
        />
      )}

      <AdminRegistrationsDialog
        activity={reviewActivity}
        open={Boolean(reviewActivity)}
        onOpenChange={(open) => {
          if (!open) {
            setReviewActivity(null);
            fetchOverview();
          }
        }}
      />
    </div>
  );
}
