import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "@/lib/icons";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import Layout from "@/components/Layout";
import { Button, Spinner } from "@/components/ui";
import {
  AcceptSharePage,
  AcceptTransferPage,
  ForgotPasswordPage,
  LoginPage,
  PrivateGooglePage,
  RegisterPage,
} from "@/pages/AuthPages";
import HomePage from "@/pages/HomePage";
import InfinityAddPage from "@/pages/InfinityAddPage";
import InfinityAccountPage from "@/pages/InfinityAccountPage";
import { AccountFormPage, AddAccountPage, BulkEditPage } from "@/pages/ClassicAccountPages";
import { BankPage, HuntStatsPage, SpeedPage } from "@/pages/AccountToolsPages";
import { ShareDetailPage, SharesPage, TransferDetailPage, TransferPage } from "@/pages/SocialPages";
import {
  CheckoutPage,
  DiscordPage,
  ImportPage,
  NotificationsPage,
  OrdersPage,
  PricingPage,
  SettingsPage,
} from "@/pages/SettingsPages";
import AdminPage from "@/pages/AdminPage";

function FullScreenLoader() {
  const { t } = useI18n();
  return (
    <div className="center-screen">
      <div className="aurora" aria-hidden="true">
        <span className="a1" />
        <span className="a2" />
        <span className="a3" />
      </div>
      <div className="inline muted" style={{ position: "relative" }}>
        <Spinner size={22} /> {t("common.loading")}
      </div>
    </div>
  );
}

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

function AdminOnly() {
  const { user } = useAuth();
  if (!user?.isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}

function NotFoundPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  return (
    <div className="empty" style={{ minHeight: "50vh" }}>
      <div className="empty-icon">
        <Icon name="compass" size={30} />
      </div>
      <div className="empty-title">{t("notfound.title")}</div>
      <p className="empty-text">{t("notfound.text")}</p>
      <div className="mt-1">
        <Button icon="arrowLeft" onClick={() => navigate("/")}>
          {t("notfound.home")}
        </Button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Pages publiques */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/google-prive" element={<PrivateGooglePage />} />

      {/* Pages protégées */}
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/accounts/new" element={<AddAccountPage />} />
          <Route path="/accounts/bulk-edit" element={<BulkEditPage />} />
          <Route path="/accounts/:iggId" element={<AccountFormPage />} />
          <Route path="/notos-infinity/new" element={<InfinityAddPage />} />
          <Route path="/notos-infinity/:igg" element={<InfinityAccountPage />} />
          <Route path="/bank/:iggId" element={<BankPage />} />
          <Route path="/speed/:iggId" element={<SpeedPage />} />
          <Route path="/hunt-stats/:iggId" element={<HuntStatsPage />} />
          <Route path="/shares" element={<SharesPage />} />
          <Route path="/shares/:iggId" element={<ShareDetailPage />} />
          <Route path="/transfer" element={<TransferPage />} />
          <Route path="/transfer/:iggId" element={<TransferDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/discord" element={<DiscordPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/accept-share/:token" element={<AcceptSharePage />} />
          <Route path="/accept-transfer/:token" element={<AcceptTransferPage />} />
          <Route element={<AdminOnly />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
