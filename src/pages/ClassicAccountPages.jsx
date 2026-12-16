import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Icon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { useDialog } from "@/lib/dialog";
import { errorMessage } from "@/lib/api";
import { classicApi } from "@/lib/endpoints";
import { CLASSIC_SECTIONS } from "@/lib/classicSchema";
import { Badge, Banner, Button, Card, EmptyState, Input, PageHead, Skeleton, Spinner, Switch } from "@/components/ui";
import { extractList } from "@/lib/useAsync";
import { formatShortDate, normalizeText } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

function classicId(acc) {
  return acc.iggId ?? acc.igg ?? acc.id ?? "";
}

function isRunningStatus(status) {
  const raw = String(status || "").toLowerCase();
  return ["running", "online", "connected", "started", "active"].some((key) => raw.includes(key));
}

function sectionTitle(sec, t) {
  const translated = sec.titleKey ? t(sec.titleKey) : null;
  return translated && translated !== sec.titleKey ? translated : sec.title;
}

function fieldVisible(field, form) {
  if (!field.when) return true;
  return String(form[field.when[0]] ?? "") === field.when[1];
}

function optionValue(opt) {
  return typeof opt === "string" ? opt : opt.value;
}

function optionLabel(opt) {
  return typeof opt === "string" ? opt : String(opt.label);
}

function cleanLogs(payload) {
  let text = "";
  if (typeof payload === "string") text = payload;
  else if (Array.isArray(payload)) text = payload.map(String).join("\n");
  else if (payload && typeof payload === "object") {
    if (typeof payload.content === "string") text = payload.content;
    else if (Array.isArray(payload.logs)) text = payload.logs.map(String).join("\n");
    else if (Array.isArray(payload.lines)) text = payload.lines.map(String).join("\n");
  }
  return text
    .split("\n")
    .map((line) =>
      line
        .replace(/<color=[^>]+>/gi, "")
        .replace(/<\/color>/gi, "")
        .replace(/\[\s*Game Event\s*\]\s*/g, "")
        .replace(/(Proxy\s+)\d+\.\d+\.\d+\.\d+:\d+/g, "$1[CONFIDENTIEL]")
        .replace(/\[\s*\d{2}-\d{2}\s+(\d{2}:\d{2}):\d{2}\s*\]/g, "[$1]")
        .trimEnd()
    )
    .filter((line) => line.trim())
    .join("\n");
}

function lastDays(t, count = 7) {
  const days = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const apiDate = `${dd}-${mm}-${d.getFullYear()}`;
    let label;
    if (i === 0) label = t("classic.today");
    else if (i === 1) label = t("classic.yesterday");
    else label = d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
    days.push({ apiDate, label });
  }
  return days;
}

/* ------------------------------------------------------------------ */
/* Contrôles de champ du formulaire classique                          */
/* ------------------------------------------------------------------ */

