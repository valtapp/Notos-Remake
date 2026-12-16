import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Icon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { useDialog } from "@/lib/dialog";
import { errorMessage } from "@/lib/api";
import { bankApi, classicApi } from "@/lib/endpoints";
import { Badge, Banner, Button, Card, EmptyState, Input, Modal, PageHead, Select, Skeleton, Spinner, Switch, ToggleRow } from "@/components/ui";
import { extractList } from "@/lib/useAsync";
import { normalizeText } from "@/lib/format";

const RESOURCE_KEYS = ["food", "stone", "wood", "ore", "gold"];
const DISCORD_GUILD_ID = "1131175023478849617";
const DISCORD_BOT_INVITE = "https://discord.com/oauth2/authorize?client_id=1336390285961465886&permissions=8&scope=bot";
const DISCORD_ID_HELP = "https://support.discord.com/hc/fr/articles/206346498-O%C3%B9-puis-je-trouver-mon-Identifiant-d-Utilisateur-de-Serveur-ou-de-Message";

function BackHead({ eyebrow, title, sub, igg, children }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  return (
    <PageHead
      eyebrow={eyebrow}
      title={title}
      sub={sub}
      actions={
        <>
          {children}
          <Button variant="outline" icon="arrowLeft" onClick={() => navigate(`/accounts/${encodeURIComponent(igg)}`)}>
            {t("classic.back")}
          </Button>
        </>
      }
    />
  );
}

