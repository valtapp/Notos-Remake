import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Icon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { useDialog } from "@/lib/dialog";
import { errorMessage } from "@/lib/api";
import { classicApi, discordApi, sharesApi, transfersApi } from "@/lib/endpoints";
import { Badge, Banner, Button, Card, EmptyState, Input, PageHead, Skeleton, Spinner } from "@/components/ui";
import { extractList } from "@/lib/useAsync";
import { formatShortDate } from "@/lib/format";

function classicId(acc) {
  return acc.iggId ?? acc.igg ?? acc.id ?? "";
}

/* ================================================================== */
/* Partages                                                            */
/* ================================================================== */

export function SharesPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState("mine");
  const [mine, setMine] = useState([]);
  const [shared, setShared] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mineRes, sharedRes] = await Promise.allSettled([sharesApi.myAccounts(), sharesApi.sharedWithMe()]);
      if (mineRes.status === "fulfilled") setMine(extractList(mineRes.value, ["accounts"]));
      if (sharedRes.status === "fulfilled") setShared(extractList(sharedRes.value, ["accounts"]));
      if (mineRes.status === "rejected" && sharedRes.status === "rejected") {
        setError(errorMessage(mineRes.reason, t("shares.loadError")));
      }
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
        eyebrow="BotFarm"
        title={t("shares.title")}
        sub={t("shares.subtitle")}
        actions={
          <Button variant="outline" icon="refresh" onClick={load} loading={loading}>
            {t("common.refresh")}
          </Button>
        }
      />

      <div className="toolbar">
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "mine"} className={`seg-item ${tab === "mine" ? "active" : ""}`} onClick={() => setTab("mine")}>
            <Icon name="share" size={16} />
            {t("shares.tabMine")}
            <span className="seg-count">{mine.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === "shared"} className={`seg-item ${tab === "shared" ? "active" : ""}`} onClick={() => setTab("shared")}>
            <Icon name="users" size={16} />
            {t("shares.tabShared")}
            <span className="seg-count">{shared.length}</span>
          </button>
        </div>
      </div>

      {error ? <Banner tone="danger" className="mb-2">{error}</Banner> : null}

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={84} />
          <Skeleton height={84} />
        </div>
      ) : tab === "mine" ? (
        mine.length === 0 ? (
          <EmptyState icon="share" title={t("shares.empty")} text={t("shares.emptyText")} />
        ) : (
          <div className="stack-sm">
            {mine.map((acc) => {
              const igg = String(classicId(acc));
              const people = Array.isArray(acc.sharedWith) ? acc.sharedWith : [];
              return (
                <Card key={igg}>
                  <div className="inline" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                    <div className="inline">
                      <span className="acc-glyph off" style={{ width: 40, height: 40, borderRadius: 12 }}>
                        <Icon name="server" size={19} />
                      </span>
                      <div>
                        <b>{acc.accountName || acc.name || igg}</b>
                        <div className="small muted-3">IGG {igg}</div>
                      </div>
                    </div>
                    <div className="inline">
                      <Badge tone={people.length ? "accent" : "muted"}>
                        {people.length ? t("shares.people", { count: people.length }) : t("shares.notShared")}
                      </Badge>
                      <Button variant="outline" size="sm" icon="share" onClick={() => navigate(`/shares/${encodeURIComponent(igg)}`)}>
                        {t("shares.invite")}
                      </Button>
                    </div>
                  </div>
                  {people.length ? (
                    <div className="stack-sm" style={{ marginTop: 12 }}>
                      {people.map((person) => (
                        <div key={person.sharedWithUserId ?? person.userId ?? person.userEmail} className="row-card" style={{ background: "var(--panel-2)" }}>
                          <Icon name="user" size={16} />
                          <div className="row-main">
                            <div className="row-title">{person.userName || person.userEmail || `#${person.sharedWithUserId}`}</div>
                            <div className="row-sub">{person.userEmail}</div>
                          </div>
                          {person.createdAt ? <Badge tone="ok">{t("shares.since", { date: formatShortDate(person.createdAt) })}</Badge> : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        )
      ) : shared.length === 0 ? (
        <EmptyState icon="users" title={t("shares.emptySharedTitle")} text={t("shares.emptySharedText")} />
      ) : (
        <div className="account-grid">
          {shared.map((acc) => {
            const igg = String(classicId(acc));
            return (
              <div key={igg} role="button" tabIndex={0} className="acc-card" onClick={() => navigate(`/accounts/${encodeURIComponent(igg)}`)} onKeyDown={(event) => event.key === "Enter" && navigate(`/accounts/${encodeURIComponent(igg)}`)}>
                <div className="acc-top">
                  <span className="acc-glyph off">
                    <Icon name="share" size={20} />
                  </span>
                  <div className="acc-names">
                    <div className="acc-name">{acc.accountName || acc.name || igg}</div>
                    <div className="acc-igg">IGG {igg}</div>
                  </div>
                  <Badge tone="violet">{t("shares.owner")}</Badge>
                </div>
                <div className="acc-meta">
                  <Badge tone="muted">
                    <Icon name="user" size={12} />
                    {acc.ownerName || acc.ownerEmail || acc.sharedBy || "—"}
                  </Badge>
                </div>
                <div className="acc-actions">
                  <span className="grow" />
                  <span className="small muted-3 inline">
                    {t("shares.open")}
                    <Icon name="chevronRight" size={15} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export function ShareDetailPage() {
  const { iggId = "" } = useParams();
  const id = String(iggId);
  const { t } = useI18n();
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useDialog();

  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [revoking, setRevoking] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await sharesApi.myAccounts();
      const list = extractList(res, ["accounts"]);
      setAccount(list.find((item) => String(classicId(item)) === id) || null);
    } catch (err) {
      setError(errorMessage(err, t("shares.loadError")));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  const people = Array.isArray(account?.sharedWith) ? account.sharedWith : [];

  const invite = async (event) => {
    event.preventDefault();
    const clean = email.trim();
    if (!clean || !clean.includes("@")) {
      toast.error(t("shares.invalidEmail"));
      return;
    }
    setSending(true);
    try {
      const res = await sharesApi.invite(id, clean);
      toast.success(res?.message || t("shares.sent", { email: clean }));
      setEmail("");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setSending(false);
    }
  };

  const revoke = async (person) => {
    const userId = person.sharedWithUserId ?? person.userId ?? person.id;
    const ok = await confirm({
      title: t("shares.revoke"),
      message: t("shares.revokeConfirm", { name: person.userName || person.userEmail || `#${userId}` }),
      confirmLabel: t("shares.revoke"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    setRevoking(userId);
    try {
      await sharesApi.revoke(id, userId);
      toast.success(t("shares.revoked"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setRevoking(null);
    }
  };

  return (
    <>
      <PageHead
        eyebrow={t("shares.eyebrow")}
        title={account ? account.accountName || account.name || id : t("shares.title")}
        sub={t("shares.subtitle")}
        actions={
          <Button variant="outline" icon="arrowLeft" onClick={() => navigate("/shares")}>
            {t("shares.back")}
          </Button>
        }
      />

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={120} />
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
            <div className="card-title" style={{ marginBottom: 10 }}>
              <Icon name="share" size={18} />
              {t("shares.inviteTitle")}
            </div>
            <p className="small muted" style={{ marginBottom: 14 }}>
              {t("shares.inviteText", { account: account ? account.accountName || account.name || id : id })}
            </p>
            <form className="stack-sm" onSubmit={invite}>
              <Input label={t("shares.emailPh")} type="email" icon="mail" placeholder={t("shares.emailPh")} value={email} onChange={(event) => setEmail(event.target.value)} />
              <Button type="submit" icon="send" loading={sending}>
                {sending ? t("shares.sending") : t("shares.send")}
              </Button>
            </form>
          </Card>

          <Card>
            <div className="card-title" style={{ marginBottom: 12 }}>
              <Icon name="users" size={18} />
              {t("shares.people", { count: people.length })}
            </div>
            {people.length === 0 ? (
              <EmptyState icon="users" title={t("shares.notShared")} />
            ) : (
              <div className="stack-sm">
                {people.map((person) => {
                  const userId = person.sharedWithUserId ?? person.userId ?? person.id;
                  return (
                    <div key={userId} className="row-card" style={{ background: "var(--panel-2)" }}>
                      <Icon name="user" size={17} />
                      <div className="row-main">
                        <div className="row-title">{person.userName || person.userEmail || `#${userId}`}</div>
                        <div className="row-sub">
                          {person.userEmail}
                          {person.createdAt ? ` · ${t("shares.since", { date: formatShortDate(person.createdAt) })}` : ""}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" icon="trash" loading={revoking === userId} onClick={() => revoke(person)}>
                        {t("shares.revoke")}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}

/* ================================================================== */
/* Transferts                                                          */
/* ================================================================== */

function transferStatus(transfer, t) {
  const raw = String(transfer.status || "").toLowerCase();
  if (raw.includes("accept")) return { tone: "ok", label: t("transfer.accepted") };
  if (raw.includes("declin")) return { tone: "danger", label: t("transfer.declined") };
  if (raw.includes("cancel")) return { tone: "muted", label: t("transfer.canceled") };
  if (raw.includes("expire")) return { tone: "muted", label: t("transfer.expired") };
  return { tone: "warn", label: t("transfer.pending") };
}

export function TransferPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useDialog();

  const [tab, setTab] = useState("send");
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [discordLinked, setDiscordLinked] = useState(false);
  const [busy, setBusy] = useState(null);

  const [selected, setSelected] = useState(null);
  const [step, setStep] = useState("form"); // form | code
  const [email, setEmail] = useState("");
  const [channel, setChannel] = useState(null); // email | discord
  const [code, setCode] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, inRes, outRes, discordRes] = await Promise.all([
        classicApi.accounts().catch(() => ({ accounts: [] })),
        transfersApi.incoming().catch(() => ({ transfers: [] })),
        transfersApi.outgoing().catch(() => ({ transfers: [] })),
        discordApi.status().catch(() => ({ linked: false })),
      ]);
      setAccounts(extractList(accRes, ["accounts"]));
      setIncoming(extractList(inRes, ["transfers"]));
      setOutgoing(extractList(outRes, ["transfers"]));
      setDiscordLinked(Boolean(discordRes?.linked));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const pendingFor = (igg) => outgoing.find((item) => String(item.accountIggId ?? item.iggId) === String(igg) && !["accepted", "declined", "canceled", "expired"].some((s) => String(item.status || "").toLowerCase().includes(s)));

  const startTransfer = (acc) => {
    const igg = String(classicId(acc));
    if (pendingFor(igg)) {
      toast.info(t("transfer.alreadyPending"));
      return;
    }
    setSelected(acc);
    setStep("form");
    setEmail("");
    setChannel(null);
    setCode("");
  };

  const reset = () => {
    setSelected(null);
    setStep("form");
    setEmail("");
    setChannel(null);
    setCode("");
  };

  const requestCode = async () => {
    const clean = email.trim();
    if (!clean || !clean.includes("@")) {
      toast.error(t("transfer.invalidEmail"));
      return;
    }
    if (!channel) {
      toast.error(t("transfer.chooseChannel"));
      return;
    }
    if (channel === "discord" && !discordLinked) {
      toast.error(t("transfer.discordUnlinked"));
      return;
    }
    setWorking(true);
    try {
      const res = await transfersApi.requestCode(String(classicId(selected)), channel);
      if (res && res.success === false) throw new Error(res.error || res.message || t("common.error"));
      toast.success(res?.message || t("transfer.codeSent"));
      setStep("code");
      setCode("");
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setWorking(false);
    }
  };

  const initiate = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      toast.error(t("transfer.invalidCode"));
      return;
    }
    setWorking(true);
    try {
      const res = await transfersApi.initiate(String(classicId(selected)), email.trim(), code.trim());
      if (res && res.success === false) throw new Error(res.error || res.message || t("common.error"));
      toast.success(t("transfer.sent", { email: email.trim() }));
      reset();
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("transfer.invalidCode")));
    } finally {
      setWorking(false);
    }
  };

  const accept = async (transfer) => {
    const ok = await confirm({
      title: t("transfer.accept"),
      message: t("transfer.acceptConfirm", { account: transfer.accountName || transfer.accountIggId, from: transfer.fromName || transfer.fromEmail || "—" }),
      confirmLabel: t("transfer.accept"),
      cancelLabel: t("common.cancel"),
    });
    if (!ok) return;
    setBusy(transfer.token);
    try {
      await transfersApi.accept(transfer.token);
      toast.success(t("transfer.accepted"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  const decline = async (transfer) => {
    const ok = await confirm({
      title: t("transfer.decline"),
      message: t("transfer.declineConfirm"),
      confirmLabel: t("transfer.decline"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    setBusy(transfer.token);
    try {
      await transfersApi.decline(transfer.token);
      toast.success(t("transfer.declined"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (transfer) => {
    const ok = await confirm({
      title: t("transfer.cancel"),
      message: t("transfer.cancelConfirm", { email: transfer.toEmail || transfer.toName || "—" }),
      confirmLabel: t("transfer.cancel"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!ok) return;
    setBusy(transfer.id ?? transfer.token);
    try {
      await transfersApi.cancel(transfer.id ?? transfer.token);
      toast.success(t("transfer.canceled"));
      await load();
    } catch (err) {
      toast.error(errorMessage(err, t("common.error")));
    } finally {
      setBusy(null);
    }
  };

  const incomingList = useMemo(() => incoming, [incoming]);

  return (
    <>
      <PageHead
        eyebrow={t("transfer.eyebrow")}
        title={t("transfer.title")}
        sub={t("transfer.subtitle")}
        actions={
          <Button variant="outline" icon="refresh" onClick={load} loading={loading}>
            {t("common.refresh")}
          </Button>
        }
      />

      <div className="toolbar">
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "send"} className={`seg-item ${tab === "send" ? "active" : ""}`} onClick={() => setTab("send")}>
            <Icon name="send" size={16} />
            {t("transfer.tabSend")}
          </button>
          <button type="button" role="tab" aria-selected={tab === "received"} className={`seg-item ${tab === "received" ? "active" : ""}`} onClick={() => setTab("received")}>
            <Icon name="inbox" size={16} />
            {t("transfer.tabReceived")}
            {incomingList.length ? <span className="seg-count">{incomingList.length}</span> : null}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="stack-sm">
          <Skeleton height={84} />
          <Skeleton height={84} />
        </div>
      ) : tab === "send" ? (
        <div className="split-grid">
          <div className="stack">
            {!selected ? (
              <Card>
                <div className="card-title" style={{ marginBottom: 10 }}>
                  <Icon name="transfer" size={18} />
                  {t("transfer.start")}
                </div>
                <p className="small muted" style={{ marginBottom: 14 }}>
                  {t("transfer.intro")}
                </p>
                {accounts.length === 0 ? (
                  <EmptyState icon="server" title={t("transfer.noAccounts")} />
                ) : (
                  <div className="stack-sm">
                    {accounts.map((acc) => {
                      const igg = String(classicId(acc));
                      const pending = pendingFor(igg);
                      return (
                        <button key={igg} type="button" className="slot-btn" onClick={() => startTransfer(acc)}>
                          <span className="acc-glyph off" style={{ width: 34, height: 34, borderRadius: 10 }}>
                            <Icon name="server" size={16} />
                          </span>
                          <span className="grow" style={{ textAlign: "left" }}>
                            <b>{acc.name || acc.accountName || igg}</b>
                            <span className="small muted-3" style={{ display: "block" }}>
                              IGG {igg}
                            </span>
                          </span>
                          {pending ? <Badge tone="warn">{t("transfer.pending")}</Badge> : <Icon name="chevronRight" size={17} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>
            ) : step === "form" ? (
              <Card>
                <div className="card-head">
                  <div>
                    <div className="card-title">
                      <Icon name="transfer" size={18} />
                      {selected.name || selected.accountName || classicId(selected)}
                    </div>
                    <div className="card-sub">IGG {classicId(selected)}</div>
                  </div>
                  <Button variant="ghost" size="sm" icon="arrowLeft" onClick={reset}>
                    {t("common.back")}
                  </Button>
                </div>
                <div className="stack-sm">
                  <Input label={t("transfer.sendTo")} type="email" icon="mail" placeholder={t("transfer.emailPh")} value={email} onChange={(event) => setEmail(event.target.value)} />
                  <div>
                    <div className="field-label">{t("transfer.receiveVia")}</div>
                    <div className="inline">
                      <button type="button" className={`chip ${channel === "email" ? "on" : ""}`} onClick={() => setChannel("email")}>
                        <Icon name="mail" size={14} />
                        {t("transfer.viaEmail")}
                      </button>
                      <button type="button" className={`chip ${channel === "discord" ? "on" : ""}`} onClick={() => setChannel("discord")} disabled={!discordLinked}>
                        <Icon name="discord" size={14} />
                        {t("transfer.viaDiscord")}
                      </button>
                    </div>
                    {!discordLinked ? <div className="small muted-3" style={{ marginTop: 6 }}>{t("transfer.discordUnlinked")}</div> : null}
                  </div>
                  <Banner tone="warn">{t("transfer.irreversible")}</Banner>
                  <Button icon="send" loading={working} onClick={requestCode}>
                    {t("transfer.sendCode")}
                  </Button>
                </div>
              </Card>
            ) : (
              <Card>
                <div className="card-head">
                  <div>
                    <div className="card-title">
                      <Icon name="key" size={18} />
                      {t("transfer.codeLabel")}
                    </div>
                    <div className="card-sub">{t("transfer.codeSent")}</div>
                  </div>
                  <Button variant="ghost" size="sm" icon="arrowLeft" onClick={() => setStep("form")}>
                    {t("common.back")}
                  </Button>
                </div>
                <form className="stack-sm" onSubmit={initiate}>
                  <Input
                    label={t("transfer.codeLabel")}
                    inputMode="numeric"
                    maxLength={6}
                    placeholder={t("transfer.codePh")}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    icon="key"
                  />
                  <Button type="submit" icon="check" loading={working}>
                    {t("transfer.confirm")}
                  </Button>
                </form>
              </Card>
            )}
          </div>

          <Card>
            <div className="card-title" style={{ marginBottom: 12 }}>
              <Icon name="clock" size={18} />
              {t("transfer.pending")}
            </div>
            {outgoing.length === 0 ? (
              <p className="small muted-3">{t("transfer.noOutgoingText")}</p>
            ) : (
              <div className="stack-sm">
                {outgoing.map((transfer) => {
                  const status = transferStatus(transfer, t);
                  const key = transfer.id ?? transfer.token;
                  const active = status.tone === "warn";
                  return (
                    <div key={key} className="row-card" style={{ background: "var(--panel-2)", alignItems: "flex-start" }}>
                      <Icon name="transfer" size={17} />
                      <div className="row-main">
                        <div className="row-title">{transfer.accountName || transfer.accountIggId}</div>
                        <div className="row-sub">
                          {t("transfer.sendTo")} {transfer.toEmail || transfer.toName || "—"}
                        </div>
                        <div className="small muted-3" style={{ marginTop: 4 }}>
                          <Badge tone={status.tone}>{status.label}</Badge>
                          {transfer.expiresAt ? ` · ${formatShortDate(transfer.expiresAt)}` : ""}
                        </div>
                      </div>
                      {active ? (
                        <Button variant="ghost" size="sm" icon="x" loading={busy === key} onClick={() => cancel(transfer)}>
                          {t("transfer.cancel")}
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      ) : incomingList.length === 0 ? (
        <EmptyState icon="inbox" title={t("transfer.noIncoming")} text={t("transfer.noIncomingText")} />
      ) : (
        <div className="stack-sm">
          {incomingList.map((transfer) => {
            const status = transferStatus(transfer, t);
            const key = transfer.token ?? transfer.id;
            const active = status.tone === "warn";
            return (
              <Card key={key}>
                <div className="inline" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                  <div className="inline">
                    <span className="acc-glyph off" style={{ width: 40, height: 40, borderRadius: 12 }}>
                      <Icon name="transfer" size={19} />
                    </span>
                    <div>
                      <b>{transfer.accountName || transfer.accountIggId}</b>
                      <div className="small muted-3">
                        IGG {transfer.accountIggId} · {t("transfer.from", { name: transfer.fromName || transfer.fromEmail || "—" })}
                      </div>
                    </div>
                  </div>
                  <div className="inline">
                    <Badge tone={status.tone}>{status.label}</Badge>
                    {active ? (
                      <>
                        <Button size="sm" icon="check" loading={busy === key} onClick={() => accept(transfer)}>
                          {t("transfer.accept")}
                        </Button>
                        <Button variant="ghost" size="sm" icon="x" loading={busy === key} onClick={() => decline(transfer)}>
                          {t("transfer.decline")}
                        </Button>
                      </>
                    ) : null}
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

export function TransferDetailPage() {
  const { iggId = "" } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  useEffect(() => {
    navigate("/transfer", { replace: true, state: { iggId } });
  }, [navigate, iggId]);
  return (
    <div className="inline muted">
      <Spinner size={18} /> {t("common.loading")}
    </div>
  );
}
