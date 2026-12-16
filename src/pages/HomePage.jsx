import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { useDialog } from "@/lib/dialog";
import { errorMessage } from "@/lib/api";
import { classicApi, infinityApi, sharesApi } from "@/lib/endpoints";
import { Badge, Button, Card, EmptyState, Input, Modal, PageHead, Segmented, Skeleton, Stat, Banner } from "@/components/ui";
import { daysUntil, expiryTone, formatShortDate, normalizeText } from "@/lib/format";
import { extractList } from "@/lib/useAsync";

/* ------------------------------------------------------------------ */
/* Carte d'un compte Notos Infinity                                    */
/* ------------------------------------------------------------------ */

function infinityStatus(acc, appOnline, t) {
  if (acc.locked) return { key: "locked", label: t("home.slotExpired"), tone: "danger" };
  const state = acc.state || acc.status || "";
  if (state === "Connected" || state === "Connecting" || state === "Running") return { key: "on", label: acc.status || t("home.statusConnected"), tone: "ok" };
  if (state === "Error") return { key: "error", label: acc.status || t("home.statusError"), tone: "danger" };
  if (state === "Starting") return { key: "on", label: acc.status || t("home.statusStarting"), tone: "warn" };
  if (state === "Stopping") return { key: "on", label: acc.status || t("home.statusStopping"), tone: "warn" };
  return { key: "off", label: acc.status || (appOnline ? t("home.statusStopped") : "—"), tone: "muted" };
}

