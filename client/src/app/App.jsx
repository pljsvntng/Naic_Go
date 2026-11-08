import { Route, Routes } from 'react-router-dom';
import PublicLayout from '@/shared/layouts/PublicLayout';
import DashboardLayout from '@/shared/layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';

import Landing from '@/features/home/pages/Landing';
import RouteFinder from '@/features/routes/pages/RouteFinder';
import RouteDetail from '@/features/routes/pages/RouteDetail';
import Terminals from '@/features/terminals/pages/Terminals';
import TerminalDetail from '@/features/terminals/pages/TerminalDetail';
import TransportCategory from '@/features/transport/pages/TransportCategory';
import FareGuide from '@/features/fares/pages/FareGuide';
import Advisories from '@/features/advisories/pages/Advisories';
import InfoPage from '@/features/home/pages/InfoPage';
import NotFound from '@/features/home/pages/NotFound';

import Login from '@/features/auth/pages/Login';
import RegisterCommuter from '@/features/auth/pages/RegisterCommuter';
import RegisterDriver from '@/features/auth/pages/RegisterDriver';
import { ForgotPassword } from '@/features/auth/pages/ForgotPassword';
import { ResetPassword } from '@/features/auth/pages/ResetPassword';
import { VerifyEmail } from '@/features/auth/pages/VerifyEmail';

import Notifications from '@/features/notifications/pages/Notifications';
import AccountSecurity from '@/features/account/pages/AccountSecurity';

import CommuterDashboard from '@/features/dashboard/pages/CommuterDashboard';
import CommuterProfile from '@/features/account/pages/CommuterProfile';
import MyReports from '@/features/complaints/pages/MyReports';
import ReportNew from '@/features/complaints/pages/ReportNew';
import ReportDetail from '@/features/complaints/pages/ReportDetail';

import DriverPending from '@/features/auth/pages/DriverPending';
import DriverDashboard from '@/features/dashboard/pages/DriverDashboard';
import DriverVehicles from '@/features/vehicles/pages/DriverVehicles';
import DriverAssignments from '@/features/assignments/pages/DriverAssignments';
import DriverUpdateRequests from '@/features/update-requests/pages/DriverUpdateRequests';
import DriverProfile from '@/features/account/pages/DriverProfile';

import AdminDashboard from '@/features/dashboard/pages/AdminDashboard';
import AdminTerminals from '@/features/terminals/pages/AdminTerminals';
import AdminRoutes from '@/features/routes/pages/AdminRoutes';
import AdminFares from '@/features/fares/pages/AdminFares';
import AdminVehicles from '@/features/vehicles/pages/AdminVehicles';
import AdminAssignments from '@/features/assignments/pages/AdminAssignments';
import AdminDrivers from '@/features/drivers/pages/AdminDrivers';
import AdminUsers from '@/features/users/pages/AdminUsers';
import AdminUpdateRequests from '@/features/update-requests/pages/AdminUpdateRequests';
import AdminReports from '@/features/complaints/pages/AdminReports';
import AdminReportDetail from '@/features/complaints/pages/AdminReportDetail';
import AdminObstructions from '@/features/advisories/pages/AdminObstructions';
import AdminAnalytics from '@/features/analytics/pages/AdminAnalytics';
import AdminAuditLogs from '@/features/audit/pages/AdminAuditLogs';

export default function App() {
  return (
    <Routes>
      {/* Public — no login required */}
      <Route element={<PublicLayout />}>
        <Route index element={<Landing />} />
        <Route path="routes" element={<RouteFinder />} />
        <Route path="routes/:id" element={<RouteDetail />} />
        <Route path="terminals" element={<Terminals />} />
        <Route path="terminals/:id" element={<TerminalDetail />} />
        <Route path="transport/:type" element={<TransportCategory />} />
        <Route path="fares" element={<FareGuide />} />
        <Route path="advisories" element={<Advisories />} />
        <Route path="about" element={<InfoPage page="about" />} />
        <Route path="contact" element={<InfoPage page="contact" />} />
        <Route path="privacy" element={<InfoPage page="privacy" />} />
        <Route path="terms" element={<InfoPage page="terms" />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<RegisterCommuter />} />
        <Route path="register/driver" element={<RegisterDriver />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="verify-email" element={<VerifyEmail />} />
        <Route element={<ProtectedRoute roles={['driver']} />}>
          <Route path="driver/pending" element={<DriverPending />} />
        </Route>
      </Route>

      {/* Authenticated dashboards */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="notifications" element={<Notifications />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['commuter']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="commuter/dashboard" element={<CommuterDashboard />} />
          <Route path="commuter/profile" element={<CommuterProfile />} />
          <Route path="commuter/reports" element={<MyReports />} />
          <Route path="commuter/reports/new" element={<ReportNew />} />
          <Route path="commuter/reports/:id" element={<ReportDetail />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['driver']} requireApproved />}>
        <Route element={<DashboardLayout />}>
          <Route path="driver/dashboard" element={<DriverDashboard />} />
          <Route path="driver/vehicles" element={<DriverVehicles />} />
          <Route path="driver/assignments" element={<DriverAssignments />} />
          <Route path="driver/update-requests" element={<DriverUpdateRequests />} />
          <Route path="driver/profile" element={<DriverProfile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="admin/dashboard" element={<AdminDashboard />} />
          <Route path="admin/terminals" element={<AdminTerminals />} />
          <Route path="admin/routes" element={<AdminRoutes />} />
          <Route path="admin/fares" element={<AdminFares />} />
          <Route path="admin/vehicles" element={<AdminVehicles />} />
          <Route path="admin/assignments" element={<AdminAssignments />} />
          <Route path="admin/drivers" element={<AdminDrivers />} />
          <Route path="admin/users" element={<AdminUsers />} />
          <Route path="admin/update-requests" element={<AdminUpdateRequests />} />
          <Route path="admin/reports" element={<AdminReports />} />
          <Route path="admin/reports/:id" element={<AdminReportDetail />} />
          <Route path="admin/obstructions" element={<AdminObstructions />} />
          <Route path="admin/analytics" element={<AdminAnalytics />} />
          <Route path="admin/audit-logs" element={<AdminAuditLogs />} />
          <Route path="admin/profile" element={<AccountSecurity />} />
        </Route>
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