/* ================================================================== */
/* Banque                                                              */
/* ================================================================== */

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function BankPage() {
  const { iggId = "" } = useParams();
  const id = String(iggId);
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const { confirm } = useDialog();

  const [tab, setTab] = useState("settings");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [cfg, setCfg] = useState({
    enableBank: false,
    allowChatCommands: true,
    allowMailCommands: true,
    maxSendLimit: 40000000,
    maxSendDistance: 50,
    BuildspamMinimum: 3,
    allowExternalCommands: false,
    ignoreBalance: false,
    cmdPrefix: "!",
  });
  const [members, setMembers] = useState([]);
  const [admins, setAdmins] = useState(() => new Set());
  const [balances, setBalances] = useState({});
  const [deleteIds, setDeleteIds] = useState([]);
  const [commands, setCommands] = useState([]);
  const [memberQuery, setMemberQuery] = useState("");
  const [commandQuery, setCommandQuery] = useState("");
  const [editMember, setEditMember] = useState(null);

  const [logText, setLogText] = useState("");
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState(null);
  const [logSearch, setLogSearch] = useState("");
  const [archives, setArchives] = useState([]);
  const [archivesLoading, setArchivesLoading] = useState(false);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const logLoaded = useRef(false);

  const applyData = useCallback((data) => {
    if (!data) return;
    setCfg({
      enableBank: Boolean(data.enableBank),
      allowChatCommands: data.allowChatCommands !== false,
      allowMailCommands: data.allowMailCommands !== false,
      maxSendLimit: Number.isFinite(Number(data.maxSendLimit)) ? Number(data.maxSendLimit) : 40000000,
      maxSendDistance: Number.isFinite(Number(data.maxSendDistance)) ? Number(data.maxSendDistance) : 50,
      BuildspamMinimum: Number.isFinite(Number(data.BuildspamMinimum)) ? Number(data.BuildspamMinimum) : 3,
      allowExternalCommands: Boolean(data.allowExternalCommands),
      ignoreBalance: Boolean(data.ignoreBalance),
      cmdPrefix: String(data.cmdPrefix ?? data.prefix ?? data.commandPrefix ?? "!"),
    });
    const list = Array.isArray(data.accountData) ? data.accountData : [];
    setMembers(list);
    const adminSet = new Set();
    for (const member of list) {
      if (member?.UserID !== undefined && member.highAuth) adminSet.add(String(member.UserID));
    }
    setAdmins(adminSet);
    setBalances({});
    setDeleteIds([]);
    setCommands(
      (Array.isArray(data.guildCommands) ? data.guildCommands : []).map((cmd) => ({
        commadReference: cmd.commadReference,
        bCommand: cmd.bCommand,
        listCmdIndex: cmd.listCmdIndex,
        enableCommand: Boolean(cmd.enableCommand),
        minRank: Number.isFinite(Number(cmd.minRank)) ? Number(cmd.minRank) : 1,
      }))
    );
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      let data;
      try {
        data = await bankApi.pull(id);
      } catch {
        data = await bankApi.get(id);
      }
      applyData(data?.bank ?? data);
    } catch (err) {
      setLoadError(errorMessage(err, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [id, applyData, t]);

  useEffect(() => {
    load();
  }, [load]);

  const loadLog = useCallback(async () => {
    setLogLoading(true);
    setLogError(null);
    try {
      const res = await bankApi.log(id);
      let text = "";
      if (typeof res === "string") text = res;
      else if (res && typeof res === "object") {
        if (typeof res.log === "string") text = res.log;
        else if (typeof res.content === "string") text = res.content;
        else if (Array.isArray(res.lines)) text = res.lines.join("\n");
        else if (Array.isArray(res.logs)) text = res.logs.join("\n");
      }
      setLogText(text);
      logLoaded.current = true;
    } catch (err) {
      setLogError(errorMessage(err, t("common.error")));
    } finally {
      setLogLoading(false);
    }
  }, [id, t]);

  const loadArchives = useCallback(async () => {
    setArchivesLoading(true);
    try {
      const res = await bankApi.archives(id);
      setArchives(extractList(res, ["archives", "files"]));
    } catch {
      setArchives([]);
    } finally {
      setArchivesLoading(false);
    }
  }, [id]);

  const openTab = (next) => {
    setTab(next);
    if (next === "log") {
      if (!logLoaded.current) loadLog();
      loadArchives();
    }
  };

  const setCfgField = (field, value) => setCfg((prev) => ({ ...prev, [field]: value }));

  const toggleAdmin = (userId) => {
    setAdmins((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const memberBalance = (member) => {
    const key = String(member.UserID);
    if (balances[key]) return balances[key];
    return Array.isArray(member.accountBalance) ? member.accountBalance.map((v) => toNumber(v)) : [0, 0, 0, 0, 0];
  };

  const setBalance = (userId, index, value) => {
    setBalances((prev) => {
      const member = members.find((item) => String(item.UserID) === userId);
      const base = prev[userId] || (Array.isArray(member?.accountBalance) ? member.accountBalance.map((v) => toNumber(v)) : [0, 0, 0, 0, 0]);
      const next = base.slice();
      next[index] = value;
      return { ...prev, [userId]: next };
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        enableBank: cfg.enableBank,
        allowChatCommands: cfg.allowChatCommands,
        allowMailCommands: cfg.allowMailCommands,
        maxSendLimit: toNumber(cfg.maxSendLimit, 40000000),
        maxSendDistance: toNumber(cfg.maxSendDistance, 50),
        BuildspamMinimum: toNumber(cfg.BuildspamMinimum, 3),
        allowExternalCommands: cfg.allowExternalCommands,
        ignoreBalance: cfg.ignoreBalance,
        saveLogToFile: true,
        cmdPrefix: (cfg.cmdPrefix || "!").trim(),
        admins: [...admins].map(Number).filter((n) => Number.isFinite(n)),
        guildCommands: commands.map((cmd) => ({
          commadReference: cmd.commadReference,
          bCommand: cmd.bCommand,
          listCmdIndex: cmd.listCmdIndex,
          enableCommand: Boolean(cmd.enableCommand),
          minRank: toNumber(cmd.minRank, 1) || 1,
        })),
      };
      const updates = [];
      for (const [userId, values] of Object.entries(balances)) {
        const member = members.find((item) => String(item.UserID) === userId);
        const original = Array.isArray(member?.accountBalance) ? member.accountBalance.map((v) => toNumber(v)) : [0, 0, 0, 0, 0];
        const next = [0, 1, 2, 3, 4].map((i) => toNumber(values?.[i] ?? 0));
        if (next.some((value, index) => value !== original[index])) updates.push({ UserID: Number(userId), accountBalance: next });
      }
      if (updates.length) {
        payload.updateBalances = updates;
        payload.balancesMode = "replace";
      }
      if (deleteIds.length) payload.deleteUserIds = deleteIds.map(Number);
      const res = await bankApi.save(id, payload);
      if (res?.maintenanceMode) toast.info(t("bank.savedMaintenance"));
      else toast.success(t("bank.saved"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setSaving(false);
    }
  };

  const resetBalances = async () => {
    const ok = await confirm({
      title: t("bank.resetBalances"),
      message: t("bank.resetConfirm"),
      confirmLabel: t("bank.resetBalances"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    try {
      await bankApi.resetBalances(id);
      toast.success(t("bank.resetDone"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    }
  };

  const archiveNow = async () => {
    const ok = await confirm({
      title: t("bank.archive"),
      message: t("bank.archiveConfirm"),
      confirmLabel: t("bank.archive"),
      cancelLabel: t("common.cancel"),
    });
    if (!ok) return;
    setArchiveBusy(true);
    try {
      const res = await bankApi.archive(id);
      toast.success(t("bank.archived", { name: res?.name || res?.filename || res?.archive || "—" }));
      await loadArchives();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setArchiveBusy(false);
    }
  };

  const archiveName = (item) => (typeof item === "string" ? item : item?.name || item?.filename || "");

  const downloadArchive = async (item) => {
    const name = archiveName(item);
    if (!name) return;
    try {
      const res = await bankApi.archiveContent(id, name);
      let text = "";
      if (typeof res === "string") text = res;
      else if (res && typeof res === "object") text = res.content ?? res.log ?? res.text ?? JSON.stringify(res, null, 2);
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    }
  };

  const removeArchive = async (item) => {
    const name = archiveName(item);
    if (!name) return;
    const ok = await confirm({
      title: t("common.delete"),
      message: name,
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    try {
      await bankApi.archiveDelete(id, name);
      toast.success(t("bank.archiveDeleted"));
      await loadArchives();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    }
  };

  const filteredMembers = useMemo(() => {
    const q = normalizeText(memberQuery.trim());
    const list = q
      ? members.filter((m) => normalizeText(m.AccountName || String(m.UserID)).includes(q))
      : members;
    return [...list].sort((a, b) => Number(admins.has(String(b.UserID))) - Number(admins.has(String(a.UserID))));
  }, [members, memberQuery, admins]);

  const filteredCommands = useMemo(() => {
    const q = normalizeText(commandQuery.trim());
    if (!q) return commands;
    return commands.filter((cmd) => normalizeText(cmd.commadReference || "").includes(q));
  }, [commands, commandQuery]);

  const filteredLog = useMemo(() => {
    const lines = logText.split("\n").filter((line) => line.trim());
    const q = normalizeText(logSearch.trim());
    return q ? lines.filter((line) => normalizeText(line).includes(q)) : lines;
  }, [logText, logSearch]);

  const isBasic = user?.offer === "basic";

  return (
    <>
      <BackHead eyebrow="BotFarm" title={t("bank.title", { igg: id })} sub={t("bank.subtitle")} igg={id}>
        <Button variant="outline" icon="refresh" onClick={load} loading={loading}>
          {t("bank.refresh")}
        </Button>
      </BackHead>

      {isBasic ? <Banner tone="warn" className="mb-2">{t("bank.basicBanner")}</Banner> : null}

      <div className="toolbar">
        <div className="seg" role="tablist">
          {[
            ["settings", "sliders", t("bank.tabSettings")],
            ["members", "users", t("bank.tabMembers")],
            ["commands", "terminal", t("bank.tabCommands")],
            ["log", "scroll", t("bank.tabLog")],
          ].map(([key, icon, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={`seg-item ${tab === key ? "active" : ""}`} onClick={() => openTab(key)}>
              <Icon name={icon} size={16} />
              {label}
            </button>
          ))}
        </div>
        <div className="toolbar-spacer" />
        <div className="inline">
          <Button variant="ghost" size="sm" icon="bolt" onClick={() => navigate(`/speed/${encodeURIComponent(id)}`)}>
            {t("bank.speedShortcut")}
          </Button>
          <Button variant="ghost" size="sm" icon="target" onClick={() => navigate(`/hunt-stats/${encodeURIComponent(id)}`)}>
            {t("bank.huntShortcut")}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={90} />
          <Skeleton height={240} />
        </div>
      ) : loadError ? (
        <Card>
          <Banner tone="danger">{loadError}</Banner>
          <div className="mt-2">
            <Button variant="outline" icon="refresh" onClick={load}>
              {t("common.retry")}
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {tab === "settings" ? (
            <div className="split-grid">
              <Card>
                <div className="card-title" style={{ marginBottom: 14 }}>
                  <Icon name="bank" size={18} />
                  {t("bank.tabSettings")}
                </div>
                <div className="stack-sm">
                  <ToggleRow label={t("bank.enableBank")} hint={t("bank.enableBankHint")} checked={cfg.enableBank} onChange={(v) => setCfgField("enableBank", v)} />
                  <ToggleRow label={t("bank.allowGuildChat")} hint={t("bank.allowGuildChatHint")} checked={cfg.allowChatCommands} onChange={(v) => setCfgField("allowChatCommands", v)} />
                  <ToggleRow label={t("bank.allowPrivate")} hint={t("bank.allowPrivateHint")} checked={cfg.allowMailCommands} onChange={(v) => setCfgField("allowMailCommands", v)} />
                  <ToggleRow label={t("bank.external")} hint={t("bank.externalHint")} checked={cfg.allowExternalCommands} onChange={(v) => setCfgField("allowExternalCommands", v)} />
                  <ToggleRow label={t("bank.ignoreBalance")} hint={t("bank.ignoreBalanceHint")} checked={cfg.ignoreBalance} onChange={(v) => setCfgField("ignoreBalance", v)} />
                </div>
              </Card>
              <Card>
                <div className="card-title" style={{ marginBottom: 14 }}>
                  <Icon name="sliders" size={18} />
                  {t("bank.tabSettings")}
                </div>
                <div className="form-grid">
                  <div className="span-1">
                    <Input label={t("bank.prefix")} hint={t("bank.prefixHint", { prefix: cfg.cmdPrefix })} value={cfg.cmdPrefix} maxLength={3} onChange={(event) => setCfgField("cmdPrefix", event.target.value)} />
                  </div>
                  <div className="span-1">
                    <Input label={t("bank.sendLimit")} hint={t("bank.sendLimitHint")} type="number" value={cfg.maxSendLimit} onChange={(event) => setCfgField("maxSendLimit", event.target.value)} />
                  </div>
                  <div className="span-1">
                    <Input label={t("bank.distance")} hint={t("bank.distanceHint")} type="number" value={cfg.maxSendDistance} onChange={(event) => setCfgField("maxSendDistance", event.target.value)} />
                  </div>
                  <div className="span-1">
                    <Input label={t("bank.buildspam")} hint={t("bank.buildspamHint")} type="number" value={cfg.BuildspamMinimum} onChange={(event) => setCfgField("BuildspamMinimum", event.target.value)} />
                  </div>
                </div>
              </Card>
            </div>
          ) : null}

          {tab === "members" ? (
            <Card>
              <div className="card-head">
                <div>
                  <div className="card-title">
                    <Icon name="users" size={18} />
                    {t("bank.members")}
                  </div>
                  <div className="card-sub">{t("bank.membersHint")}</div>
                </div>
                <Button variant="outline" size="sm" icon="refresh" onClick={resetBalances}>
                  {t("bank.resetBalances")}
                </Button>
              </div>
              <div className="input-icon" style={{ marginBottom: 12 }}>
                <Icon name="search" size={17} />
                <input className="input" placeholder={t("bank.searchMember")} value={memberQuery} onChange={(event) => setMemberQuery(event.target.value)} />
              </div>
              {filteredMembers.length === 0 ? (
                <EmptyState icon="users" title={t("bank.noMembers")} />
              ) : (
                <div className="stack-sm">
                  {filteredMembers.map((member) => {
                    const userId = String(member.UserID);
                    const isAdmin = admins.has(userId);
                    const marked = deleteIds.includes(userId);
                    return (
                      <div key={userId} className={`member-row ${marked ? "marked" : ""}`}>
                        <div className="inline" style={{ justifyContent: "space-between" }}>
                          <div className="inline">
                            <span className="acc-glyph off" style={{ width: 36, height: 36, borderRadius: 11 }}>
                              <Icon name="user" size={17} />
                            </span>
                            <div>
                              <b>{member.AccountName || `#${userId}`}</b>
                              <div className="small muted-3">ID {userId}</div>
                            </div>
                            {isAdmin ? <Badge tone="accent">{t("bank.adminBadge")}</Badge> : <Badge tone="muted">{t("bank.memberBadge")}</Badge>}
                          </div>
                          <div className="inline">
                            <Button variant="ghost" size="sm" icon="edit" onClick={() => setEditMember(member)}>
                              {t("bank.resources", { name: member.AccountName || `#${userId}` })}
                            </Button>
                            <Switch label={t("bank.adminBadge")} checked={isAdmin} onChange={() => toggleAdmin(userId)} />
                            <button
                              type="button"
                              className="btn-icon"
                              title={t("bank.deleteMembers")}
                              aria-label={t("bank.deleteMembers")}
                              onClick={() => setDeleteIds((prev) => (prev.includes(userId) ? prev.filter((x) => x !== userId) : [...prev, userId]))}
                            >
                              <Icon name={marked ? "undo" : "trash"} size={17} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {deleteIds.length ? (
                <Banner tone="warn" className="mt-2">
                  {t("bank.deleteMembersConfirm", { count: deleteIds.length })}
                </Banner>
              ) : null}
            </Card>
          ) : null}

          {tab === "commands" ? (
            <Card>
              <div className="card-head">
                <div>
                  <div className="card-title">
                    <Icon name="terminal" size={18} />
                    {t("bank.commands")}
                  </div>
                  <div className="card-sub">{t("bank.commandsHint")}</div>
                </div>
              </div>
              <div className="input-icon" style={{ marginBottom: 12 }}>
                <Icon name="search" size={17} />
                <input className="input" placeholder={t("bank.searchCommand")} value={commandQuery} onChange={(event) => setCommandQuery(event.target.value)} />
              </div>
              {filteredCommands.length === 0 ? (
                <EmptyState icon="terminal" title={t("bank.noCommands")} />
              ) : (
                <div className="stack-sm">
                  {filteredCommands.map((cmd, index) => (
                    <div key={`${cmd.commadReference}-${index}`} className="member-row">
                      <div className="inline" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                        <div className="inline">
                          <Switch
                            label={cmd.commadReference}
                            checked={cmd.enableCommand}
                            onChange={(next) =>
                              setCommands((prev) => prev.map((item, i) => (i === index ? { ...item, enableCommand: next } : item)))
                            }
                          />
                          <div>
                            <b className="mono">{cmd.commadReference}</b>
                            <div className="small muted-3">{cmd.bCommand}</div>
                          </div>
                        </div>
                        <div className="inline">
                          <label className="small muted-3" htmlFor={`rank-${index}`}>
                            {t("bank.minRank")}
                          </label>
                          <input
                            id={`rank-${index}`}
                            className="input"
                            style={{ width: 76 }}
                            type="number"
                            min={1}
                            value={cmd.minRank}
                            onChange={(event) =>
                              setCommands((prev) => prev.map((item, i) => (i === index ? { ...item, minRank: event.target.value } : item)))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ) : null}

          {tab === "log" ? (
            <div className="stack">
              <Card>
                <div className="card-head">
                  <div>
                    <div className="card-title">
                      <Icon name="scroll" size={18} />
                      {t("bank.logTitle")}
                    </div>
                  </div>
                  <div className="inline">
                    <Button variant="outline" size="sm" icon="refresh" loading={logLoading} onClick={loadLog}>
                      {t("common.refresh")}
                    </Button>
                    <Button variant="outline" size="sm" icon="archive" loading={archiveBusy} onClick={archiveNow}>
                      {t("bank.archive")}
                    </Button>
                  </div>
                </div>
                <div className="input-icon" style={{ marginBottom: 12 }}>
                  <Icon name="search" size={17} />
                  <input className="input" placeholder={t("bank.logSearch")} value={logSearch} onChange={(event) => setLogSearch(event.target.value)} />
                </div>
                {logError ? <Banner tone="danger">{logError}</Banner> : null}
                {logLoading ? (
                  <div className="inline muted">
                    <Spinner size={18} /> {t("common.loading")}
                  </div>
                ) : filteredLog.length === 0 ? (
                  <EmptyState icon="scroll" title={t("bank.logEmpty")} />
                ) : (
                  <pre className="log-box">{filteredLog.join("\n")}</pre>
                )}
              </Card>
              <Card>
                <div className="card-head">
                  <div>
                    <div className="card-title">
                      <Icon name="archive" size={18} />
                      {t("bank.archives")}
                    </div>
                  </div>
                </div>
                {archivesLoading ? (
                  <Skeleton height={54} />
                ) : archives.length === 0 ? (
                  <EmptyState icon="archive" title={t("bank.archivesEmpty")} />
                ) : (
                  <div className="stack-sm">
                    {archives.map((item, index) => {
                      const name = archiveName(item);
                      return (
                        <div key={`${name}-${index}`} className="row-card" style={{ background: "var(--panel-2)" }}>
                          <Icon name="scroll" size={17} />
                          <div className="row-main">
                            <div className="row-title mono" style={{ fontSize: 13 }}>
                              {name}
                            </div>
                          </div>
                          <Button variant="ghost" size="sm" icon="download" onClick={() => downloadArchive(item)}>
                            {t("bank.download")}
                          </Button>
                          <button type="button" className="btn-icon" onClick={() => removeArchive(item)} aria-label={t("common.delete")} title={t("common.delete")}>
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          ) : null}

          {tab !== "log" ? (
            <div className="save-bar">
              <div className="small muted-3 grow">{t("bank.subtitle")}</div>
              <Button icon="check" loading={saving} onClick={save}>
                {saving ? t("bank.saving") : t("bank.save")}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <Modal open={Boolean(editMember)} onClose={() => setEditMember(null)} title={editMember ? t("bank.resources", { name: editMember.AccountName || editMember.UserID }) : ""}>
        {editMember ? (
          <div className="stack-sm">
            <p className="small muted">{t("bank.maxResource")}</p>
            <div className="form-grid">
              {RESOURCE_KEYS.map((key, index) => (
                <div className="span-1" key={key}>
                  <Input
                    label={t(`bank.${key}`)}
                    type="number"
                    value={memberBalance(editMember)[index] ?? 0}
                    onChange={(event) => setBalance(String(editMember.UserID), index, event.target.value)}
                  />
                </div>
              ))}
            </div>
            <div className="dialog-actions">
              <Button variant="ghost" onClick={() => setEditMember(null)}>
                {t("common.close")}
              </Button>
              <Button icon="check" onClick={() => setEditMember(null)}>
                {t("common.confirm")}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

/* ================================================================== */
/* Vitesse                                                             */
/* ================================================================== */

export function SpeedPage() {
  const { iggId = "" } = useParams();
  const id = String(iggId);
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    useBagResource: false,
    randomizeSpeed: false,
    speedGear: "",
    supplySpeed: "",
    acceptedRisk: false,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await classicApi.speedGet(id);
      const data = res?.settings ?? res ?? {};
      setForm({
        useBagResource: Boolean(data.useBagResource),
        randomizeSpeed: Boolean(data.randomizeSpeed),
        speedGear: data.speedGear ?? "",
        supplySpeed: data.supplySpeed ?? "",
        acceptedRisk: Boolean(data.acceptedRisk),
      });
    } catch (err) {
      setLoadError(errorMessage(err, t("speed.loadError")));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const gear = toNumber(form.speedGear, 0);
  const supply = toNumber(form.supplySpeed, 0);
  const preview = useMemo(() => {
    if (gear <= 0 || supply <= 0) return null;
    const ratio = supply / gear;
    return { ratio, percent: Math.round(ratio * 100) };
  }, [gear, supply]);

  const isBasic = user?.offer === "basic";

  const save = async () => {
    if (!form.acceptedRisk) {
      toast.info(t("speed.needAccept"));
      return;
    }
    setSaving(true);
    try {
      const res = await classicApi.speedSave(id, {
        useBagResource: form.useBagResource,
        randomizeSpeed: form.randomizeSpeed,
        speedGear: toNumber(form.speedGear, 0),
        supplySpeed: toNumber(form.supplySpeed, 0),
        acceptedRisk: true,
      });
      if (res?.maintenanceMode) toast.info(t("speed.savedMaintenance"));
      else toast.success(t("speed.saved"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <BackHead eyebrow="BotFarm" title={t("speed.title", { igg: id })} sub={t("speed.subtitle")} igg={id} />

      {isBasic ? <Banner tone="warn" className="mb-2">{t("speed.basic")}</Banner> : null}

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={90} />
          <Skeleton height={240} />
        </div>
      ) : loadError ? (
        <Card>
          <Banner tone="danger">{loadError}</Banner>
          <div className="mt-2">
            <Button variant="outline" icon="refresh" onClick={load}>
              {t("common.retry")}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="split-grid">
          <Card>
            <div className="card-title" style={{ marginBottom: 14 }}>
              <Icon name="bolt" size={18} />
              {t("speed.title", { igg: id })}
            </div>
            <div className="stack-sm">
              <Banner tone="info">{t("speed.info")}</Banner>
              <ToggleRow label={t("speed.useBag")} hint={t("speed.useBagHint")} checked={form.useBagResource} onChange={(v) => setField("useBagResource", v)} />
              <ToggleRow label={t("speed.random")} hint={t("speed.randomHint")} checked={form.randomizeSpeed} onChange={(v) => setField("randomizeSpeed", v)} />
              <div className="form-grid">
                <div className="span-1">
                  <Input label={t("speed.gear")} hint={t("speed.gearHint")} type="number" min={0} value={form.speedGear} onChange={(event) => setField("speedGear", event.target.value)} />
                </div>
                <div className="span-1">
                  <Input label={t("speed.supply")} hint={t("speed.seconds")} type="number" min={0} value={form.supplySpeed} onChange={(event) => setField("supplySpeed", event.target.value)} />
                </div>
              </div>
            </div>
          </Card>

          <div className="stack">
            <Card>
              <div className="card-title" style={{ marginBottom: 12 }}>
                <Icon name="activity" size={18} />
                {t("speed.preview")}
              </div>
              {preview ? (
                <div className="stack-sm">
                  <div className="stat-value" style={{ fontSize: 34 }}>
                    {preview.percent} %
                  </div>
                  <div className="inf-progress">
                    <span style={{ width: `${Math.min(100, preview.percent)}%` }} />
                  </div>
                  <p className="small muted-3">{t("speed.previewNote", { seconds: supply || "—" })}</p>
                </div>
              ) : (
                <p className="small muted-3">{t("speed.previewNote", { seconds: supply || "—" })}</p>
              )}
            </Card>

            <Card>
              <div className="card-title" style={{ marginBottom: 10, color: "var(--warn)" }}>
                <Icon name="alert" size={18} />
                {t("speed.warningTitle")}
              </div>
              <p className="small muted" style={{ marginBottom: 12 }}>
                {t("speed.warningText")}
              </p>
              <label className="check-inline">
                <input type="checkbox" checked={form.acceptedRisk} onChange={(event) => setField("acceptedRisk", event.target.checked)} />
                <span>{t("speed.accept")}</span>
              </label>
            </Card>
          </div>

          <div className="save-bar" style={{ gridColumn: "1 / -1" }}>
            <div className="small muted-3 grow">{t("speed.subtitle")}</div>
            <Button icon="check" loading={saving} disabled={!form.acceptedRisk} onClick={save}>
              {t("speed.save")}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

/* ================================================================== */
/* Statistiques de chasse                                              */
/* ================================================================== */

const EXPORT_METHODS = [
  { label: "TXT", value: 1 },
  { label: "XLSX", value: 2 },
  { label: "CSV", value: 3 },
  { label: "HTML", value: 4 },
];

const RESET_DAYS = [
  { key: "monday", value: 1 },
  { key: "tuesday", value: 2 },
  { key: "wednesday", value: 3 },
  { key: "thursday", value: 4 },
  { key: "friday", value: 5 },
  { key: "saturday", value: 6 },
  { key: "sunday", value: 0 },
];

export function HuntStatsPage() {
  const { iggId = "" } = useParams();
  const id = String(iggId);
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const { confirm, alert } = useDialog();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    enabled: false,
    exportMethod: 2,
    resetDay: 1,
    pointGoalHunt: [0, 1, 3, 9, 18],
    finalPointGoalHunt: 50,
  });
  const [channelId, setChannelId] = useState(null);
  const [channelBusy, setChannelBusy] = useState(false);
  const [hostModal, setHostModal] = useState(false);
  const [host, setHost] = useState("support");
  const [guildId, setGuildId] = useState("");
  const [inviteUrl, setInviteUrl] = useState(null);
  const [inviteBusy, setInviteBusy] = useState(false);

  const isBasic = user?.offer === "basic";

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await classicApi.huntGet(id);
      const data = res?.settings ?? res ?? {};
      setForm({
        enabled: Boolean(data.enabled),
        exportMethod: Number(data.exportMethod) || 2,
        resetDay: data.resetDay == null ? 1 : Number(data.resetDay),
        pointGoalHunt: [0, 1, 2, 3, 4].map((i) => Number(data.pointGoalHunt?.[i] ?? [0, 1, 3, 9, 18][i])),
        finalPointGoalHunt: data.finalPointGoalHunt == null ? 50 : Number(data.finalPointGoalHunt),
      });
      setChannelId(data.statsChannelId ? String(data.statsChannelId) : null);
    } catch (err) {
      setLoadError(errorMessage(err, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const setGoal = (index, value) => {
    setForm((prev) => {
      const next = prev.pointGoalHunt.slice();
      next[index] = value;
      return { ...prev, pointGoalHunt: next };
    });
  };

  const save = async () => {
    if (isBasic) {
      toast.info(t("hunt.basic"));
      return;
    }
    setSaving(true);
    try {
      const res = await classicApi.huntSave(id, {
        enabled: form.enabled,
        exportMethod: Number(form.exportMethod),
        resetDay: Number(form.resetDay),
        pointGoalHunt: form.pointGoalHunt.map((value) => toNumber(value, 0)),
        finalPointGoalHunt: toNumber(form.finalPointGoalHunt, 50) || 50,
      });
      if (res?.maintenanceMode) toast.info(t("hunt.savedMaintenance"));
      else toast.success(t("hunt.saved"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setSaving(false);
    }
  };

  const openChannel = () => {
    if (!channelId) return;
    window.open(`https://discord.com/channels/${DISCORD_GUILD_ID}/${channelId}`, "_blank", "noopener,noreferrer");
  };

  const startCreate = () => {
    if (isBasic) {
      toast.info(t("hunt.basic"));
      return;
    }
    setHost("support");
    setGuildId("");
    setInviteUrl(null);
    setHostModal(true);
  };

  const createChannel = async () => {
    if (host === "guild" && !guildId.trim()) {
      toast.info(t("hunt.guildIdPh"));
      return;
    }
    setChannelBusy(true);
    try {
      const res = await classicApi.statsChannelCreate(id, { host, guildId: host === "guild" ? guildId.trim() : null });
      if (res?.needsAdmin) {
        setInviteUrl(res.inviteUrl || null);
        setHostModal(false);
        if (res.message) toast.info(res.message);
      } else if (res?.success) {
        if (res.channelId) setChannelId(String(res.channelId));
        setHostModal(false);
        toast.success(res.alreadyExists ? t("hunt.channelExists") : t("hunt.channelCreated"));
        await load();
      } else {
        toast.error(res?.error || t("common.error"));
      }
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setChannelBusy(false);
    }
  };

  const fetchInvite = async () => {
    setInviteBusy(true);
    try {
      const res = await classicApi.statsInviteUrl(id);
      if (res?.inviteUrl) setInviteUrl(res.inviteUrl);
      else toast.info(t("hunt.channelNone"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setInviteBusy(false);
    }
  };

  const deleteChannel = async () => {
    const ok = await confirm({
      title: t("hunt.deleteChannel"),
      message: t("hunt.deleteChannelConfirm"),
      confirmLabel: t("hunt.deleteChannel"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    setChannelBusy(true);
    try {
      await classicApi.statsChannelDelete(id);
      setChannelId(null);
      setInviteUrl(null);
      toast.success(t("hunt.channelDeleted"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setChannelBusy(false);
    }
  };

  return (
    <>
      <BackHead eyebrow="BotFarm" title={t("hunt.title", { igg: id })} sub={t("hunt.subtitle")} igg={id} />

      {isBasic ? <Banner tone="warn" className="mb-2">{t("hunt.basic")}</Banner> : null}

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={90} />
          <Skeleton height={260} />
        </div>
      ) : loadError ? (
        <Card>
          <Banner tone="danger">{loadError}</Banner>
          <div className="mt-2">
            <Button variant="outline" icon="refresh" onClick={load}>
              {t("common.retry")}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="split-grid">
          <div className="stack">
            <Card>
              <div className="card-title" style={{ marginBottom: 14 }}>
                <Icon name="target" size={18} />
                {t("hunt.title", { igg: id })}
              </div>
              <div className="stack-sm">
                <Banner tone="info">{t("hunt.info")}</Banner>
                <ToggleRow label={t("hunt.enable")} hint={t("hunt.enableHint")} checked={form.enabled} onChange={(v) => setField("enabled", v)} />
                <div className="form-grid">
                  <div className="span-1">
                    <Select
                      label={t("hunt.exportMethod")}
                      hint={t("hunt.exportMethodHint")}
                      value={form.exportMethod}
                      onChange={(event) => setField("exportMethod", Number(event.target.value))}
                      options={EXPORT_METHODS}
                    />
                  </div>
                  <div className="span-1">
                    <Select
                      label={t("hunt.resetDay")}
                      value={form.resetDay}
                      onChange={(event) => setField("resetDay", Number(event.target.value))}
                      options={RESET_DAYS.map((day) => ({ value: day.value, label: t(`hunt.days.${day.value}`) }))}
                    />
                  </div>
                </div>
                <div className="field-label" style={{ marginTop: 4 }}>
                  {t("hunt.pointsTitle")}
                </div>
                <p className="small muted-3">{t("hunt.pointsHint")}</p>
                <div className="form-grid">
                  {form.pointGoalHunt.map((goal, index) => (
                    <div className="span-1" key={index}>
                      <Input label={t("hunt.lvl", { level: index + 1 })} type="number" min={0} value={goal} onChange={(event) => setGoal(index, event.target.value)} />
                    </div>
                  ))}
                  <div className="span-2">
                    <Input label={t("hunt.goal")} type="number" min={0} value={form.finalPointGoalHunt} onChange={(event) => setField("finalPointGoalHunt", event.target.value)} />
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="stack">
            <Card>
              <div className="card-title" style={{ marginBottom: 12 }}>
                <Icon name="discord" size={18} />
                {t("hunt.channelTitle")}
              </div>
              {channelId ? (
                <div className="stack-sm">
                  <div className="row-card" style={{ background: "var(--panel-2)" }}>
                    <Icon name="checkCircle" size={18} />
                    <div className="row-main">
                      <div className="row-title">{t("hunt.channelCreated")}</div>
                      <div className="row-sub mono">{channelId}</div>
                    </div>
                  </div>
                  <div className="inline">
                    <Button variant="outline" icon="external" onClick={openChannel}>
                      {t("hunt.openChannel")}
                    </Button>
                    <Button variant="ghost" icon="trash" loading={channelBusy} onClick={deleteChannel}>
                      {t("hunt.deleteChannel")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="stack-sm">
                  <p className="small muted-3">{t("hunt.channelNone")}</p>
                  <Button icon="plus" onClick={startCreate}>
                    {t("hunt.createChannel")}
                  </Button>
                </div>
              )}
              {inviteUrl ? (
                <div className="stack-sm" style={{ marginTop: 12 }}>
                  <Banner tone="info">{t("hunt.inviteUrl")}</Banner>
                  <div className="input-group">
                    <input className="input mono" style={{ fontSize: 12 }} readOnly value={inviteUrl} onFocus={(event) => event.currentTarget.select()} />
                    <Button
                      variant="outline"
                      icon="copy"
                      onClick={() => {
                        navigator.clipboard?.writeText(inviteUrl).then(() => toast.success(t("common.copied"))).catch(() => {});
                      }}
                    >
                      {t("common.copy")}
                    </Button>
                  </div>
                  <Button variant="ghost" size="sm" icon="refresh" loading={inviteBusy} onClick={fetchInvite}>
                    {t("common.refresh")}
                  </Button>
                </div>
              ) : null}
            </Card>

            <Card>
              <div className="card-title" style={{ marginBottom: 12 }}>
                <Icon name="info" size={18} />
                {t("hunt.tutorialTitle")}
              </div>
              <ol className="tutorial-list">
                <li>{t("hunt.tutorial1")}</li>
                <li>{t("hunt.tutorial2")}</li>
                <li>{t("hunt.tutorial3", { prefix: "!" })}</li>
              </ol>
              <div className="inline" style={{ marginTop: 12 }}>
                <Button variant="ghost" size="sm" icon="external" onClick={() => window.open(DISCORD_BOT_INVITE, "_blank", "noopener,noreferrer")}>
                  Discord
                </Button>
                <Button variant="ghost" size="sm" icon="external" onClick={() => window.open(DISCORD_ID_HELP, "_blank", "noopener,noreferrer")}>
                  ID Discord
                </Button>
              </div>
            </Card>
          </div>

          <div className="save-bar" style={{ gridColumn: "1 / -1" }}>
            <div className="small muted-3 grow">{t("hunt.subtitle")}</div>
            <Button icon="check" loading={saving} onClick={save}>
              {t("hunt.save")}
            </Button>
          </div>
        </div>
      )}

      <Modal open={hostModal} onClose={() => !channelBusy && setHostModal(false)} title={t("hunt.chooseHostTitle")}>
        <div className="stack-sm">
          <p className="muted">{t("hunt.chooseHostSub")}</p>
          <button type="button" className={`slot-btn ${host === "support" ? "on" : ""}`} onClick={() => setHost("support")}>
            <span className="slot-radio">{host === "support" ? <Icon name="check" size={13} /> : null}</span>
            <span className="grow">
              <b>{t("hunt.hostSupport")}</b>
              <span className="small muted-3" style={{ display: "block" }}>
                {t("hunt.hostSupportDesc")}
              </span>
            </span>
          </button>
          <button type="button" className={`slot-btn ${host === "guild" ? "on" : ""}`} onClick={() => setHost("guild")}>
            <span className="slot-radio">{host === "guild" ? <Icon name="check" size={13} /> : null}</span>
            <span className="grow">
              <b>{t("hunt.hostGuild")}</b>
              <span className="small muted-3" style={{ display: "block" }}>
                {t("hunt.hostGuildDesc")}
              </span>
            </span>
          </button>
          {host === "guild" ? <Input label={t("hunt.guildId")} placeholder={t("hunt.guildIdPh")} value={guildId} onChange={(event) => setGuildId(event.target.value.replace(/\D/g, ""))} icon="hash" /> : null}
          <div className="dialog-actions">
            <Button variant="ghost" onClick={() => setHostModal(false)} disabled={channelBusy}>
              {t("common.cancel")}
            </Button>
            <Button icon="plus" loading={channelBusy} onClick={createChannel}>
              {t("hunt.verifyCreate")}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
