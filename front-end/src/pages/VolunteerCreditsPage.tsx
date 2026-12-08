import { useCallback, useEffect, useMemo, useState } from "react";

import { activityApi } from "@/api/activityApi";
import { volunteerApi } from "@/api/volunteerApi";
import { CreditAchievementsSection } from "@/components/credits/CreditAchievementsSection";
import { CreditContributionAndHistoryGrid } from "@/components/credits/CreditContributionAndHistoryGrid";
import {
  CreditLedgerHero,
  getVolunteerRank,
} from "@/components/credits/CreditLedgerHero";
import { VolunteerIdCardDialog } from "@/components/credits/VolunteerIdCardDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { useAuth } from "@/context/AuthContext";
import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
import type {
  MyActivityRegistration,
  VolunteerCreditSummary,
  VolunteerProfile,
} from "@/types/volunteer.types";

export function VolunteerCreditsPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<VolunteerCreditSummary | null>(null);
  const [profile, setProfile] = useState<VolunteerProfile | null>(null);
  const [registrations, setRegistrations] = useState<MyActivityRegistration[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isIdCardOpen, setIsIdCardOpen] = useState(false);

  const fetchCreditData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [creditRes, profRes, regRes] = await Promise.allSettled([
        volunteerApi.getMyCredits(),
        volunteerApi.getMyProfile(),
        activityApi.getMyRegistrations({ pageNumber: 1, pageSize: 100 }),
      ]);

      if (creditRes.status === "fulfilled") {
        setSummary(creditRes.value);
      } else {
        setSummary(null);
      }

      if (profRes.status === "fulfilled") {
        setProfile(profRes.value);
      }

      if (regRes.status === "fulfilled") {
        setRegistrations(regRes.value.items || []);
      }
    } catch {
      toast.error("Không thể tải dữ liệu thống kê ngày công lúc này.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCreditData();
  }, [fetchCreditData]);

  useDashboardRealtime({
    onActivityChanged: fetchCreditData,
  });

  // Tính toán các chỉ số thống kê đồng bộ giữa Hero & Thành tựu
  const metrics = useMemo(() => {
    const records = summary?.records ?? [];
    const officialRecords = records.filter(
      (r) => r.status?.toUpperCase() === "OFFICIAL",
    );

    const activeRegistrations = registrations.filter(
      (r) =>
        r.registrationStatus !== "CANCELLED" &&
        r.registrationStatus !== "REJECTED",
    );

    const checkInCount = registrations.reduce((acc, reg) => {
      const approvedOrValidAttendances = (reg.attendances || []).filter(
        (a) => a.status?.toUpperCase() === "APPROVED",
      );
      return acc + approvedOrValidAttendances.length;
    }, 0);

    const totalCreditDays = summary?.totalCreditDays ?? 0;
    const officialRecordsCount =
      summary?.totalOfficialRecords ?? officialRecords.length;

    return {
      activitiesCount: activeRegistrations.length,
      checkInCount,
      totalCreditDays,
      officialRecordsCount,
    };
  }, [summary, registrations]);

  const fullName =
    profile?.fullName?.trim() ||
    summary?.fullName?.trim() ||
    user?.fullName?.trim() ||
    user?.username?.trim() ||
    "Tình nguyện viên";
  const joinedYear = profile?.joinedAt
    ? String(new Date(profile.joinedAt).getFullYear())
    : String(new Date().getFullYear());
  const currentRank = getVolunteerRank(metrics.totalCreditDays);

  if (isLoading && !summary && !profile) {
    return (
      <div className="min-h-screen bg-slate-50/70 py-6 sm:py-8">
        <div className="mx-auto max-w-6xl space-y-5 px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-60 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-5 px-4 sm:px-6 lg:px-8">
        {/* 1. Hero Hồ sơ, Hạng & 4 Chỉ số tổng quan */}
        <CreditLedgerHero
          profile={profile}
          summary={summary}
          userFullName={user?.fullName}
          username={user?.username}
          avatarUrl={user?.avatarUrl}
          activitiesCount={metrics.activitiesCount}
          checkInCount={metrics.checkInCount}
          officialRecordsCount={metrics.officialRecordsCount}
          onOpenIdCard={() => setIsIdCardOpen(true)}
        />

        {/* 2. Lưới Thành tựu (8 huy hiệu) */}
        <CreditAchievementsSection
          activitiesCount={metrics.activitiesCount}
          checkInCount={metrics.checkInCount}
          totalCreditDays={metrics.totalCreditDays}
        />

        {/* 3. Hoạt động gần đây */}
        <CreditContributionAndHistoryGrid registrations={registrations} />
      </div>

      {/* Modal Thẻ ID Tình nguyện viên */}
      <VolunteerIdCardDialog
        open={isIdCardOpen}
        onOpenChange={setIsIdCardOpen}
        profile={profile}
        fullName={fullName}
        avatarUrl={user?.avatarUrl}
        rankName={currentRank.name}
        totalCreditDays={metrics.totalCreditDays}
        joinedYear={joinedYear}
      />
    </div>
  );
}
