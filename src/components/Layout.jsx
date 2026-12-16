import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { BrandMark, Icon } from "@/lib/icons";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useDialog } from "@/lib/dialog";
import { useToast } from "@/lib/toast";
import { initials } from "@/lib/format";

function SideLink({ to, icon, label, end = false, badge }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
      <Icon name={icon} size={18} />
      <span>{label}</span>
      {badge ? <span className="nav-badge">{badge}</span> : null}
    </NavLink>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const { dark, toggle } = useTheme();
  const { confirm } = useDialog();
  const toast = useToast();
  const navigate = useNavigate();

  const isAdmin = Boolean(user?.isAdmin);

  const handleLogout = async () => {
    const ok = await confirm({
      title: t("settings.logout"),
      message: t("settings.logoutConfirm"),
      confirmLabel: t("settings.logout"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    await logout();
    toast.info(t("common.logout"));
    navigate("/login", { replace: true });
  };

  const mobileItems = [
    { to: "/", icon: "accounts", label: t("nav.accounts"), end: true },
    { to: "/shares", icon: "share", label: t("nav.shares") },
    { to: "/notifications", icon: "bell", label: t("nav.notifications") },
    { to: "/settings", icon: "settings", label: t("nav.profile") },
    ...(isAdmin ? [{ to: "/admin", icon: "shield", label: t("nav.admin") }] : []),
  ];

  return (
    <div className="app">
      <div className="aurora" aria-hidden="true">
        <span className="a1" />
        <span className="a2" />
        <span className="a3" />
      </div>

      <aside className="side">
        <div className="brand">
          <BrandMark size={40} />
          <div className="brand-text">
            <span className="brand-name">notos</span>
            <span className="brand-sub">Infinity console</span>
          </div>
        </div>

        <nav className="nav-group">
          <div className="nav-label">{t("nav.workspace")}</div>
          <SideLink to="/" icon="accounts" label={t("nav.accounts")} end />
          <SideLink to="/transfer" icon="transfer" label={t("nav.transfers")} />
          <SideLink to="/shares" icon="share" label={t("nav.shares")} />
          <SideLink to="/notifications" icon="bell" label={t("nav.notifications")} />
          <SideLink to="/import" icon="upload" label={t("nav.import")} />
        </nav>

        <nav className="nav-group">
          <div className="nav-label">{t("nav.account")}</div>
          <SideLink to="/pricing" icon="gift" label={t("nav.offers")} />
          <SideLink to="/orders" icon="wallet" label={t("nav.orders")} />
          <SideLink to="/discord" icon="discord" label={t("nav.discord")} />
          <SideLink to="/settings" icon="settings" label={t("nav.settings")} />
          {isAdmin ? <SideLink to="/admin" icon="shield" label={t("nav.admin")} /> : null}
        </nav>

        <div className="side-foot">
          <button type="button" className="nav-link" onClick={toggle} style={{ width: "100%" }}>
            <Icon name={dark ? "sun" : "moon"} size={18} />
            <span>{dark ? t("settings.lightMode") : t("settings.darkMode")}</span>
          </button>
          <div className="user-card">
            <div className="avatar">{initials(user?.name || user?.email)}</div>
            <div className="user-meta">
              <div className="user-name">{user?.name || user?.email || "—"}</div>
              <div className="user-mail">{user?.offer === "premium" ? t("settings.planPremium") : user?.offer === "basic" ? t("settings.planBasic") : user?.email || ""}</div>
            </div>
            <button type="button" className="btn-icon" onClick={handleLogout} aria-label={t("common.logout")} title={t("common.logout")}>
              <Icon name="logout" size={18} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        <div className="mobile-bar">
          <BrandMark size={34} />
          <div className="grow">
            <div className="brand-name" style={{ fontSize: 18 }}>
              notos
            </div>
          </div>
          <button type="button" className="btn-icon" onClick={toggle} aria-label={t("settings.appearance")}>
            <Icon name={dark ? "sun" : "moon"} size={18} />
          </button>
          <NavLink to="/settings" className="avatar" aria-label={t("nav.profile")} style={{ width: 34, height: 34, borderRadius: 11 }}>
            {initials(user?.name || user?.email)}
          </NavLink>
        </div>

        <main className="content">
          <Outlet />
        </main>
      </div>

      <nav className="mobile-nav" aria-label={t("nav.menu")}>
        {mobileItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `mnav-item ${isActive ? "active" : ""}`}>
            <Icon name={item.icon} size={19} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
