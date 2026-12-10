import { useCallback, useEffect, useState } from "react";
import { activityApi } from "@/api/activityApi";
import { campaignApi } from "@/api/campaignApi";
import { organizationApi } from "@/api/organizationApi";
import { useAuth } from "@/context/AuthContext";
import type { Organization } from "@/types/auth.types";
import type { Activity, Campaign } from "@/types/volunteer.types";
import { useDashboardRealtime } from "@/hooks/useDashboardRealtime";
import { AdminActivitiesTab } from "@/components/admin/AdminActivitiesTab";

export function AdminActivitiesPage() {
  const { hasRole } = useAuth();
  const isStaffOnly =
    !hasRole(["SUPER_ADMIN", "ORGANIZATION_ADMIN"]) && hasRole(["STAFF"]);

  const [activities, setActivities] = useState<Activity[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      if (isStaffOnly) {
        const actRes = await activityApi.getManage({
          pageNumber: 1,
          pageSize: 100,
        });
        setActivities(actRes.items || []);
        setCampaigns([]);
        setOrganizations([]);
      } else {
        const [actRes, campRes, orgRes] = await Promise.all([
          activityApi.getManage({ pageNumber: 1, pageSize: 100 }),
          campaignApi.getAll({ pageNumber: 1, pageSize: 100 }),
          organizationApi.getAll(),
        ]);
        setActivities(actRes.items || []);
        setCampaigns(campRes.items || []);
        setOrganizations(orgRes || []);
      }
    } catch {
      // Ignore
    } finally {
      setIsLoading(false);
    }
  }, [isStaffOnly]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useDashboardRealtime({
    onActivityChanged: fetchData,
    onCampaignChanged: fetchData,
  });

  return (
    <AdminActivitiesTab
      activities={activities}
      campaigns={campaigns}
      organizations={organizations}
      onRefresh={fetchData}
      isLoading={isLoading}
    />
  );
}