function InfinityCard({ acc, appOnline, busy, onOpen, onPower, onRemove, t }) {
  const status = infinityStatus(acc, appOnline, t);
  const running = status.key === "on";
  const days = acc.expiresAt ? daysUntil(acc.expiresAt) : null;
  const tone = expiryTone(acc.expiresAt, acc.locked);
  const showExpiry = acc.expiresAt && days !== null;

  return (
    <div
      role="button"
      tabIndex={0}
      className={`acc-card ${acc.locked ? "locked" : ""}`}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="acc-top">
        <span className={`acc-glyph ${acc.locked ? "warn" : status.key === "off" ? "off" : ""}`}>
          <Icon name={acc.locked ? "lock" : "infinity"} size={24} />
        </span>
        <div className="acc-names">
          <div className="acc-name">{acc.name || acc.igg}</div>
          <div className="acc-igg">
            IGG {acc.igg}
            {acc.platform ? ` · ${acc.platform}` : ""}
          </div>
        </div>
        {acc.canRemove ? (
          <button
            type="button"
            className="btn-icon"
            style={{ width: 34, height: 34 }}
            aria-label={t("home.remove")}
            title={t("home.remove")}
            onClick={(event) => {
              event.stopPropagation();
              onRemove();
            }}
          >
            <Icon name="trash" size={17} />
          </button>
        ) : null}
      </div>

      <div className="acc-meta">
        <Badge tone={status.tone} dot pulse={running}>
          {status.label}
        </Badge>
        {showExpiry ? (
          <Badge tone={tone === "muted" ? "muted" : tone}>
            <Icon name="calendar" size={12} />
            {days <= 7 && days >= 0 ? t("home.expiresSoon", { date: formatShortDate(acc.expiresAt), count: days }) : t("home.expires", { date: formatShortDate(acc.expiresAt) })}
          </Badge>
        ) : null}
      </div>

      <div className="acc-actions">
        {!acc.locked && appOnline ? (
          <button
            type="button"
            className={`power-btn ${running ? "power-run" : "power-start"}`}
            aria-label={running ? t("home.stop") : t("home.start")}
            title={running ? t("home.stop") : t("home.start")}
            disabled={busy}
            onClick={(event) => {
              event.stopPropagation();
              onPower(!running);
            }}
            onDoubleClick={(event) => event.stopPropagation()}
          >
            {busy ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <Icon name={running ? "stop" : "play"} size={16} />}
          </button>
        ) : null}
        <span className="grow" />
        <span className="small muted-3 inline">
          {t("home.open")}
          <Icon name="chevronRight" size={15} />
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Carte d'un compte BotFarm classique                                 */
/* ------------------------------------------------------------------ */

function classicStatus(acc, t) {
  const raw = String(acc.status || acc.state || "").toLowerCase();
  if (["running", "online", "connected", "started", "active"].some((key) => raw.includes(key))) return { on: true, label: t("home.statusConnected"), tone: "ok" };
  if (raw.includes("start")) return { on: true, label: t("home.statusStarting"), tone: "warn" };
  if (raw.includes("stop")) return { on: false, label: t("home.statusStopping"), tone: "warn" };
  if (raw.includes("error")) return { on: false, label: t("home.statusError"), tone: "danger" };
  return { on: false, label: t("home.statusStopped"), tone: "muted" };
}

function classicId(acc) {
  return acc.iggId ?? acc.igg ?? acc.id ?? "";
}

function ClassicCard({ acc, busy, onOpen, onPower, onRemove, t }) {
  const status = classicStatus(acc, t);
  const igg = classicId(acc);
  const offer = String(acc.offer || acc.plan || acc.planType || "").toLowerCase();
  const tone = expiryTone(acc.expiresAt, false);
  return (
    <div
      role="button"
      tabIndex={0}
      className="acc-card"
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="acc-top">
        <span className={`acc-glyph ${status.on ? "" : "off"}`}>
          <Icon name="server" size={22} />
        </span>
        <div className="acc-names">
          <div className="acc-name">{acc.name || acc.accountName || igg}</div>
          <div className="acc-igg">IGG {igg}</div>
        </div>
        <button
          type="button"
          className="btn-icon"
          style={{ width: 34, height: 34 }}
          aria-label={t("classic.deleteTitle")}
          title={t("classic.deleteTitle")}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
        >
          <Icon name="trash" size={17} />
        </button>
      </div>
      <div className="acc-meta">
        <Badge tone={status.tone} dot pulse={status.on}>
          {status.label}
        </Badge>
        {offer ? <Badge tone={offer === "premium" ? "violet" : "muted"}>{offer === "premium" ? "Premium" : "Basic"}</Badge> : null}
        {acc.expiresAt ? (
          <Badge tone={tone === "muted" ? "muted" : tone}>
            <Icon name="calendar" size={12} />
            {t("home.expires", { date: formatShortDate(acc.expiresAt) })}
          </Badge>
        ) : null}
      </div>
      <div className="acc-actions">
        <button
          type="button"
          className={`power-btn ${status.on ? "power-run" : "power-start"}`}
          aria-label={status.on ? t("home.stop") : t("home.start")}
          title={status.on ? t("home.stop") : t("home.start")}
          disabled={busy}
          onClick={(event) => {
            event.stopPropagation();
            onPower(!status.on);
          }}
        >
          {busy ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <Icon name={status.on ? "stop" : "play"} size={16} />}
        </button>
        <span className="grow" />
        <span className="small muted-3 inline">
          {t("common.edit")}
          <Icon name="chevronRight" size={15} />
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page principale                                                     */
/* ------------------------------------------------------------------ */

export default function HomePage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm, alert } = useDialog();

  const [tab, setTab] = useState(() => {
    try {
      return sessionStorage.getItem("notos_home_tab") === "farm" ? "farm" : "infinity";
    } catch {
      return "infinity";
    }
  });
  const changeTab = (value) => {
    setTab(value);
    try {
      sessionStorage.setItem("notos_home_tab", value);
    } catch {
      /* rien */
    }
  };

  const [inf, setInf] = useState({ accounts: [], appOnline: true, slots: null, canAdd: true });
  const [infLoading, setInfLoading] = useState(true);
  const [infError, setInfError] = useState(null);
  const [busyInf, setBusyInf] = useState({});

  const [classic, setClassic] = useState([]);
  const [shared, setShared] = useState([]);
  const [classicLoading, setClassicLoading] = useState(true);
  const [busyClassic, setBusyClassic] = useState({});
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferList, setTransferList] = useState([]);
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);

  const [query, setQuery] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const alive = useRef(true);
  useEffect(() => () => {
    alive.current = false;
  }, []);

  const loadInfinity = useCallback(
    async (silent = false) => {
      if (!silent) setInfLoading(true);
      try {
        const data = await infinityApi.accounts();
        if (!alive.current) return;
        if (data && Array.isArray(data.accounts)) {
          setInf({
            accounts: data.accounts,
            appOnline: data.appOnline !== false,
            slots: data.slots || null,
            canAdd: data.canAdd !== false,
          });
          setInfError(null);
        } else {
          setInfError((data && data.error) || t("inf.unavailable"));
        }
      } catch (err) {
        if (!alive.current) return;
        setInfError(errorMessage(err, t("inf.unavailable")));
      } finally {
        if (alive.current) setInfLoading(false);
      }
    },
    [t]
  );

  const loadClassic = useCallback(async () => {
    setClassicLoading(true);
    const [accountsRes, sharedRes] = await Promise.allSettled([classicApi.accounts(), sharesApi.sharedWithMe()]);
    if (!alive.current) return;
    if (accountsRes.status === "fulfilled") setClassic(extractList(accountsRes.value, ["accounts", "statuses"]));
    if (sharedRes.status === "fulfilled") setShared(extractList(sharedRes.value, ["sharedAccounts", "accounts"]));
    setClassicLoading(false);
  }, []);

  useEffect(() => {
    loadInfinity(false);
    loadClassic();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadInfinity(true);
        loadClassic();
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [loadInfinity, loadClassic, refreshTick]);

  const filteredInf = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return inf.accounts;
    return inf.accounts.filter((acc) => normalizeText(acc.name).includes(q) || String(acc.igg).includes(q));
  }, [inf.accounts, query]);

  const filteredClassic = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return classic;
    return classic.filter((acc) => normalizeText(acc.name || acc.accountName).includes(q) || String(classicId(acc)).includes(q));
  }, [classic, query]);

  const stats = useMemo(() => {
    const active = inf.accounts.filter((acc) => {
      const status = infinityStatus(acc, inf.appOnline, t);
      return status.key === "on";
    }).length;
    const expiring = inf.accounts.filter((acc) => {
      const d = acc.expiresAt ? daysUntil(acc.expiresAt) : null;
      return d !== null && d <= 7 && d >= 0;
    }).length;
    return { active, expiring, total: inf.accounts.length + classic.length };
  }, [inf, classic, t]);

  const powerInfinity = async (acc, start) => {
    setBusyInf((prev) => ({ ...prev, [acc.igg]: true }));
    try {
      await infinityApi.power(acc.igg, start);
      await loadInfinity(true);
    } catch (err) {
      await alert({ title: t("home.startStopFailed"), message: errorMessage(err, t("home.startStopFailed")) });
    } finally {
      setBusyInf((prev) => {
        const next = { ...prev };
        delete next[acc.igg];
        return next;
      });
    }
  };

  const removeInfinity = async (acc) => {
    const ok = await confirm({
      title: t("home.removeTitle"),
      message: t("home.removeText", { name: acc.name || acc.igg }),
      confirmLabel: t("home.remove"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await infinityApi.remove(acc.igg);
      if (res && res.ok === false) throw new Error(res.error || t("home.removeFailed"));
      toast.success(t("home.removed"));
      setInf((prev) => ({ ...prev, accounts: prev.accounts.filter((item) => item.igg !== acc.igg) }));
      loadInfinity(true);
    } catch (err) {
      toast.error(errorMessage(err, t("home.removeFailed")));
    }
  };

  const powerClassic = async (acc, start) => {
    const igg = classicId(acc);
    setBusyClassic((prev) => ({ ...prev, [igg]: true }));
    try {
      if (start) await classicApi.start(igg);
      else await classicApi.stop(igg);
      toast.success(start ? t("classic.started") : t("classic.stoppedMsg"));
      await loadClassic();
    } catch (err) {
      toast.error(errorMessage(err, start ? t("classic.startFailed") : t("classic.stopFailed")));
    } finally {
      setBusyClassic((prev) => {
        const next = { ...prev };
        delete next[igg];
        return next;
      });
    }
  };

  const removeClassic = async (acc) => {
    const igg = classicId(acc);
    const ok = await confirm({
      title: t("classic.deleteTitle"),
      message: t("classic.deleteText", { igg }),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    try {
      await classicApi.remove(igg);
      toast.success(t("classic.deleted"));
      setClassic((prev) => prev.filter((item) => classicId(item) !== igg));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    }
  };

  const openInfinityAdd = async () => {
    if (inf.canAdd) {
      navigate("/notos-infinity/new");
      return;
    }
    const choice = await alert({
      title: t("home.noSlotTitle"),
      message: t("home.noSlotText"),
      buttons: [t("home.buySlot"), t("common.cancel")],
    });
    if (choice === 0) window.open("https://notosapp.com/pricing", "_blank", "noopener,noreferrer");
  };

  const openTransfer = async () => {
    setTransferOpen(true);
    setTransferLoading(true);
    try {
      const res = await infinityApi.classicSlots();
      const list = extractList(res, ["accounts"]);
      setTransferList(list);
    } catch {
      setTransferList([]);
    } finally {
      setTransferLoading(false);
    }
  };

  const confirmTransfer = async () => {
    setTransferBusy(true);
    try {
      const res = await infinityApi.transferClassicSlots();
      if (res && res.success) {
        setTransferOpen(false);
        await alert({
          title: t("home.classicTransferDone", { count: res.transferred ?? transferList.length }),
          message: t("home.classicTransferDoneText"),
        });
        setRefreshTick((v) => v + 1);
      } else {
        await alert({ title: t("common.error"), message: (res && res.error) || t("home.classicTransferFailed") });
      }
    } catch (err) {
      await alert({ title: t("common.error"), message: errorMessage(err, t("home.classicTransferFailed")) });
    } finally {
      setTransferBusy(false);
    }
  };

  const slots = inf.slots;
  const firstName = String(user?.name || user?.email || "").split(/[\s@]/)[0];

  return (
    <>
      <PageHead
        eyebrow={t("home.eyebrow")}
        title={firstName ? t("home.greeting", { name: firstName }) : t("home.title")}
        sub={t("home.subtitle")}
        actions={
          <>
            <Button variant="outline" icon="refresh" onClick={() => setRefreshTick((v) => v + 1)}>
              {t("home.refresh")}
            </Button>
            {tab === "infinity" ? (
              <Button icon="plus" onClick={openInfinityAdd}>
                {t("home.newInfinity")}
              </Button>
            ) : (
              <Button icon="plus" onClick={() => navigate("/accounts/new")}>
                {t("home.newFarm")}
              </Button>
            )}
          </>
        }
      />

      <div className="stat-grid">
        <Stat icon="activity" label={t("home.statActive")} value={stats.active} note={t("home.statActiveNote")} accent />
        <Stat
          icon="pricetags"
          label={t("home.statSlots")}
          value={slots && slots.total > 0 ? `${slots.free ?? 0}/${slots.total}` : "0"}
          note={slots && slots.total > 0 ? t("home.statSlotsNote", { free: slots.free ?? 0, total: slots.total }) : t("home.statSlotsNone")}
        />
        <Stat icon="hourglass" label={t("home.statExpiring")} value={stats.expiring} note={t("home.statExpiringNote")} />
        <Stat icon="accounts" label={t("home.statAll")} value={stats.total} note={t("home.statAllNote")} />
      </div>

      <div className="toolbar">
        <Segmented
          value={tab}
          onChange={changeTab}
          items={[
            { value: "infinity", label: t("home.tabInfinity"), icon: "infinity", count: inf.accounts.length },
            { value: "farm", label: t("home.tabFarm"), icon: "server", count: classic.length },
          ]}
        />
        <div className="toolbar-spacer" />
        <Input
          className="search"
          icon="search"
          placeholder={t("home.searchPh")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t("common.search")}
        />
      </div>

      {tab === "infinity" ? (
        <>
          {!inf.appOnline ? (
            <Banner tone="warn" className="mb-2">
              {t("home.appOffline")}
            </Banner>
          ) : null}

          {infError && !inf.accounts.length && !infLoading ? (
            <Card className="mb-2">
              <Banner tone="danger">{infError}</Banner>
              <div className="mt-2">
                <Button variant="outline" icon="refresh" onClick={() => loadInfinity(false)}>
                  {t("common.retry")}
                </Button>
              </div>
            </Card>
          ) : null}

          {slots && slots.total > 0 ? (
            <div className="card card-pad mb-2" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14, padding: "14px 18px" }}>
              <span className="inf-sec-icon">
                <Icon name="pricetags" size={18} />
              </span>
              <div className="grow">
                <div style={{ fontWeight: 700, fontSize: 14 }}>{t("infAdd.slotsUsed", { used: slots.used ?? 0, total: slots.total })}</div>
                <div className="small muted-3">
                  {t("home.statSlotsNote", { free: slots.free ?? 0, total: slots.total })}
                  {slots.nextExpiry ? ` · ${t("home.expires", { date: formatShortDate(slots.nextExpiry) })}` : ""}
                </div>
              </div>
              <div className="small muted-3">Notos Infinity</div>
            </div>
          ) : null}

          {infLoading && !inf.accounts.length ? (
            <div className="account-grid">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} height={168} radius={24} />
              ))}
            </div>
          ) : !inf.accounts.length && !infError ? (
            <EmptyState
              icon="infinity"
              title={t("home.emptyTitle")}
              text={t("home.emptyText")}
              action={
                <Button icon="plus" onClick={openInfinityAdd}>
                  {t("home.newInfinity")}
                </Button>
              }
            />
          ) : filteredInf.length === 0 ? (
            <EmptyState icon="search" title={t("home.noResults", { q: query.trim() })} />
          ) : (
            <div className="account-grid">
              {filteredInf.map((acc) => (
                <InfinityCard
                  key={acc.igg}
                  acc={acc}
                  appOnline={inf.appOnline}
                  busy={Boolean(busyInf[acc.igg])}
                  t={t}
                  onOpen={() => navigate(`/notos-infinity/${encodeURIComponent(acc.igg)}`, { state: { name: acc.name || acc.igg, canRemove: Boolean(acc.canRemove) } })}
                  onPower={(start) => powerInfinity(acc, start)}
                  onRemove={() => removeInfinity(acc)}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <Banner
            tone="warn"
            className="mb-2"
            icon="hourglass"
          >
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
              <div className="grow">
                <strong>{t("home.classicSunsetTitle")}</strong>
                <div className="small" style={{ marginTop: 3 }}>
                  {t("home.classicSunsetText")}
                </div>
              </div>
              <Button variant="outline" icon="arrowRight" onClick={openTransfer}>
                {t("home.classicTransferBtn")}
              </Button>
            </div>
          </Banner>

          {classicLoading && !classic.length ? (
            <div className="account-grid">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} height={168} radius={24} />
              ))}
            </div>
          ) : !classic.length ? (
            <EmptyState
              icon="server"
              title={t("home.emptyFarmTitle")}
              text={t("home.emptyFarmText")}
              action={
                <Button icon="plus" onClick={() => navigate("/accounts/new")}>
                  {t("home.newFarm")}
                </Button>
              }
            />
          ) : filteredClassic.length === 0 ? (
            <EmptyState icon="search" title={t("home.noResults", { q: query.trim() })} />
          ) : (
            <div className="account-grid">
              {filteredClassic.map((acc) => (
                <ClassicCard
                  key={classicId(acc)}
                  acc={acc}
                  busy={Boolean(busyClassic[classicId(acc)])}
                  t={t}
                  onOpen={() => navigate(`/accounts/${encodeURIComponent(classicId(acc))}`)}
                  onPower={(start) => powerClassic(acc, start)}
                  onRemove={() => removeClassic(acc)}
                />
              ))}
            </div>
          )}

          {shared.length ? (
            <div className="mt-2">
              <div className="eyebrow">{t("home.sharedTitle")}</div>
              <div className="account-grid">
                {shared.map((acc) => {
                  const igg = classicId(acc);
                  const status = classicStatus(acc, t);
                  return (
                    <div role="button" tabIndex={0} className="acc-card" key={igg} onClick={() => navigate(`/accounts/${encodeURIComponent(igg)}`)} onKeyDown={(e) => e.key === "Enter" && navigate(`/accounts/${encodeURIComponent(igg)}`)}>
                      <div className="acc-top">
                        <span className="acc-glyph off">
                          <Icon name="share" size={20} />
                        </span>
                        <div className="acc-names">
                          <div className="acc-name">{acc.name || acc.accountName || igg}</div>
                          <div className="acc-igg">IGG {igg}</div>
                        </div>
                        <Badge tone="violet">{t("nav.shares")}</Badge>
                      </div>
                      <div className="acc-meta">
                        <Badge tone={status.tone} dot>
                          {status.label}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </>
      )}

      <Modal open={transferOpen} onClose={() => !transferBusy && setTransferOpen(false)} title={t("home.classicTransferTitle")}>
        {transferLoading ? (
          <div className="stack-sm">
            <Skeleton height={52} />
            <Skeleton height={52} />
          </div>
        ) : (
          <div className="stack-sm">
            <p className="muted">{t("home.classicTransferCount", { count: transferList.length })}</p>
            <div className="list">
              {transferList.map((acc) => (
                <div className="row-card" key={acc.iggId}>
                  <div className="row-main">
                    <div className="row-title">{acc.name || acc.iggId}</div>
                    <div className="row-sub">IGG {acc.iggId}</div>
                  </div>
                  {acc.expiresAt ? <Badge tone="muted">{t("home.expires", { date: formatShortDate(acc.expiresAt) })}</Badge> : null}
                </div>
              ))}
            </div>
            <p className="small muted-3">{t("home.classicTransferNote")}</p>
          </div>
        )}
        <div className="dialog-actions">
          <Button variant="ghost" onClick={() => setTransferOpen(false)} disabled={transferBusy}>
            {t("common.cancel")}
          </Button>
          <Button icon="arrowRight" loading={transferBusy} disabled={!transferList.length} onClick={confirmTransfer}>
            {t("home.classicTransferConfirm")}
          </Button>
        </div>
      </Modal>
    </>
  );
}
