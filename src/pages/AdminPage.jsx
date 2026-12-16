import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { useDialog } from "@/lib/dialog";
import { errorMessage } from "@/lib/api";
import { adminApi, discordApi } from "@/lib/endpoints";
import { Badge, Banner, Button, Card, EmptyState, Input, PageHead, Skeleton, Spinner, Switch } from "@/components/ui";
import { extractList } from "@/lib/useAsync";
import { formatShortDate, normalizeText } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Onglet utilisateurs                                                 */
/* ------------------------------------------------------------------ */

function UsersTab({ t, toast, confirm }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.users();
      setUsers(extractList(res, ["users"]));
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return users;
    return users.filter((user) => normalizeText(user.email).includes(q) || String(user.id).includes(q));
  }, [users, query]);

  const draftOf = (user) => drafts[user.id] ?? { accountMax: user.accountMax ?? 0, isAdmin: Boolean(user.isAdmin) };

  const setDraft = (user, patch) => {
    setDrafts((prev) => ({ ...prev, [user.id]: { ...draftOf(user), ...patch } }));
  };

  const save = async (user) => {
    const draft = draftOf(user);
    setBusy(`save-${user.id}`);
    try {
      await adminApi.updateUser(user.id, { accountMax: Number(draft.accountMax) || 0, isAdmin: Boolean(draft.isAdmin) });
      toast.success(t("admin.userUpdated"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (user) => {
    const ok = await confirm({
      title: t("admin.deleteUserTitle"),
      message: t("admin.deleteUserText", { email: user.email }),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    setBusy(`del-${user.id}`);
    try {
      await adminApi.deleteUser(user.id);
      toast.success(t("admin.deleted"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <div className="input-icon" style={{ marginBottom: 14 }}>
        <Icon name="search" size={17} />
        <input className="input" placeholder={t("admin.filterUsers")} value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {loading ? (
        <div className="stack-sm">
          <Skeleton height={64} />
          <Skeleton height={64} />
          <Skeleton height={64} />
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
      ) : filtered.length === 0 ? (
        <EmptyState icon="users" title={t("admin.empty")} />
      ) : (
        <div className="stack-sm">
          {filtered.map((user) => {
            const draft = draftOf(user);
            return (
              <div key={user.id} className="member-row">
                <div className="inline" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                  <div className="inline">
                    <span className="acc-glyph off" style={{ width: 38, height: 38, borderRadius: 11 }}>
                      <Icon name="user" size={18} />
                    </span>
                    <div>
                      <b>{user.email}</b>
                      <div className="small muted-3">
                        #{user.id}
                        {user.name ? ` · ${user.name}` : ""}
                      </div>
                    </div>
                    {draft.isAdmin ? <Badge tone="warn">{t("admin.isAdmin")}</Badge> : null}
                    {user.offer ? <Badge tone={user.offer === "premium" ? "violet" : "muted"}>{user.offer}</Badge> : null}
                  </div>
                  <div className="inline" style={{ alignItems: "flex-end" }}>
                    <div style={{ width: 110 }}>
                      <Input label={t("admin.maxAccounts")} type="number" value={draft.accountMax} onChange={(event) => setDraft(user, { accountMax: event.target.value })} />
                    </div>
                    <label className="check-inline" style={{ paddingBottom: 10 }}>
                      <input type="checkbox" checked={draft.isAdmin} onChange={(event) => setDraft(user, { isAdmin: event.target.checked })} />
                      <span>{t("admin.isAdmin")}</span>
                    </label>
                    <Button size="sm" icon="check" loading={busy === `save-${user.id}`} onClick={() => save(user)}>
                      {t("admin.saveUser")}
                    </Button>
                    <Button size="sm" variant="danger" icon="trash" loading={busy === `del-${user.id}`} onClick={() => remove(user)}>
                      {t("common.delete")}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Onglet comptes                                                      */
/* ------------------------------------------------------------------ */

function AccountsTab({ t, toast, confirm }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([]);
  const [months, setMonths] = useState(1);
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.accounts();
      setAccounts(extractList(res, ["accounts"]));
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return accounts;
    return accounts.filter((acc) => String(acc.iggId ?? "").includes(q) || normalizeText(acc.ownerEmail).includes(q));
  }, [accounts, query]);

  const keyOf = (acc) => acc.id ?? acc.iggId;

  const toggle = (key) => {
    setSelected((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  };

  const run = async (label, fn) => {
    setBusy(label);
    try {
      await fn();
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  const renew = () =>
    run("renew", async () => {
      await adminApi.bulkRenew(selected, Math.max(1, Number(months) || 1));
      toast.success(t("admin.renewed", { count: selected.length, months }));
      setSelected([]);
    });

  const manage = (action) =>
    run(action, async () => {
      await adminApi.bulkManage(selected, action, null);
      toast.success(t("admin.bulkApplied", { action, count: selected.length }));
      setSelected([]);
    });

  const remove = async (acc) => {
    const ok = await confirm({
      title: t("admin.deleteAccountTitle"),
      message: t("admin.deleteAccountText", { iggId: acc.iggId }),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    run(`del-${acc.id}`, async () => {
      await adminApi.deleteAccount(acc.id);
      toast.success(t("admin.deleted"));
    });
  };

  return (
    <Card>
      <div className="input-icon" style={{ marginBottom: 12 }}>
        <Icon name="search" size={17} />
        <input className="input" placeholder={t("admin.filterAccounts")} value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>

      {selected.length ? (
        <div className="bulk-bar">
          <Badge tone="accent">{t("admin.selected", { count: selected.length })}</Badge>
          <div style={{ width: 90 }}>
            <Input label={t("admin.months")} type="number" min={1} value={months} onChange={(event) => setMonths(event.target.value)} />
          </div>
          <Button size="sm" icon="calendar" loading={busy === "renew"} onClick={renew}>
            {t("admin.renew")}
          </Button>
          <Button size="sm" variant="outline" icon="play" loading={busy === "start"} onClick={() => manage("start")}>
            {t("admin.start")}
          </Button>
          <Button size="sm" variant="outline" icon="stop" loading={busy === "stop"} onClick={() => manage("stop")}>
            {t("admin.stop")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
            {t("common.cancel")}
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={60} />
          <Skeleton height={60} />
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
      ) : filtered.length === 0 ? (
        <EmptyState icon="server" title={t("admin.empty")} />
      ) : (
        <div className="stack-sm">
          {filtered.map((acc) => {
            const key = keyOf(acc);
            const active = selected.includes(key);
            return (
              <div key={String(key)} className={`member-row ${active ? "marked" : ""}`}>
                <div className="inline" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <button type="button" className="check-inline" onClick={() => toggle(key)} aria-pressed={active}>
                    <span className="check-box">{active ? <Icon name="check" size={14} /> : null}</span>
                    <span>
                      <b>IGG {acc.iggId}</b>
                      <span className="small muted-3" style={{ display: "block" }}>
                        {acc.ownerEmail || "—"}
                        {acc.expiryDate ? ` · ${formatShortDate(acc.expiryDate)}` : ""}
                      </span>
                    </span>
                  </button>
                  <div className="inline">
                    {acc.offer ? <Badge tone={acc.offer === "premium" ? "violet" : "muted"}>{acc.offer}</Badge> : null}
                    {acc.status ? <Badge tone="muted">{acc.status}</Badge> : null}
                    {acc.id !== undefined ? (
                      <Button size="sm" variant="danger" icon="trash" loading={busy === `del-${acc.id}`} onClick={() => remove(acc)}>
                        {t("admin.deleteAccount")}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Onglet licences                                                     */
/* ------------------------------------------------------------------ */

function LicensesTab({ t, toast }) {
  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [count, setCount] = useState(1);
  const [prefix, setPrefix] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [batch, setBatch] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.licenses();
      setLicenses(extractList(res, ["licenses"]));
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const generate = async () => {
    setCreating(true);
    try {
      const res = await adminApi.createLicenses({
        count: Math.max(1, Number(count) || 1),
        description: description.trim(),
        prefix: prefix.trim() || undefined,
      });
      const created = extractList(res, ["licenses"]).map((item) => (typeof item === "string" ? item : item.code || item.key || JSON.stringify(item)));
      setBatch(created);
      toast.success(t("admin.licensesCreated", { count: created.length }));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="stack">
      <Card>
        <div className="card-title" style={{ marginBottom: 12 }}>
          <Icon name="key" size={18} />
          {t("admin.licensesTitle")}
        </div>
        <div className="form-grid">
          <div className="span-1">
            <Input label={t("admin.quantity")} type="number" min={1} value={count} onChange={(event) => setCount(event.target.value)} />
          </div>
          <div className="span-1">
            <Input label={t("admin.prefix")} placeholder={t("admin.prefixPh")} value={prefix} onChange={(event) => setPrefix(event.target.value)} />
          </div>
          <div className="span-2">
            <Input label={t("admin.description")} value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
        </div>
        <div className="inline" style={{ marginTop: 12 }}>
          <Button icon="plus" loading={creating} onClick={generate}>
            {t("admin.generate")}
          </Button>
        </div>
        {batch.length ? (
          <div style={{ marginTop: 14 }}>
            <div className="inline" style={{ justifyContent: "space-between", marginBottom: 6 }}>
              <span className="small muted-3">{t("admin.lastBatch", { count: batch.length })}</span>
              <Button
                variant="ghost"
                size="sm"
                icon="copy"
                onClick={() => navigator.clipboard?.writeText(batch.join(" ")).then(() => toast.success(t("common.copied"))).catch(() => {})}
              >
                {t("common.copy")}
              </Button>
            </div>
            <pre className="log-box" style={{ maxHeight: 180 }}>
              {batch.join("\n")}
            </pre>
          </div>
        ) : null}
      </Card>

      <Card>
        <div className="card-title" style={{ marginBottom: 12 }}>
          <Icon name="archive" size={18} />
          {t("admin.existingLicenses")}
        </div>
        {loading ? (
          <Skeleton height={80} />
        ) : error ? (
          <Banner tone="danger">{error}</Banner>
        ) : licenses.length === 0 ? (
          <EmptyState icon="key" title={t("admin.empty")} />
        ) : (
          <pre className="log-box" style={{ maxHeight: 360 }}>
            {JSON.stringify(licenses, null, 2)}
          </pre>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Onglet maintenance                                                  */
/* ------------------------------------------------------------------ */

function MaintenanceTab({ t, toast, confirm }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [until, setUntil] = useState(null);
  const [duration, setDuration] = useState("");
  const [busy, setBusy] = useState(null);
  const [discordStats, setDiscordStats] = useState(null);
  const [enforce, setEnforce] = useState(false);
  const [statsError, setStatsError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [maint, stats] = await Promise.allSettled([adminApi.maintenance(), discordApi.adminStats()]);
      if (maint.status === "fulfilled") {
        const data = maint.value?.maintenance ?? maint.value ?? {};
        setEnabled(Boolean(data.enabled));
        setUntil(data.until || data.endsAt || null);
      } else {
        throw maint.reason;
      }
      if (stats.status === "fulfilled") {
        const data = stats.value ?? {};
        setDiscordStats(data);
        setEnforce(Boolean(data.enforcementEnabled ?? data.enforced ?? data.enforcement ?? false));
      } else {
        setStatsError(errorMessage(stats.reason, t("common.error")));
      }
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const applyMaintenance = async (next) => {
    setBusy("maint");
    try {
      await adminApi.setMaintenance(next, next && duration ? Number(duration) : undefined);
      toast.success(t("admin.maintenanceUpdated"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  const disconnectAll = async () => {
    const ok = await confirm({
      title: t("admin.disconnectTitle"),
      message: t("admin.disconnectText"),
      confirmLabel: t("admin.disconnectAll"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    setBusy("disconnect");
    try {
      await adminApi.disconnectAll();
      toast.success(t("admin.disconnected"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  const rebuild = async (missing) => {
    const ok = await confirm({
      title: missing ? t("admin.rebuildMissing") : t("admin.rebuildAll"),
      message: t("admin.rebuildConfirm"),
      confirmLabel: t("common.confirm"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    setBusy(missing ? "rebuild-missing" : "rebuild-all");
    try {
      await (missing ? adminApi.rebuildKeysMissing() : adminApi.rebuildKeys());
      toast.success(t("admin.rebuildDone"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  const toggleEnforce = async (next) => {
    setBusy("enforce");
    try {
      await discordApi.adminEnforcement(next);
      setEnforce(next);
      toast.success(t("admin.discordUpdated"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="stack-sm">
        <Skeleton height={120} />
        <Skeleton height={120} />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <Banner tone="danger">{error}</Banner>
        <div className="mt-2">
          <Button variant="outline" icon="refresh" onClick={load}>
            {t("common.retry")}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="split-grid">
      <div className="stack">
        <Card>
          <div className="card-title" style={{ marginBottom: 4 }}>
            <Icon name="tool" size={18} />
            {t("admin.maintenanceTitle")}
          </div>
          <p className="small muted-3" style={{ marginBottom: 14 }}>
            {t("admin.maintenanceDesc")}
          </p>
          <div className="stack-sm">
            <div className="inline" style={{ justifyContent: "space-between" }}>
              <div>
                <b>{t("admin.state")}</b>
                <div className="small muted-3">{until ? t("admin.until", { date: formatShortDate(until) }) : t("admin.stateOff")}</div>
              </div>
              <Badge tone={enabled ? "warn" : "ok"} dot>
                {enabled ? t("admin.stateOn") : t("admin.stateOff")}
              </Badge>
            </div>
            <div className="inline" style={{ alignItems: "flex-end" }}>
              <div style={{ width: 150 }}>
                <Input label={t("admin.duration")} type="number" min={1} value={duration} onChange={(event) => setDuration(event.target.value)} />
              </div>
              {enabled ? (
                <Button variant="outline" icon="play" loading={busy === "maint"} onClick={() => applyMaintenance(false)}>
                  {t("admin.stateOff")}
                </Button>
              ) : (
                <Button icon="alert" loading={busy === "maint"} onClick={() => applyMaintenance(true)}>
                  {t("admin.enableMaintenance")}
                </Button>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <div className="card-title" style={{ marginBottom: 12 }}>
            <Icon name="refresh" size={18} />
            {t("admin.rebuildTitle")}
          </div>
          <p className="small muted-3" style={{ marginBottom: 12 }}>
            {t("admin.rebuildHint")}
          </p>
          <div className="inline">
            <Button variant="outline" icon="refresh" loading={busy === "rebuild-missing"} onClick={() => rebuild(true)}>
              {t("admin.rebuildMissing")}
            </Button>
            <Button variant="ghost" icon="refresh" loading={busy === "rebuild-all"} onClick={() => rebuild(false)}>
              {t("admin.rebuildAll")}
            </Button>
          </div>
        </Card>

        <Card>
          <div className="card-title" style={{ marginBottom: 12 }}>
            <Icon name="alert" size={18} />
            {t("admin.disconnectAll")}
          </div>
          <Button variant="danger" icon="logout" loading={busy === "disconnect"} onClick={disconnectAll}>
            {t("admin.disconnectAll")}
          </Button>
        </Card>
      </div>

      <Card>
        <div className="card-title" style={{ marginBottom: 12 }}>
          <Icon name="discord" size={18} />
          {t("admin.discordTitle")}
        </div>
        {statsError ? (
          <Banner tone="warn">{statsError}</Banner>
        ) : (
          <div className="stack-sm">
            <div className="row-card" style={{ background: "var(--panel-2)" }}>
              <Icon name="users" size={17} />
              <div className="row-main">
                <div className="row-title">{t("admin.discordLinked")}</div>
                <div className="row-sub">{String(discordStats?.linked ?? discordStats?.linkedUsers ?? discordStats?.linkedCount ?? "—")}</div>
              </div>
            </div>
            <div className="row-card" style={{ background: "var(--panel-2)" }}>
              <Icon name="shield" size={17} />
              <div className="row-main">
                <div className="row-title">{t("admin.discordVerified")}</div>
                <div className="row-sub">{String(discordStats?.verified ?? discordStats?.verifiedUsers ?? discordStats?.verifiedCount ?? "—")}</div>
              </div>
            </div>
            {discordStats && typeof discordStats === "object" ? (
              <details>
                <summary className="small muted-3" style={{ cursor: "pointer" }}>
                  {t("admin.discordTitle")}
                </summary>
                <pre className="log-box" style={{ maxHeight: 200, marginTop: 8 }}>
                  {JSON.stringify(discordStats, null, 2)}
                </pre>
              </details>
            ) : null}
            <div className="inline" style={{ justifyContent: "space-between" }}>
              <div>
                <b>{t("admin.discordEnforce")}</b>
                <div className="small muted-3">{t("admin.discordEnforceHint")}</div>
              </div>
              <Switch label={t("admin.discordEnforce")} checked={enforce} disabled={busy === "enforce"} onChange={toggleEnforce} />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page d'administration                                               */
/* ------------------------------------------------------------------ */

export default function AdminPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { confirm } = useDialog();
  const [tab, setTab] = useState("users");

  const tabs = [
    ["users", "users", t("admin.tabUsers")],
    ["accounts", "server", t("admin.tabAccounts")],
    ["licenses", "key", t("admin.tabLicenses")],
    ["maintenance", "tool", t("admin.tabMaintenance")],
    ["discord", "discord", t("admin.tabDiscord")],
  ];

  return (
    <>
      <PageHead eyebrow={t("admin.eyebrow")} title={t("admin.title")} sub={t("admin.subtitle")} />

      <div className="toolbar">
        <div className="seg" role="tablist" style={{ flexWrap: "wrap" }}>
          {tabs.map(([key, icon, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={`seg-item ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
              <Icon name={icon} size={16} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "users" ? <UsersTab t={t} toast={toast} confirm={confirm} /> : null}
      {tab === "accounts" ? <AccountsTab t={t} toast={toast} confirm={confirm} /> : null}
      {tab === "licenses" ? <LicensesTab t={t} toast={toast} /> : null}
      {tab === "maintenance" ? <MaintenanceTab t={t} toast={toast} confirm={confirm} /> : null}
      {tab === "discord" ? <MaintenanceTab t={t} toast={toast} confirm={confirm} /> : null}
    </>
  );
}
