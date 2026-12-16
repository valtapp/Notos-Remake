import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { useToast } from "@/lib/toast";
import { useDialog } from "@/lib/dialog";
import { errorMessage } from "@/lib/api";
import { auth as authApi, discordApi, importApi, notificationsApi, ordersApi } from "@/lib/endpoints";
import { Badge, Banner, Button, Card, EmptyState, Input, PageHead, Segmented, Select, Skeleton, Spinner, Switch, ToggleRow } from "@/components/ui";
import { extractList } from "@/lib/useAsync";
import { formatShortDate } from "@/lib/format";

/* ================================================================== */
/* Paramètres                                                          */
/* ================================================================== */

export function SettingsPage() {
  const { t, language, setLanguage } = useI18n();
  const { user, refreshUser, logout } = useAuth();
  const { dark, setTheme } = useTheme();
  const toast = useToast();
  const { confirm } = useDialog();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [lang, setLang] = useState(user?.language || language);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
    setLang(user?.language || language);
  }, [user, language]);

  const dirty = name !== (user?.name || "") || email !== (user?.email || "") || Boolean(password) || lang !== (user?.language || language);

  const save = async (event) => {
    event.preventDefault();
    setError(null);
    if (!dirty) {
      toast.info(t("settings.noChanges"));
      return;
    }
    setSaving(true);
    try {
      const payload = { name: name.trim(), email: email.trim(), language: lang };
      if (password) payload.password = password;
      await authApi.updateMe(payload);
      await refreshUser();
      setLanguage(lang, true);
      setPassword("");
      toast.success(t("settings.saved"));
    } catch (err) {
      setError(errorMessage(err, t("settings.unknownError")));
    } finally {
      setSaving(false);
    }
  };

  const doLogout = async () => {
    const ok = await confirm({
      title: t("settings.logout"),
      message: t("settings.logoutConfirm"),
      confirmLabel: t("settings.logout"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    await logout();
    navigate("/login", { replace: true });
  };

  const offer = user?.offer;
  const planLabel = offer === "premium" ? t("settings.planPremium") : offer === "basic" ? t("settings.planBasic") : t("settings.planNone");

  const shortcuts = [
    ["discord", t("settings.linkDiscord"), t("settings.linkDiscordDesc"), "/discord"],
    ["bell", t("settings.linkNotifs"), t("settings.linkNotifsDesc"), "/notifications"],
    ["share", t("settings.linkShares"), t("settings.linkSharesDesc"), "/shares"],
    ["transfer", t("settings.linkTransfers"), t("settings.linkTransfersDesc"), "/transfer"],
    ["wallet", t("settings.linkOrders"), t("settings.linkOrdersDesc"), "/orders"],
    ["gift", t("settings.linkOffers"), t("settings.linkOffersDesc"), "/pricing"],
    ["infinity", t("settings.linkInfinityAdd"), t("settings.linkInfinityAddDesc"), "/notos-infinity/new"],
    ["server", t("settings.linkFarm"), t("settings.linkFarmDesc"), "/accounts/new"],
    ["upload", t("settings.linkImport"), t("settings.linkImportDesc"), "/import"],
    ...(user?.isAdmin ? [["shield", t("settings.linkAdmin"), t("settings.linkAdminDesc"), "/admin"]] : []),
  ];

  return (
    <>
      <PageHead eyebrow={t("settings.eyebrow")} title={t("settings.title")} sub={t("settings.subtitle")} />

      <div className="split-grid">
        <div className="stack">
          <Card>
            <div className="card-title" style={{ marginBottom: 4 }}>
              <Icon name="user" size={18} />
              {t("settings.profile")}
            </div>
            <p className="small muted-3" style={{ marginBottom: 16 }}>
              {t("settings.profileDesc")}
            </p>
            <form className="stack-sm" onSubmit={save}>
              <Input label={t("settings.name")} value={name} onChange={(event) => setName(event.target.value)} icon="user" autoComplete="name" />
              <Input label={t("settings.email")} type="email" value={email} onChange={(event) => setEmail(event.target.value)} icon="mail" autoComplete="email" />
              <Input label={t("settings.password")} type="password" placeholder={t("settings.passwordPh")} value={password} onChange={(event) => setPassword(event.target.value)} icon="lock" autoComplete="new-password" />
              <Select
                label={t("settings.language")}
                value={lang}
                onChange={(event) => setLang(event.target.value)}
                options={[
                  { value: "fr", label: "Français" },
                  { value: "en", label: "English" },
                ]}
              />
              {error ? <Banner tone="danger">{error}</Banner> : null}
              <div className="inline">
                <Button type="submit" icon="check" loading={saving}>
                  {saving ? t("settings.saving") : t("settings.save")}
                </Button>
                {dirty ? <Badge tone="warn">{t("settings.noChanges")}</Badge> : null}
              </div>
            </form>
          </Card>

          <Card>
            <div className="card-title" style={{ marginBottom: 4 }}>
              <Icon name="sparkles" size={18} />
              {t("settings.appearance")}
            </div>
            <p className="small muted-3" style={{ marginBottom: 14 }}>
              {t("settings.appearanceDesc")}
            </p>
            <Segmented
              value={dark ? "dark" : "light"}
              onChange={(value) => setTheme(value === "dark")}
              items={[
                { value: "dark", label: t("settings.darkMode"), icon: "moon" },
                { value: "light", label: t("settings.lightMode"), icon: "sun" },
              ]}
            />
            <div className="small muted-3" style={{ marginTop: 10 }}>
              {dark ? t("settings.darkModeDesc") : t("settings.lightModeDesc")}
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <div className="inline" style={{ justifyContent: "space-between" }}>
              <div>
                <div className="eyebrow">{t("settings.plan")}</div>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, marginTop: 4 }}>{planLabel}</div>
                <div className="small muted-3">{user?.email}</div>
              </div>
              <Badge tone={offer === "premium" ? "violet" : offer === "basic" ? "accent" : "muted"}>{planLabel}</Badge>
            </div>
            <div className="inline" style={{ marginTop: 14 }}>
              <Button variant="outline" size="sm" icon="gift" onClick={() => navigate("/pricing")}>
                {t("nav.offers")}
              </Button>
              <Button variant="ghost" size="sm" icon="logout" onClick={doLogout}>
                {t("settings.logout")}
              </Button>
            </div>
          </Card>

          <Card>
            <div className="card-title" style={{ marginBottom: 4 }}>
              <Icon name="compass" size={18} />
              {t("settings.shortcuts")}
            </div>
            <p className="small muted-3" style={{ marginBottom: 12 }}>
              {t("settings.shortcutsDesc")}
            </p>
            <div className="stack-sm">
              {shortcuts.map(([icon, title, desc, to]) => (
                <Link key={to} to={to} className="quick-link">
                  <Icon name={icon} size={18} />
                  <span>
                    <b>{title}</b>
                    <em>{desc}</em>
                  </span>
                  <Icon name="chevronRight" size={16} />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

/* ================================================================== */
/* Discord                                                             */
/* ================================================================== */

export function DiscordPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { confirm } = useDialog();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [linked, setLinked] = useState(false);
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await discordApi.status();
      setLinked(Boolean(res?.linked));
      setUsername(res?.discord?.username || res?.username || "");
    } catch (err) {
      setError(errorMessage(err, t("discord.errorLoad")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const link = async () => {
    setBusy(true);
    try {
      const res = await discordApi.authorize();
      if (res?.authUrl) window.location.href = res.authUrl;
      else toast.error(t("common.error"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(false);
    }
  };

  const unlink = async () => {
    const ok = await confirm({
      title: t("discord.unlink"),
      message: t("discord.unlinkConfirm"),
      confirmLabel: t("discord.unlink"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await discordApi.unlink();
      setLinked(false);
      setUsername("");
      toast.success(t("discord.unlinked"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead eyebrow={t("discord.eyebrow")} title={t("discord.title")} sub={t("discord.subtitle")} />

      <div className="split-grid">
        <Card>
          <div className="card-title" style={{ marginBottom: 14 }}>
            <Icon name="discord" size={18} />
            {t("discord.statusTitle")}
          </div>
          {loading ? (
            <div className="inline muted">
              <Spinner size={18} /> {t("common.loading")}
            </div>
          ) : error ? (
            <Banner tone="danger">
              {error}
              <div className="mt-1">
                <Button variant="outline" size="sm" icon="refresh" onClick={load}>
                  {t("common.retry")}
                </Button>
              </div>
            </Banner>
          ) : (
            <div className="stack-sm">
              <div className="row-card" style={{ background: "var(--panel-2)" }}>
                <span className="acc-glyph" style={{ width: 40, height: 40, borderRadius: 12, color: linked ? "var(--accent)" : "var(--tx-3)", background: linked ? "var(--accent-soft)" : "var(--panel-3)" }}>
                  <Icon name="discord" size={20} />
                </span>
                <div className="row-main">
                  <div className="row-title">{linked ? t("discord.linked") : t("discord.notLinked")}</div>
                  <div className="row-sub">{linked ? t("discord.linkedAs", { name: username || "—" }) : t("discord.subtitle")}</div>
                </div>
                <Badge tone={linked ? "ok" : "muted"} dot>
                  {linked ? t("discord.linkedBadge") : t("discord.notLinked")}
                </Badge>
              </div>
              {linked ? (
                <Button variant="danger" icon="unlink" loading={busy} onClick={unlink}>
                  {t("discord.unlink")}
                </Button>
              ) : (
                <Button icon="discord" loading={busy} onClick={link}>
                  {busy ? t("discord.linking") : t("discord.link")}
                </Button>
              )}
            </div>
          )}
        </Card>

        <Card>
          <div className="card-title" style={{ marginBottom: 12 }}>
            <Icon name="sparkles" size={18} />
            {t("discord.benefitsTitle")}
          </div>
          <div className="stack-sm">
            {["discord.benefit1", "discord.benefit2", "discord.benefit3", "discord.benefit4"].map((key) => (
              <div key={key} className="row-card" style={{ background: "var(--panel-2)" }}>
                <Icon name="checkCircle" size={17} />
                <div className="row-main small">{t(key)}</div>
              </div>
            ))}
            <Banner tone="info">{t("discord.promo")}</Banner>
          </div>
        </Card>
      </div>
    </>
  );
}

/* ================================================================== */
/* Notifications                                                       */
/* ================================================================== */

export function NotificationsPage() {
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [discordEnabled, setDiscordEnabled] = useState(false);
  const [discordLinked, setDiscordLinked] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prefRes, discordRes] = await Promise.allSettled([notificationsApi.get(), discordApi.status()]);
      if (prefRes.status === "fulfilled") {
        const prefs = prefRes.value?.preferences ?? prefRes.value ?? {};
        setEmailEnabled(prefs.emailEnabled !== false);
        setDiscordEnabled(Boolean(prefs.discordEnabled));
      } else {
        throw prefRes.reason;
      }
      if (discordRes.status === "fulfilled") setDiscordLinked(Boolean(discordRes.value?.linked));
    } catch (err) {
      setError(errorMessage(err, t("notifs.errorLoad")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!emailEnabled && !discordEnabled) {
      toast.info(t("notifs.atLeastOne"));
      return;
    }
    if (discordEnabled && !discordLinked) {
      toast.info(t("notifs.discordRequired"));
      return;
    }
    setSaving(true);
    try {
      await notificationsApi.save({ emailEnabled, discordEnabled });
      toast.success(t("notifs.saved"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    const channels = [];
    if (emailEnabled) channels.push("email");
    if (discordEnabled) channels.push("discord");
    if (!channels.length) {
      toast.info(t("notifs.atLeastOne"));
      return;
    }
    setTesting(true);
    try {
      await notificationsApi.test(channels);
      toast.success(t("notifs.testSent"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      <PageHead eyebrow={t("notifs.eyebrow")} title={t("notifs.title")} sub={t("notifs.subtitle")} />

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={90} />
          <Skeleton height={180} />
        </div>
      ) : error ? (
        <Card>
          <Banner tone="danger">{error}</Banner>
          <div className="mt-2">
            <Button variant="outline" icon="refresh" onClick={load}>
              {t("common.retry")}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="split-grid">
          <Card>
            <div className="card-title" style={{ marginBottom: 4 }}>
              <Icon name="bell" size={18} />
              {t("notifs.channels")}
            </div>
            <p className="small muted-3" style={{ marginBottom: 14 }}>
              {t("notifs.channelsDesc")}
            </p>
            <div className="stack-sm">
              <ToggleRow label={t("notifs.email")} hint={t("notifs.emailDesc")} checked={emailEnabled} onChange={setEmailEnabled} />
              <ToggleRow label={t("notifs.discord")} hint={t("notifs.discordDesc")} checked={discordEnabled} onChange={setDiscordEnabled} />
              {!discordLinked ? (
                <Banner tone="warn">
                  {t("notifs.discordWarn")}
                  <div className="mt-1">
                    <Button variant="outline" size="sm" icon="discord" onClick={() => navigate("/discord")}>
                      {t("notifs.linkDiscord")}
                    </Button>
                  </div>
                </Banner>
              ) : null}
              <div className="inline">
                <Button icon="check" loading={saving} onClick={save}>
                  {saving ? t("notifs.saving") : t("notifs.save")}
                </Button>
                <Button variant="outline" icon="send" loading={testing} onClick={test}>
                  {testing ? t("notifs.testing") : t("notifs.test")}
                </Button>
              </div>
            </div>
          </Card>

          <Card>
            <div className="card-title" style={{ marginBottom: 12 }}>
              <Icon name="info" size={18} />
              {t("notifs.infoTitle")}
            </div>
            <div className="stack-sm">
              {["notifs.info1", "notifs.info2", "notifs.info3"].map((key) => (
                <div key={key} className="row-card" style={{ background: "var(--panel-2)" }}>
                  <Icon name="checkCircle" size={17} />
                  <div className="row-main small">{t(key)}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

/* ================================================================== */
/* Import BotFarm                                                      */
/* ================================================================== */

const LOGIN_TYPES = ["google", "facebook", "other"];

export function ImportPage() {
  const { t } = useI18n();
  const toast = useToast();
  const [loginType, setLoginType] = useState("google");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [job, setJob] = useState(null); // { id, loginType }
  const [code, setCode] = useState(null);
  const [codeBusy, setCodeBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [done, setDone] = useState(false);

  const start = async (event) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes("@")) {
      setError(t("import.enterEmail"));
      return;
    }
    if (!password) {
      setError(t("import.enterPassword"));
      return;
    }
    setBusy(true);
    try {
      const res = await importApi.request({ email: email.trim(), password, loginType });
      const id = res?.id ?? res?.requestId ?? res?.importId ?? res?.jobId;
      if (!id) throw new Error(res?.error || res?.message || t("common.error"));
      setJob({ id, loginType });
      setCode(null);
      setStatus(null);
      setDone(false);
      toast.success(t("import.started"));
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setBusy(false);
    }
  };

  const fetchCode = async () => {
    if (!job) return;
    setCodeBusy(true);
    try {
      const res = await importApi.verificationCode(job.id, job.loginType);
      const value = res?.code ?? res?.verificationCode ?? res?.value ?? (typeof res === "string" ? res : null);
      setCode(value ? String(value) : null);
      if (!value) toast.info(res?.message || t("import.codeInstruction"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setCodeBusy(false);
    }
  };

  const refreshStatus = async () => {
    if (!job) return;
    setStatusBusy(true);
    try {
      const res = await importApi.status(job.id);
      setStatus(res);
      const raw = String(res?.status || res?.state || "").toLowerCase();
      if (["done", "completed", "success", "finished"].some((key) => raw.includes(key))) setDone(true);
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setStatusBusy(false);
    }
  };

  const reset = () => {
    setJob(null);
    setCode(null);
    setStatus(null);
    setDone(false);
    setPassword("");
    setError(null);
  };

  const statusText = status ? status.message || status.status || status.state || JSON.stringify(status) : "";

  return (
    <>
      <PageHead eyebrow={t("import.eyebrow")} title={t("import.title")} sub={t("import.subtitle")} />

      <div className="split-grid">
        <div className="stack">
          {done ? (
            <Card>
              <div className="center-box">
                <span className="empty-icon" style={{ color: "var(--ok)", background: "var(--ok-soft)" }}>
                  <Icon name="checkCircle" size={30} />
                </span>
                <div className="empty-title">{t("import.doneTitle")}</div>
                <p className="empty-text">{t("import.doneText")}</p>
                <Button icon="accounts" onClick={() => window.location.assign("/")}>
                  {t("import.finish")}
                </Button>
              </div>
            </Card>
          ) : !job ? (
            <Card>
              <div className="card-title" style={{ marginBottom: 14 }}>
                <Icon name="upload" size={18} />
                {t("import.step1")}
              </div>
              <form className="stack-sm" onSubmit={start}>
                <div>
                  <div className="field-label">{t("import.loginType")}</div>
                  <div className="chip-wrap">
                    {LOGIN_TYPES.map((type) => (
                      <button key={type} type="button" className={`chip ${loginType === type ? "on" : ""}`} onClick={() => setLoginType(type)}>
                        {loginType === type ? <Icon name="check" size={13} /> : null}
                        {t(`import.${type}`)}
                      </button>
                    ))}
                  </div>
                </div>
                <Input label={t("import.email")} type="email" icon="mail" placeholder={t("import.emailPh")} value={email} onChange={(event) => setEmail(event.target.value)} />
                <Input label={t("import.password")} type="password" icon="lock" placeholder={t("import.passwordPh")} value={password} onChange={(event) => setPassword(event.target.value)} />
                {error ? <Banner tone="danger">{error}</Banner> : null}
                <Button type="submit" icon="upload" loading={busy}>
                  {busy ? t("import.starting") : t("import.start")}
                </Button>
              </form>
            </Card>
          ) : (
            <Card>
              <div className="card-title" style={{ marginBottom: 14 }}>
                <Icon name="upload" size={18} />
                {t("import.step2")}
              </div>
              <div className="stack-sm">
                <div className="row-card" style={{ background: "var(--panel-2)" }}>
                  <Icon name="user" size={17} />
                  <div className="row-main">
                    <div className="row-title">{email}</div>
                    <div className="row-sub">{t(`import.${job.loginType}`)}</div>
                  </div>
                  <Badge tone="accent">{t("import.idLabel")} {job.id}</Badge>
                </div>
                <p className="small muted">{t(`import.${job.loginType}Instr`)}</p>
                <div className="inline">
                  <Button variant="outline" icon="key" loading={codeBusy} onClick={fetchCode}>
                    {t("import.fetchCode")}
                  </Button>
                  <Button variant="outline" icon="refresh" loading={statusBusy} onClick={refreshStatus}>
                    {t("import.refreshStatus")}
                  </Button>
                </div>
                {code ? (
                  <div className="row-card" style={{ background: "var(--panel-2)" }}>
                    <Icon name="key" size={17} />
                    <div className="row-main">
                      <div className="row-sub">{t("import.codeLabel")}</div>
                      <div className="row-title mono" style={{ fontSize: 22, letterSpacing: "0.2em" }}>
                        {code}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="copy"
                      onClick={() => {
                        navigator.clipboard?.writeText(code).then(() => toast.success(t("common.copied"))).catch(() => {});
                      }}
                    >
                      {t("common.copy")}
                    </Button>
                  </div>
                ) : null}
                {status ? (
                  <Banner tone={done ? "ok" : "info"}>
                    <strong>{t("import.statusLabel")} : </strong>
                    {statusText}
                  </Banner>
                ) : null}
                <div className="inline">
                  <Button variant="ghost" icon="arrowLeft" onClick={reset}>
                    {t("common.back")}
                  </Button>
                  <Button variant="ghost" icon="check" onClick={() => setDone(true)}>
                    {t("import.finish")}
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>

        <div className="stack">
          <Card>
            <div className="card-title" style={{ marginBottom: 12 }}>
              <Icon name="shield" size={18} />
              {t("import.security")}
            </div>
            <div className="stack-sm">
              {["import.step1", "import.step2", "import.doneTitle"].map((key, index) => (
                <div key={key} className="row-card" style={{ background: "var(--panel-2)" }}>
                  <span className="badge badge-accent">{index + 1}</span>
                  <div className="row-main small">{t(key)}</div>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <div className="card-title" style={{ marginBottom: 12 }}>
              <Icon name="info" size={18} />
              {t("import.instructions")}
            </div>
            <ol className="tutorial-list">
              <li>{t("import.googleInstr")}</li>
              <li>{t("import.facebookInstr")}</li>
              <li>{t("import.otherInstr")}</li>
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

/* ================================================================== */
/* Offres, paiement, commandes                                         */
/* ================================================================== */

export function PricingPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const open = (url) => window.open(url, "_blank", "noopener,noreferrer");

  const offers = [
    { key: "basic", icon: "server", title: t("offers.farmTitle"), text: t("offers.farmText"), tone: "muted" },
    { key: "premium", icon: "sparkles", title: t("offers.slotsTitle"), text: t("offers.slotsText"), tone: "violet" },
  ];

  return (
    <>
      <PageHead eyebrow={t("offers.eyebrow")} title={t("offers.title")} sub={t("offers.subtitle")} />

      <Banner tone="info" className="mb-2">
        {t("offers.text")}
      </Banner>

      <div className="split-grid">
        {offers.map((offer) => (
          <Card key={offer.key}>
            <div className="inline" style={{ justifyContent: "space-between", marginBottom: 12 }}>
              <span className="inf-sec-icon">
                <Icon name={offer.icon} size={20} />
              </span>
              {user?.offer === offer.key ? <Badge tone={offer.tone === "violet" ? "violet" : "accent"}>{t("settings.plan")}</Badge> : null}
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, marginBottom: 6 }}>{offer.title}</div>
            <p className="small muted" style={{ marginBottom: 16 }}>
              {offer.text}
            </p>
            <div className="inline">
              <Button icon="external" onClick={() => open("https://notosapp.com/pricing")}>
                {t("offers.open")}
              </Button>
              <Button variant="ghost" icon="user" onClick={() => open("https://notosapp.com/member")}>
                {t("offers.member")}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-2">
        <div className="inline" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div className="card-title">{t("offers.checkout")}</div>
            <p className="small muted-3" style={{ marginTop: 4 }}>
              {t("offers.checkoutText")}
            </p>
          </div>
          <Button variant="outline" iconRight="arrowRight" onClick={() => navigate("/checkout")}>
            {t("offers.checkoutBtn")}
          </Button>
        </div>
      </Card>
    </>
  );
}

export function CheckoutPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const open = (url) => window.open(url, "_blank", "noopener,noreferrer");

  return (
    <>
      <PageHead
        eyebrow={t("offers.eyebrow")}
        title={t("offers.checkout")}
        sub={t("offers.checkoutText")}
        actions={
          <Button variant="outline" icon="arrowLeft" onClick={() => navigate("/pricing")}>
            {t("common.back")}
          </Button>
        }
      />
      <Card style={{ maxWidth: 680 }}>
        <div className="stack-sm">
          <div className="row-card" style={{ background: "var(--panel-2)" }}>
            <Icon name="user" size={18} />
            <div className="row-main">
              <div className="row-title">{user?.name || user?.email}</div>
              <div className="row-sub">{user?.email}</div>
            </div>
            <Badge tone={user?.offer === "premium" ? "violet" : user?.offer === "basic" ? "accent" : "muted"}>
              {user?.offer === "premium" ? t("settings.planPremium") : user?.offer === "basic" ? t("settings.planBasic") : t("settings.planNone")}
            </Badge>
          </div>
          <Banner tone="info">{t("offers.checkoutText")}</Banner>
          <div className="inline">
            <Button icon="external" onClick={() => open("https://notosapp.com/member")}>
              {t("offers.member")}
            </Button>
            <Button variant="outline" icon="external" onClick={() => open("https://notosapp.com/pricing")}>
              {t("offers.open")}
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}

export function OrdersPage() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orders, setOrders] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ordersApi.list();
      setOrders(extractList(res, ["orders"]));
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHead
        eyebrow={t("orders.eyebrow")}
        title={t("orders.title")}
        sub={t("orders.subtitle")}
        actions={
          <Button variant="outline" icon="refresh" onClick={load} loading={loading}>
            {t("common.refresh")}
          </Button>
        }
      />

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={76} />
          <Skeleton height={76} />
        </div>
      ) : error ? (
        <Card>
          <Banner tone="danger">{error}</Banner>
          <div className="mt-2">
            <Button variant="outline" icon="refresh" onClick={load}>
              {t("common.retry")}
            </Button>
          </div>
        </Card>
      ) : orders.length === 0 ? (
        <EmptyState
          icon="wallet"
          title={t("orders.empty")}
          text={t("orders.emptyText")}
          action={
            <Button icon="gift" onClick={() => window.open("https://notosapp.com/pricing", "_blank", "noopener,noreferrer")}>
              {t("orders.cta")}
            </Button>
          }
        />
      ) : (
        <div className="stack-sm">
          {orders.map((order, index) => {
            const raw = String(order.status || "").toLowerCase();
            const paid = ["paid", "completed", "success", "active"].some((key) => raw.includes(key));
            const date = order.createdAt || order.created_at || order.date || order.paidAt;
            return (
              <Card key={order.id ?? order.orderId ?? index}>
                <div className="inline" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                  <div className="inline">
                    <span className="acc-glyph off" style={{ width: 40, height: 40, borderRadius: 12 }}>
                      <Icon name="wallet" size={19} />
                    </span>
                    <div>
                      <b>
                        {t("orders.order", { id: order.id ?? order.orderId ?? order.reference ?? index + 1 })}
                      </b>
                      <div className="small muted-3">
                        {order.description || order.plan || order.offer || order.product || "—"}
                        {date ? ` · ${formatShortDate(date)}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="inline">
                    {order.amount != null ? <Badge tone="muted">{order.amount} {order.currency || "€"}</Badge> : null}
                    <Badge tone={paid ? "ok" : "warn"} dot>
                      {paid ? t("orders.statusPaid") : order.status || t("transfer.pending")}
                    </Badge>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
