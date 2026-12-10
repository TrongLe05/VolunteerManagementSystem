import { Login } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { Navigate, Route, Routes } from "react-router";
import Home from "./pages/Home";
import { ActivitiesPage } from "./pages/ActivitiesPage";
import { MyRegistrationsPage } from "./pages/MyRegistrationsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { VolunteerCreditsPage } from "./pages/VolunteerCreditsPage";
import { AdminLayout } from "./components/layout/admin/AdminLayout";
import { AdminOverviewPage } from "./pages/admin/AdminOverviewPage";
import { AdminActivitiesPage } from "./pages/admin/AdminActivitiesPage";
import { AdminActivityDetailPage } from "./pages/admin/AdminActivityDetailPage";
import { AdminActivityAttendancePage } from "./pages/admin/AdminActivityAttendancePage";
import { AdminCampaignsPage } from "./pages/admin/AdminCampaignsPage";
import { AdminOrganizationsPage } from "./pages/admin/AdminOrganizationsPage";
import { AdminVolunteersPage } from "./pages/admin/AdminVolunteersPage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { AdminAuditLogsPage } from "./pages/admin/AdminAuditLogsPage";
import { AdminSuspiciousAttendancesPage } from "./pages/admin/AdminSuspiciousAttendancesPage";
import { AdminProfilePage } from "./pages/admin/AdminProfilePage";
import { MainLayout } from "./components/layout/MainLayout";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import { ChangePasswordPage } from "./pages/auth/ChangePasswordPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { VerifyEmailPage } from "./pages/auth/VerifyEmailPage";
import { VerifyOtpPage } from "./pages/auth/VerifyOtpPage";
import { DetailActivitiesPage } from "./pages/DetailActivitiesPage";

function App() {
  return (
    <Routes>
      {/* 1. Phân hệ Khách & Tình nguyện viên (MainLayout có Navbar) */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/activities">
          <Route index element={<ActivitiesPage />} />
          <Route path=":id" element={<DetailActivitiesPage />} />
        </Route>
        <Route
          path="/campaigns"
          element={<Navigate to="/activities" replace />}
        />
        <Route element={<ProtectedRoute />}>
          <Route path="/my-registrations" element={<MyRegistrationsPage />} />
          <Route path="/my-credits" element={<VolunteerCreditsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/account" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* 2. Phân hệ Quản trị riêng biệt có Sidebar (AdminLayout) */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={["SUPER_ADMIN", "ORGANIZATION_ADMIN", "STAFF"]}
          />
        }
      >
        <Route path="/admin" element={<AdminLayout />}>
          <Route
            element={
              <ProtectedRoute
                allowedRoles={["SUPER_ADMIN", "ORGANIZATION_ADMIN"]}
              />
            }
          >
            <Route index element={<AdminOverviewPage />} />
            <Route path="activities/:id" element={<AdminActivityDetailPage />} />
            <Route path="campaigns" element={<AdminCampaignsPage />} />
            <Route path="organizations" element={<AdminOrganizationsPage />} />
            <Route path="volunteers" element={<AdminVolunteersPage />} />
            <Route
              path="suspicious-attendances"
              element={<AdminSuspiciousAttendancesPage />}
            />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>
          <Route path="activities" element={<AdminActivitiesPage />} />
          <Route
            path="activities/:id/attendance"
            element={<AdminActivityAttendancePage />}
          />
          <Route path="profile" element={<AdminProfilePage />} />
          <Route element={<ProtectedRoute allowedRoles={["SUPER_ADMIN"]} />}>
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>
        </Route>
      </Route>

      {/* 3. Phân hệ Xác thực (Auth) */}
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/verify-otp" element={<VerifyOtpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<RegisterPage />} />
    </Routes>
  );
}

export default App;