function FieldControl({ field, form, setField, gearSets, t }) {
  if (!fieldVisible(field, form)) return null;

  switch (field.type) {
    case "switch": {
      const checked = String(form[field.field] ?? "Non") === "Oui";
      return (
        <div className={field.half ? "span-1" : "span-2"}>
          <Switch
            label={field.label}
            checked={checked}
            disabled={field.disabled}
            onChange={(next) => setField(field.field, next ? "Oui" : "Non")}
          />
        </div>
      );
    }
    case "flag": {
      const checked = Boolean(form[field.field]);
      return (
        <button
          type="button"
          className={`flag-btn ${checked ? "on" : ""} ${field.half ? "span-1" : "span-2"}`}
          aria-pressed={checked}
          disabled={field.disabled}
          onClick={() => setField(field.field, checked ? "" : "x")}
        >
          <Icon name={checked ? "checkSquare" : "square"} size={17} />
          <span>{field.label}</span>
        </button>
      );
    }
    case "chips": {
      const selected = Array.isArray(form[field.field]) ? form[field.field] : [];
      const toggle = (value) => {
        const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
        setField(field.field, next);
      };
      return (
        <div className="span-2">
          <div className="field-label">{field.label}</div>
          <div className="chip-wrap">
            {(field.options || []).map((opt) => {
              const value = optionValue(opt);
              const active = selected.includes(value);
              return (
                <button key={String(value)} type="button" className={`chip ${active ? "on" : ""}`} aria-pressed={active} onClick={() => toggle(value)}>
                  {active ? <Icon name="check" size={13} /> : null}
                  {optionLabel(opt)}
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    case "pick": {
      const current = form[field.field];
      return (
        <div className="span-2">
          <div className="field-label">{field.label}</div>
          <div className="chip-wrap">
            {(field.options || []).map((opt) => {
              const value = optionValue(opt);
              const active = String(current ?? "") === String(value);
              return (
                <button key={String(value)} type="button" className={`chip ${active ? "on" : ""}`} aria-pressed={active} disabled={field.disabled} onClick={() => setField(field.field, value)}>
                  {optionLabel(opt)}
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    case "num":
      return (
        <div className={field.half ? "span-1" : "span-2"}>
          <Input
            label={field.label}
            type="number"
            inputMode="numeric"
            min={field.min}
            max={field.max}
            disabled={field.disabled}
            value={form[field.field] ?? field.def ?? ""}
            onChange={(event) => setField(field.field, event.target.value)}
          />
        </div>
      );
    case "txt":
      return (
        <div className={field.half ? "span-1" : "span-2"}>
          <Input
            label={field.label}
            placeholder={field.placeholder}
            disabled={field.disabled}
            value={form[field.field] ?? ""}
            onChange={(event) => setField(field.field, event.target.value)}
          />
        </div>
      );
    case "gearPicker": {
      const names = (gearSets || []).map((set) => set.name).filter(Boolean);
      return (
        <div className="span-2">
          <label className="field-label">{field.label}</label>
          <select className="select" value={form[field.field] ?? ""} onChange={(event) => setField(field.field, event.target.value)}>
            {field.placeholder ? <option value="">{field.placeholder}</option> : null}
            {names.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      );
    }
    case "group":
      return (
        <div className="form-grid span-2">
          {(field.children || []).map((child, index) => (
            <FieldControl key={`${child.field || child.type}-${index}`} field={child} form={form} setField={setField} gearSets={gearSets} t={t} />
          ))}
        </div>
      );
    case "sub":
      return (
        <div className="form-sub span-2">
          <span>{field.label}</span>
        </div>
      );
    case "note":
      return (
        <div className={`form-note span-2 ${field.noteType === "info" ? "info" : ""}`}>
          <Icon name="info" size={15} />
          <span>{field.text}</span>
        </div>
      );
    case "guildfestHint":
      return null;
    case "pets":
    case "research":
    case "guildfestQuests":
    case "soloQuestGrid":
    case "exchangeMissions":
      return (
        <div className="form-note span-2">
          <Icon name="info" size={15} />
          <span>{t("classic.advancedNote")}</span>
        </div>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Ajout d'un compte BotFarm classique                                 */
/* ------------------------------------------------------------------ */

export function AddAccountPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [iggId, setIggId] = useState("");
  const [name, setName] = useState("");
  const [slots, setSlots] = useState({ basic: [], premium: [] });
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(null);
  const [plan, setPlan] = useState("basic");
  const [slotId, setSlotId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null);

  const loadSlots = useCallback(async () => {
    if (!user?.id) return;
    setSlotsLoading(true);
    setSlotsError(null);
    try {
      const res = await classicApi.slots(user.id);
      const raw = res?.slots || res || {};
      setSlots({
        basic: Array.isArray(raw.basic) ? raw.basic : [],
        premium: Array.isArray(raw.premium) ? raw.premium : [],
      });
    } catch (err) {
      setSlotsError(errorMessage(err, t("common.error")));
    } finally {
      setSlotsLoading(false);
    }
  }, [user, t]);

  const goStep2 = (event) => {
    event.preventDefault();
    const clean = iggId.trim();
    if (!/^\d{4,}$/.test(clean)) {
      setError(t("addAccount.fillIgg"));
      return;
    }
    setError(null);
    setStep(2);
    loadSlots();
  };

  const planSlots = slots[plan] || [];
  const availableSlots = planSlots.filter((slot) => !slot.used && !slot.accountId && !slot.iggId);

  useEffect(() => {
    setSlotId("");
  }, [plan]);

  const create = async () => {
    if (!slotId) {
      setError(t("addAccount.chooseSlot"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await classicApi.create(iggId.trim(), name.trim() || iggId.trim(), plan, slotId);
      if (res && res.success === false) throw new Error(res.error || res.message || t("common.error"));
      setCreated({ iggId: iggId.trim(), name: name.trim() || iggId.trim() });
      toast.success(t("addAccount.created"));
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <>
        <PageHead eyebrow="BotFarm" title={t("addAccount.title")} sub={t("addAccount.subtitle")} />
        <Card style={{ maxWidth: 640 }}>
          <div className="center-box">
            <span className="empty-icon" style={{ color: "var(--ok)", background: "var(--ok-soft)" }}>
              <Icon name="checkCircle" size={30} />
            </span>
            <div className="empty-title">{t("addAccount.created")}</div>
            <p className="empty-text">
              {created.name} · IGG {created.iggId}
            </p>
            <div className="inline">
              <Button icon="arrowRight" onClick={() => navigate(`/accounts/${encodeURIComponent(created.iggId)}`)}>
                {t("addAccount.configLater")}
              </Button>
              <Button variant="ghost" onClick={() => navigate("/")}>
                {t("classic.back")}
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHead
        eyebrow="BotFarm"
        title={t("addAccount.title")}
        sub={t("addAccount.subtitle")}
        actions={
          <Button variant="outline" icon="arrowLeft" onClick={() => navigate("/")}>
            {t("classic.back")}
          </Button>
        }
      />

      <div className="split-grid" style={{ gridTemplateColumns: "minmax(0, 1.15fr) minmax(0, 0.85fr)" }}>
        <Card>
          <div className="stepper" aria-hidden="true">
            <span className={`stepper-dot ${step >= 1 ? "on" : ""}`} />
            <span className={`stepper-dot ${step >= 2 ? "on" : ""}`} />
          </div>

          {step === 1 ? (
            <form className="stack-sm" onSubmit={goStep2}>
              <div className="card-title">{t("addAccount.basicInfo")}</div>
              <Input
                label={t("addAccount.iggLabel")}
                inputMode="numeric"
                placeholder={t("addAccount.iggPh")}
                value={iggId}
                onChange={(event) => setIggId(event.target.value.replace(/\D/g, ""))}
                error={error}
                icon="hash"
                autoFocus
              />
              <Input label={t("addAccount.nameLabel")} placeholder={t("addAccount.namePh")} value={name} onChange={(event) => setName(event.target.value)} icon="user" />
              <Button type="submit" size="lg" block iconRight="arrowRight">
                {t("addAccount.continue")}
              </Button>
            </form>
          ) : (
            <div className="stack-sm">
              <div className="inline" style={{ justifyContent: "space-between" }}>
                <div className="card-title">{t("addAccount.slotsTitle")}</div>
                <Button variant="ghost" size="sm" icon="arrowLeft" onClick={() => setStep(1)}>
                  {t("common.back")}
                </Button>
              </div>
              <p className="small muted">{t("addAccount.slotsSub")}</p>

              <div className="seg" role="tablist">
                {["basic", "premium"].map((key) => (
                  <button key={key} type="button" role="tab" aria-selected={plan === key} className={`seg-item ${plan === key ? "active" : ""}`} onClick={() => setPlan(key)}>
                    {t(key === "basic" ? "addAccount.basic" : "addAccount.premium")}
                    <span className="seg-count">{(slots[key] || []).length}</span>
                  </button>
                ))}
              </div>

              {slotsLoading ? (
                <div className="stack-sm">
                  <Skeleton height={54} />
                  <Skeleton height={54} />
                </div>
              ) : slotsError ? (
                <Banner tone="danger">
                  {slotsError}
                  <div className="mt-1">
                    <Button variant="outline" size="sm" icon="refresh" onClick={loadSlots}>
                      {t("common.retry")}
                    </Button>
                  </div>
                </Banner>
              ) : availableSlots.length === 0 ? (
                <div className="stack-sm">
                  <Banner tone="warn">
                    <strong>{t("addAccount.noSlots")}</strong>
                    <div className="small" style={{ marginTop: 3 }}>
                      {t("addAccount.noSlotsText")}
                    </div>
                  </Banner>
                  <Button variant="outline" icon="external" onClick={() => window.open("https://notosapp.com/pricing", "_blank", "noopener,noreferrer")}>
                    {t("addAccount.seeOffers")}
                  </Button>
                </div>
              ) : (
                <div className="stack-sm">
                  <div className="field-label">{t("addAccount.chooseSlot")}</div>
                  {availableSlots.map((slot, index) => (
                    <button key={slot.id ?? index} type="button" className={`slot-btn ${String(slotId) === String(slot.id) ? "on" : ""}`} onClick={() => setSlotId(slot.id)}>
                      <span className="slot-radio">{String(slotId) === String(slot.id) ? <Icon name="check" size={13} /> : null}</span>
                      <span className="grow">
                        <b>{t("addAccount.slotN", { id: slot.id ?? index + 1 })}</b>
                        {slot.expiresAt ? <span className="small muted-3"> · {t("addAccount.expiresOn", { date: formatShortDate(slot.expiresAt) })}</span> : null}
                      </span>
                      {String(slotId) === String(slot.id) ? <Badge tone="accent">{t("addAccount.use")}</Badge> : null}
                    </button>
                  ))}
                </div>
              )}

              {error ? <Banner tone="danger">{error}</Banner> : null}

              <Button size="lg" block icon="plus" loading={busy} disabled={!slotId} onClick={create}>
                {t("addAccount.continue")}
              </Button>
            </div>
          )}
        </Card>

        <Card>
          <div className="card-title" style={{ marginBottom: 12 }}>
            <Icon name="info" size={18} />
            {t("addAccount.title")}
          </div>
          <div className="stack-sm">
            <div className="row-card" style={{ background: "var(--panel-2)" }}>
              <span className="badge badge-accent">1</span>
              <div className="row-main small muted">{t("addAccount.iggLabel")}</div>
            </div>
            <div className="row-card" style={{ background: "var(--panel-2)" }}>
              <span className="badge badge-accent">2</span>
              <div className="row-main small muted">{t("addAccount.slotsSub")}</div>
            </div>
            <Banner tone="info">{t("addAccount.buyFromStore")}</Banner>
          </div>
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Fiche d'un compte BotFarm classique                                 */
/* ------------------------------------------------------------------ */

export function AccountFormPage() {
  const { iggId = "" } = useParams();
  const id = String(iggId);
  const navigate = useNavigate();
  const { t } = useI18n();
  const toast = useToast();
  const { confirm, alert } = useDialog();

  const [tab, setTab] = useState("config");
  const [form, setForm] = useState(null);
  const [gearSets, setGearSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [status, setStatus] = useState("offline");
  const [busyAction, setBusyAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [openSections, setOpenSections] = useState(() => new Set(["guildfest"]));

  const [logDate, setLogDate] = useState(() => lastDays((k) => k, 1)[0].apiDate);
  const [logs, setLogs] = useState("");
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState(null);
  const [logSearch, setLogSearch] = useState("");
  const [logsLoaded, setLogsLoaded] = useState(false);
  const logBoxRef = useRef(null);

  const days = useMemo(() => lastDays(t, 7), [t]);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await classicApi.sheetcopy(id);
      const raw = res?.sheetCopy ?? res ?? {};
      setForm(raw);
      setDirty(false);
    } catch (err) {
      setLoadError(t("classic.configLoadError", { error: errorMessage(err, t("common.unknown")) }));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    loadConfig();
    classicApi
      .gearsets(id)
      .then((res) => {
        const list = Array.isArray(res) ? res : Array.isArray(res?.gearSets) ? res.gearSets : [];
        setGearSets(list);
      })
      .catch(() => {});
    classicApi
      .status(id)
      .then((res) => setStatus(res?.status || "offline"))
      .catch(() => setStatus("offline"));
  }, [id, loadConfig]);

  const setField = useCallback((field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setDirty(true);
  }, []);

  const running = isRunningStatus(status);

  const doAction = async (action) => {
    setBusyAction(action);
    try {
      if (action === "start") {
        await classicApi.start(id);
        setStatus("running");
        toast.success(t("classic.started"));
      } else if (action === "stop") {
        await classicApi.stop(id);
        setStatus("offline");
        toast.success(t("classic.stoppedMsg"));
      } else if (action === "restart") {
        await classicApi.stop(id);
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        await classicApi.start(id);
        setStatus("running");
        toast.success(t("classic.restarted"));
      }
    } catch (err) {
      toast.error(errorMessage(err, action === "start" ? t("classic.startFailed") : action === "stop" ? t("classic.stopFailed") : t("common.error")));
    } finally {
      setBusyAction(null);
    }
  };

  const save = async () => {
    if (!form) return;
    if (running) {
      const ok = await confirm({
        title: t("classic.saveConfirmTitle"),
        message: t("classic.saveConfirmText"),
        confirmLabel: t("common.save"),
        cancelLabel: t("common.cancel"),
      });
      if (!ok) return;
    }
    setSaving(true);
    try {
      const res = await classicApi.update(id, form);
      if (res?.maintenanceMode) toast.info(t("classic.savedMaintenance"));
      else toast.success(t("classic.saved"));
      setDirty(false);
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: t("classic.deleteTitle"),
      message: t("classic.deleteText", { igg: id }),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    try {
      await classicApi.remove(id);
      toast.success(t("classic.deleted"));
      navigate("/");
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    }
  };

  const loadLogs = useCallback(
    async (date) => {
      setLogsLoading(true);
      setLogsError(null);
      try {
        const res = await classicApi.logs(id, date);
        setLogs(cleanLogs(res));
        setLogsLoaded(true);
      } catch (err) {
        setLogs("");
        setLogsError(errorMessage(err, t("classic.logsError")));
      } finally {
        setLogsLoading(false);
      }
    },
    [id, t]
  );

  const openLogs = () => {
    setTab("logs");
    if (!logsLoaded) loadLogs(logDate);
  };

  const filteredLines = useMemo(() => {
    const lines = logs.split("\n").filter((line) => line.trim());
    const q = normalizeText(logSearch.trim());
    return q ? lines.filter((line) => normalizeText(line).includes(q)) : lines;
  }, [logs, logSearch]);

  useEffect(() => {
    if (tab === "logs" && !logsLoading && logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [logs, tab, logsLoading]);

  const toggleSection = (sectionId) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  };

  return (
    <>
      <div className="inf-header" style={{ marginBottom: 18 }}>
        <button type="button" className="btn-icon bordered" onClick={() => navigate("/")} aria-label={t("classic.back")} title={t("classic.back")}>
          <Icon name="arrowLeft" size={19} />
        </button>
        <span className={`acc-glyph ${running ? "" : "off"}`} style={{ width: 42, height: 42, borderRadius: 13 }}>
          <Icon name="server" size={21} />
        </span>
        <div className="inf-title">
          <div className="inf-name">{t("classic.title", { igg: id })}</div>
          <div className="inf-sub">
            <Badge tone={running ? "ok" : "muted"} dot pulse={running}>
              {running ? t("classic.running") : t("classic.stopped")}
            </Badge>
          </div>
        </div>
        <div className="inline">
          {running ? (
            <Button variant="outline" size="sm" icon="stop" loading={busyAction === "stop"} onClick={() => doAction("stop")}>
              {t("classic.stop")}
            </Button>
          ) : (
            <Button variant="outline" size="sm" icon="play" loading={busyAction === "start"} onClick={() => doAction("start")}>
              {t("classic.start")}
            </Button>
          )}
          <Button variant="ghost" size="sm" icon="refresh" loading={busyAction === "restart"} onClick={() => doAction("restart")}>
            {t("classic.restart")}
          </Button>
          <button type="button" className="btn-icon" onClick={remove} aria-label={t("classic.deleteTitle")} title={t("classic.deleteTitle")}>
            <Icon name="trash" size={18} />
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "config"} className={`seg-item ${tab === "config" ? "active" : ""}`} onClick={() => setTab("config")}>
            <Icon name="sliders" size={16} />
            {t("classic.tabConfig")}
          </button>
          <button type="button" role="tab" aria-selected={tab === "logs"} className={`seg-item ${tab === "logs" ? "active" : ""}`} onClick={openLogs}>
            <Icon name="scroll" size={16} />
            {t("classic.tabLogs")}
          </button>
        </div>
        <div className="toolbar-spacer" />
        {tab === "config" && dirty ? <Badge tone="warn">{t("classic.unsaved")}</Badge> : null}
      </div>

      {tab === "config" ? (
        <>
          {loading ? (
            <div className="stack-sm">
              <Skeleton height={90} />
              <Skeleton height={220} />
              <Skeleton height={160} />
            </div>
          ) : loadError ? (
            <Card>
              <Banner tone="danger">{loadError}</Banner>
              <div className="mt-2">
                <Button variant="outline" icon="refresh" onClick={loadConfig}>
                  {t("common.retry")}
                </Button>
              </div>
            </Card>
          ) : form ? (
            <>
              <div className="quick-links">
                <button type="button" className="quick-link" onClick={() => navigate(`/bank/${encodeURIComponent(id)}`)}>
                  <Icon name="bank" size={18} />
                  <span>
                    <b>{t("classic.linkBank")}</b>
                    <em>{t("classic.linkBankDesc")}</em>
                  </span>
                </button>
                <button type="button" className="quick-link" onClick={() => navigate(`/speed/${encodeURIComponent(id)}`)}>
                  <Icon name="bolt" size={18} />
                  <span>
                    <b>{t("classic.linkSpeed")}</b>
                    <em>{t("classic.linkSpeedDesc")}</em>
                  </span>
                </button>
                <button type="button" className="quick-link" onClick={() => navigate(`/hunt-stats/${encodeURIComponent(id)}`)}>
                  <Icon name="target" size={18} />
                  <span>
                    <b>{t("classic.linkHunt")}</b>
                    <em>{t("classic.linkHuntDesc")}</em>
                  </span>
                </button>
              </div>

              <div className="stack-sm">
                {CLASSIC_SECTIONS.map((section) => {
                  const open = openSections.has(section.id);
                  const enabled = section.enabledField ? String(form[section.enabledField] ?? "Non") === "Oui" : true;
                  return (
                    <Card key={section.id} pad={false} className={`cfg-section ${open ? "open" : ""}`}>
                      <div className="cfg-head">
                        <button type="button" className="cfg-toggle" onClick={() => toggleSection(section.id)} aria-expanded={open}>
                          <span className="inf-sec-icon">
                            <Icon name={section.icon || "sliders"} size={18} />
                          </span>
                          <span className="cfg-name">{sectionTitle(section, t)}</span>
                          {section.enabledField ? <Badge tone={enabled ? "ok" : "muted"}>{enabled ? t("classic.booleanYes") : t("classic.booleanNo")}</Badge> : null}
                          <Icon name="chevronDown" size={18} className="cfg-chevron" />
                        </button>
                        {section.enabledField ? (
                          <div className="cfg-switch">
                            <Switch
                              label={sectionTitle(section, t)}
                              checked={enabled}
                              onChange={(next) => setField(section.enabledField, next ? "Oui" : "Non")}
                            />
                          </div>
                        ) : null}
                      </div>
                      {open ? (
                        <div className="cfg-body form-grid">
                          {section.fields.map((field, index) => (
                            <FieldControl key={`${field.field || field.type}-${index}`} field={field} form={form} setField={setField} gearSets={gearSets} t={t} />
                          ))}
                        </div>
                      ) : null}
                    </Card>
                  );
                })}
              </div>

              <div className="save-bar">
                <div className="small muted-3 grow">{t("classic.configHint")}</div>
                <Button variant="ghost" onClick={loadConfig} disabled={saving}>
                  {t("common.cancel")}
                </Button>
                <Button icon="check" loading={saving} onClick={save}>
                  {t("classic.save")}
                </Button>
              </div>
            </>
          ) : null}
        </>
      ) : (
        <Card>
          <div className="card-head">
            <div>
              <div className="card-title">
                <Icon name="scroll" size={18} />
                {t("classic.logsTitle")}
              </div>
            </div>
            <div className="inline">
              <select className="select" style={{ width: "auto" }} value={logDate} onChange={(event) => { setLogDate(event.target.value); loadLogs(event.target.value); }} aria-label={t("classic.logsTitle")}>
                {days.map((day) => (
                  <option key={day.apiDate} value={day.apiDate}>
                    {day.label}
                  </option>
                ))}
              </select>
              <Button variant="outline" size="sm" icon="refresh" loading={logsLoading} onClick={() => loadLogs(logDate)}>
                {t("classic.logsRefresh")}
              </Button>
            </div>
          </div>
          <div className="input-icon" style={{ marginBottom: 12 }}>
            <Icon name="search" size={17} />
            <input className="input" placeholder={t("classic.logsSearch")} value={logSearch} onChange={(event) => setLogSearch(event.target.value)} />
          </div>
          {logsError ? <Banner tone="danger">{logsError}</Banner> : null}
          {logsLoading ? (
            <div className="inline muted">
              <Spinner size={18} /> {t("common.loading")}
            </div>
          ) : filteredLines.length === 0 ? (
            <EmptyState icon="scroll" title={t("classic.logsEmpty")} />
          ) : (
            <pre className="log-box" ref={logBoxRef}>
              {filteredLines.join("\n")}
            </pre>
          )}
        </Card>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Modification groupée BotFarm                                        */
/* ------------------------------------------------------------------ */

export function BulkEditPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm, alert } = useDialog();

  const [step, setStep] = useState(0);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [accountQuery, setAccountQuery] = useState("");
  const [selectedAccounts, setSelectedAccounts] = useState([]);
  const [sectionQuery, setSectionQuery] = useState("");
  const [selectedSections, setSelectedSections] = useState([]);
  const [included, setIncluded] = useState({});
  const [settings, setSettings] = useState({});
  const [applying, setApplying] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await classicApi.accounts();
      setAccounts(extractList(res, ["accounts", "statuses"]));
    } catch (err) {
      setLoadError(errorMessage(err, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const filteredAccounts = useMemo(() => {
    const q = normalizeText(accountQuery.trim());
    if (!q) return accounts;
    return accounts.filter((acc) => normalizeText(acc.name || acc.accountName).includes(q) || String(classicId(acc)).includes(q));
  }, [accounts, accountQuery]);

  const bulkSections = useMemo(() => CLASSIC_SECTIONS.filter((sec) => sec.bulkLabel !== null), []);
  const filteredSections = useMemo(() => {
    const q = normalizeText(sectionQuery.trim());
    if (!q) return bulkSections;
    return bulkSections.filter((sec) => normalizeText(sec.bulkLabel || sec.title).includes(q));
  }, [bulkSections, sectionQuery]);

  const toggleAccount = (igg) => {
    setSelectedAccounts((prev) => (prev.includes(igg) ? prev.filter((item) => item !== igg) : [...prev, igg]));
  };

  const toggleSection = (sectionId) => {
    setSelectedSections((prev) => (prev.includes(sectionId) ? prev.filter((item) => item !== sectionId) : [...prev, sectionId]));
  };

  const setField = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
    setIncluded((prev) => ({ ...prev, [field]: true }));
  };

  const toggleInclude = (field) => {
    setIncluded((prev) => {
      const next = { ...prev, [field]: !prev[field] };
      if (!next[field]) {
        setSettings((old) => {
          const copy = { ...old };
          delete copy[field];
          return copy;
        });
      }
      return next;
    });
  };

  const chosenSections = bulkSections.filter((sec) => selectedSections.includes(sec.id));

  const collectFields = (fields, out = []) => {
    for (const field of fields || []) {
      if (field.type === "group") collectFields(field.children, out);
      else if (field.field) out.push(field);
    }
    return out;
  };

  const apply = async () => {
    if (!selectedAccounts.length || !selectedSections.length || Object.keys(settings).length === 0) {
      toast.info(t("bulk.noSection"));
      return;
    }
    const ok = await confirm({
      title: t("bulk.pickConfirm", { count: selectedAccounts.length }),
      message: t("bulk.pickConfirmText", { count: selectedAccounts.length, sections: selectedSections.length }),
      confirmLabel: t("bulk.apply"),
      cancelLabel: t("common.cancel"),
    });
    if (!ok) return;
    setApplying(true);
    try {
      const res = await classicApi.bulkUpdate(selectedAccounts, settings, selectedSections);
      if (res?.maintenanceMode) {
        await alert({ title: t("bulk.maintenance"), message: t("bulk.maintenanceText") });
      } else if (res?.failed && res.failed.length) {
        await alert({ title: t("bulk.appliedPartial", { success: res.updated?.length ?? 0, failed: res.failed.length }), message: t("bulk.appliedPartialText", { ok: res.updated?.length ?? 0, failed: res.failed.length }) });
      } else {
        toast.success(t("bulk.applied", { count: res?.updated?.length ?? selectedAccounts.length }));
      }
      navigate("/");
    } catch (err) {
      await alert({ title: t("bulk.applyError"), message: errorMessage(err, t("bulk.applyError")) });
    } finally {
      setApplying(false);
    }
  };

  return (
    <>
      <PageHead
        eyebrow="BotFarm"
        title={t("bulk.title")}
        sub={t("bulk.subtitle")}
        actions={
          <Button variant="outline" icon="arrowLeft" onClick={() => navigate("/")}>
            {t("classic.back")}
          </Button>
        }
      />

      <div className="stepper" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`stepper-dot ${i <= step ? "on" : ""}`} />
        ))}
      </div>

      {step === 0 ? (
        <Card style={{ maxWidth: 640 }}>
          <div className="card-title" style={{ marginBottom: 10 }}>
            <Icon name="alert" size={18} />
            {t("bulk.betaTitle")}
          </div>
          <p className="muted" style={{ marginBottom: 16 }}>
            {t("bulk.betaText")}
          </p>
          <Button iconRight="arrowRight" onClick={() => setStep(1)}>
            {t("bulk.understood")}
          </Button>
        </Card>
      ) : null}

      {step === 1 ? (
        <Card>
          <div className="card-head">
            <div>
              <div className="card-title">
                <Icon name="accounts" size={18} />
                {t("bulk.pickTitle")}
              </div>
              <div className="card-sub">{t("bulk.pickAccounts")}</div>
            </div>
            <Badge tone="accent">{t("bulk.selected", { count: selectedAccounts.length })}</Badge>
          </div>
          <div className="input-icon" style={{ marginBottom: 12 }}>
            <Icon name="search" size={17} />
            <input className="input" placeholder={t("bulk.searchAccount")} value={accountQuery} onChange={(event) => setAccountQuery(event.target.value)} />
          </div>
          {loading ? (
            <div className="stack-sm">
              <Skeleton height={54} />
              <Skeleton height={54} />
              <Skeleton height={54} />
            </div>
          ) : loadError ? (
            <Banner tone="danger">
              {loadError}
              <div className="mt-1">
                <Button variant="outline" size="sm" icon="refresh" onClick={loadAccounts}>
                  {t("common.retry")}
                </Button>
              </div>
            </Banner>
          ) : filteredAccounts.length === 0 ? (
            <EmptyState icon="server" title={t("bulk.noAccounts")} />
          ) : (
            <div className="check-list">
              {filteredAccounts.map((acc) => {
                const igg = String(classicId(acc));
                const active = selectedAccounts.includes(igg);
                return (
                  <button key={igg} type="button" className={`check-row ${active ? "on" : ""}`} aria-pressed={active} onClick={() => toggleAccount(igg)}>
                    <span className="check-box">{active ? <Icon name="check" size={14} /> : null}</span>
                    <span className="grow">
                      <b>{acc.name || acc.accountName || igg}</b>
                      <em>IGG {igg}</em>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="dialog-actions">
            <Button variant="ghost" icon="arrowLeft" onClick={() => setStep(0)}>
              {t("bulk.back")}
            </Button>
            <Button iconRight="arrowRight" disabled={!selectedAccounts.length} onClick={() => setStep(2)}>
              {t("bulk.next")}
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card>
          <div className="card-head">
            <div>
              <div className="card-title">
                <Icon name="sliders" size={18} />
                {t("bulk.stepSections")}
              </div>
              <div className="card-sub">{t("bulk.sectionsCount", { count: selectedSections.length })}</div>
            </div>
            <Badge tone="accent">{t("bulk.selected", { count: selectedSections.length })}</Badge>
          </div>
          <div className="input-icon" style={{ marginBottom: 12 }}>
            <Icon name="search" size={17} />
            <input className="input" placeholder={t("bulk.searchSection")} value={sectionQuery} onChange={(event) => setSectionQuery(event.target.value)} />
          </div>
          <div className="check-grid">
            {filteredSections.map((sec) => {
              const active = selectedSections.includes(sec.id);
              return (
                <button key={sec.id} type="button" className={`check-row ${active ? "on" : ""}`} aria-pressed={active} onClick={() => toggleSection(sec.id)}>
                  <span className="check-box">{active ? <Icon name="check" size={14} /> : null}</span>
                  <span className="grow">
                    <b>{sec.bulkLabel || sectionTitle(sec, t)}</b>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="dialog-actions">
            <Button variant="ghost" icon="arrowLeft" onClick={() => setStep(1)}>
              {t("bulk.back")}
            </Button>
            <Button iconRight="arrowRight" disabled={!selectedSections.length} onClick={() => setStep(3)}>
              {t("bulk.next")}
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 3 ? (
        <>
          <Banner tone="info" className="mb-2">
            {t("bulk.infoAccount", { name: accounts.find((acc) => String(classicId(acc)) === String(selectedAccounts[0]))?.name || selectedAccounts[0], count: selectedAccounts.length })}
          </Banner>
          <div className="stack-sm">
            {chosenSections.map((sec) => (
              <Card key={sec.id}>
                <div className="card-title" style={{ marginBottom: 12 }}>
                  <Icon name={sec.icon || "sliders"} size={18} />
                  {sec.bulkLabel || sectionTitle(sec, t)}
                </div>
                <div className="stack-sm">
                  {collectFields(sec.fields).map((field) => {
                    const on = Boolean(included[field.field]);
                    return (
                      <div key={field.field} className={`bulk-field ${on ? "on" : ""}`}>
                        <button type="button" className="bulk-field-head" aria-pressed={on} onClick={() => toggleInclude(field.field)}>
                          <span className="check-box">{on ? <Icon name="check" size={14} /> : null}</span>
                          <span className="grow">{field.label}</span>
                        </button>
                        {on ? (
                          <div className="form-grid" style={{ marginTop: 10 }}>
                            <FieldControl field={{ ...field, when: undefined, half: false }} form={settings} setField={setField} gearSets={[]} t={t} />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
          <div className="save-bar">
            <div className="small muted-3 grow">{t("bulk.applyTo", { count: selectedAccounts.length })}</div>
            <Button variant="ghost" icon="arrowLeft" onClick={() => setStep(2)}>
              {t("bulk.back")}
            </Button>
            <Button icon="check" loading={applying} disabled={Object.keys(settings).length === 0} onClick={apply}>
              {applying ? t("bulk.applying") : t("bulk.apply")}
            </Button>
          </div>
        </>
      ) : null}
    </>
  );
}
