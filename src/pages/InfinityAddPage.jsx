import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { errorMessage } from "@/lib/api";
import { infinityApi } from "@/lib/endpoints";
import { Badge, Banner, Button, Card, PageHead, Spinner } from "@/components/ui";
import { GoogleButton } from "@/components/GoogleButton";
import { extractList } from "@/lib/useAsync";
import { formatShortDate } from "@/lib/format";

const JWT_RE = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/;

function paramFrom(text, name) {
  const match = new RegExp(`[?&#]${name}=([^&#]*)`, "i").exec(text || "");
  if (!match) return null;
  try {
    return decodeURIComponent(match[1].replace(/\+/g, " "));
  } catch {
    return match[1];
  }
}

export default function InfinityAddPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(null); // null | "entry" | "paste" | "mint"
  const [entryUrl, setEntryUrl] = useState("");
  const [pasteValue, setPasteValue] = useState("");
  const [error, setError] = useState(null);
  const [added, setAdded] = useState(null);
  const [privateLink, setPrivateLink] = useState(null);
  const [privateBusy, setPrivateBusy] = useState(false);
  const [privateCopied, setPrivateCopied] = useState(false);
  const [slots, setSlots] = useState(null);

  const popupRef = useRef(null);
  const usedRef = useRef(false);
  const stepRef = useRef(null);
  stepRef.current = step;
  const privateInputRef = useRef(null);

  useEffect(() => {
    infinityApi
      .accounts()
      .then((res) => {
        if (res?.slots) setSlots(res.slots);
      })
      .catch(() => {});
  }, []);

  const mint = useCallback(
    async (fn) => {
      setStep("mint");
      setError(null);
      try {
        const res = await fn();
        if (res?.ok && res.iggid) {
          setAdded({
            iggid: String(res.iggid),
            name: res.name || String(res.iggid),
            expiresAt: res.expiresAt || null,
            locked: Boolean(res.locked),
          });
        } else {
          setError(res?.code === "NO_SLOT" ? t("infAdd.noSlotText") : res?.error || t("infAdd.addFailed"));
        }
      } catch (err) {
        setError(errorMessage(err, t("infAdd.addFailed")));
      } finally {
        setStep((prev) => (prev === "mint" ? null : prev));
      }
    },
    [t]
  );

  const mintIggToken = useCallback(
    (token) => {
      if (usedRef.current) return;
      usedRef.current = true;
      try {
        popupRef.current?.close?.();
      } catch {
        /* rien */
      }
      popupRef.current = null;
      mint(() => infinityApi.iggMint(token));
    },
    [mint]
  );

  const handlePasted = useCallback(
    (text) => {
      const jwt = JWT_RE.exec(text || "");
      if (jwt) {
        mintIggToken(jwt[0]);
        return true;
      }
      if (/embed\/result/i.test(text || "")) {
        const code = paramFrom(text, "code");
        const msg = paramFrom(text, "msg");
        setError(code === "908" || /meta info/i.test(msg || "") ? t("infAdd.igg908") : t("infAdd.iggResultError", { msg: msg || code || "?" }));
        return true;
      }
      return false;
    },
    [mintIggToken, t]
  );

  const openEntry = async () => {
    setError(null);
    setAdded(null);
    setStep("entry");
    let popup = null;
    try {
      popup = window.open("about:blank", "_blank");
    } catch {
      popup = null;
    }
    try {
      const res = await infinityApi.iggEntry();
      if (!res?.ok || !res.url) {
        try {
          popup?.close?.();
        } catch {
          /* rien */
        }
        setError(res?.error || t("infAdd.iggEntryFailed"));
        setStep(null);
        return;
      }
      usedRef.current = false;
      setEntryUrl(res.url);
      popupRef.current = popup;
      if (popup && !popup.closed) popup.location.href = res.url;
      setPasteValue("");
      setStep("paste");
    } catch (err) {
      try {
        popup?.close?.();
      } catch {
        /* rien */
      }
      setError(errorMessage(err, t("infAdd.iggEntryFailed")));
      setStep(null);
    }
  };

  useEffect(() => {
    if (step !== "paste") return undefined;
    const onMessage = (event) => {
      if (!popupRef.current || event.source !== popupRef.current) return;
      const raw = typeof event.data === "string" ? event.data : JSON.stringify(event.data ?? "");
      const jwt = JWT_RE.exec(raw);
      if (jwt) mintIggToken(jwt[0]);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [step, mintIggToken]);

  const readClipboard = async () => {
    setError(null);
    let text = "";
    try {
      if (!navigator.clipboard?.readText) throw new Error("clipboard");
      text = await navigator.clipboard.readText();
    } catch {
      setError(t("infAdd.clipboardDenied"));
      return;
    }
    if (!handlePasted(text)) setError(t("infAdd.clipboardEmpty"));
  };

  const submitPaste = (event) => {
    event.preventDefault();
    setError(null);
    if (!handlePasted(pasteValue.trim())) setError(t("infAdd.clipboardEmpty"));
  };

  const onGoogleCredential = (credential) => mint(() => infinityApi.googleMint(credential));

  const createPrivateLink = async () => {
    setError(null);
    setPrivateBusy(true);
    try {
      const res = await infinityApi.googlePrivateLink();
      if (res?.ok && res.token) {
        setPrivateLink({
          url: `${window.location.origin}/google-prive#t=${res.token}`,
          expiresAt: res.expiresAt || "",
        });
      } else {
        setError(res?.error || t("infAdd.privateFailed"));
      }
    } catch (err) {
      setError(errorMessage(err, t("infAdd.privateFailed")));
    } finally {
      setPrivateBusy(false);
    }
  };

  const copyPrivateLink = async () => {
    if (!privateLink) return;
    try {
      await navigator.clipboard.writeText(privateLink.url);
      setPrivateCopied(true);
      toast.success(t("infAdd.privateCopied"));
      window.setTimeout(() => setPrivateCopied(false), 3000);
    } catch {
      privateInputRef.current?.focus();
      privateInputRef.current?.select();
    }
  };

  const privateTime = privateLink?.expiresAt
    ? new Date(privateLink.expiresAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : "";
  const working = step === "entry" || step === "mint";

  return (
    <>
      <PageHead
        eyebrow="Notos Infinity"
        title={t("infAdd.title")}
        sub={t("infAdd.subtitle")}
        actions={
          <Button variant="outline" icon="arrowLeft" onClick={() => navigate("/")}>
            {t("infAdd.backToAccounts")}
          </Button>
        }
      />

      {added ? (
        <Card className="mb-2" style={{ borderColor: "rgba(92,227,159,0.35)" }}>
          <div className="inline" style={{ alignItems: "flex-start", gap: 14 }}>
            <span className="acc-glyph" style={{ color: "var(--ok)", background: "var(--ok-soft)", borderColor: "rgba(92,227,159,0.3)" }}>
              <Icon name="checkCircle" size={24} />
            </span>
            <div className="grow">
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17 }}>{t("infAdd.added", { name: added.name })}</div>
              <div className="small muted mt-1">{t("infAdd.addedHint")}</div>
              {added.locked ? (
                <div className="small mt-1" style={{ color: "var(--bad)" }}>
                  {t("infAdd.addedLocked")}
                </div>
              ) : added.expiresAt ? (
                <div className="small muted-3 mt-1">{t("infAdd.addedSlot", { date: formatShortDate(added.expiresAt) })}</div>
              ) : null}
            </div>
            <div className="inline">
              <Button onClick={() => navigate(`/notos-infinity/${encodeURIComponent(added.iggid)}`, { state: { name: added.name, canRemove: true } })} icon="arrowRight">
                {t("infAdd.openAccount")}
              </Button>
              <Button variant="ghost" onClick={() => setAdded(null)}>
                {t("common.add")}
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      {error ? (
        <Banner tone="danger" className="mb-2">
          {error}
        </Banner>
      ) : null}
      {step === "mint" ? (
        <Banner tone="info" icon="refresh" className="mb-2">
          <span className="inline">
            <Spinner size={15} /> {t("infAdd.minting")}
          </span>
        </Banner>
      ) : null}

      <div className="split-grid">
        <div className="stack">
          <Card>
            <div className="inline" style={{ alignItems: "flex-start", marginBottom: 14 }}>
              <span className="inf-sec-icon">
                <Icon name="key" size={18} />
              </span>
              <div className="grow">
                <div className="card-title">{t("infAdd.iggTitle")}</div>
                <div className="card-sub">{t("infAdd.iggText")}</div>
              </div>
            </div>
            <div className="stack-sm">
              <div className="row-card" style={{ background: "var(--panel-2)", alignItems: "flex-start" }}>
                <span className="badge badge-accent">1</span>
                <div className="row-main small muted">{t("infAdd.iggStep1")}</div>
              </div>
              <div className="row-card" style={{ background: "var(--panel-2)", alignItems: "flex-start" }}>
                <span className="badge badge-accent">2</span>
                <div className="row-main small muted">{t("infAdd.iggStep2")}</div>
              </div>
              <Button icon="external" onClick={openEntry} disabled={working} loading={step === "entry"}>
                {t("infAdd.iggOpen")}
              </Button>

              {step === "paste" ? (
                <form className="stack-sm" onSubmit={submitPaste} style={{ marginTop: 6 }}>
                  <div className="field-label">{t("infAdd.iggPaste")}</div>
                  <div className="input-group">
                    <input className="input mono" style={{ fontSize: 12.5 }} placeholder={t("infAdd.iggPastePh")} value={pasteValue} onChange={(event) => setPasteValue(event.target.value)} autoCapitalize="none" spellCheck={false} />
                    <Button type="submit" variant="outline" disabled={!pasteValue.trim()}>
                      {t("infAdd.iggSubmit")}
                    </Button>
                  </div>
                  <Button variant="ghost" size="sm" icon="copy" onClick={readClipboard} disabled={working}>
                    {t("infAdd.iggClipboard")}
                  </Button>
                </form>
              ) : null}
              <div className="small muted-3 inline">
                <Icon name="lock" size={13} />
                {t("infAdd.iggSecurity")}
              </div>
            </div>
          </Card>

          <Card>
            <div className="inline" style={{ alignItems: "flex-start", marginBottom: 14 }}>
              <span className="inf-sec-icon">
                <Icon name="globe" size={18} />
              </span>
              <div className="grow">
                <div className="card-title">{t("infAdd.googleTitle")}</div>
                <div className="card-sub">{t("infAdd.googleText")}</div>
              </div>
            </div>
            <div style={{ opacity: working ? 0.55 : 1, pointerEvents: working ? "none" : undefined }}>
              <GoogleButton onCredential={onGoogleCredential} text="continue_with" />
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <div className="inline" style={{ alignItems: "flex-start", marginBottom: 14 }}>
              <span className="inf-sec-icon">
                <Icon name="eyeOff" size={18} />
              </span>
              <div className="grow">
                <div className="card-title">{t("infAdd.privateTitle")}</div>
                <div className="card-sub">{t("infAdd.privateText")}</div>
              </div>
            </div>
            {privateLink ? (
              <div className="stack-sm">
                <input
                  ref={privateInputRef}
                  readOnly
                  className="input mono"
                  style={{ fontSize: 12 }}
                  value={privateLink.url}
                  onFocus={(event) => event.currentTarget.select()}
                  aria-label={t("infAdd.privateTitle")}
                />
                <Button icon={privateCopied ? "check" : "copy"} onClick={copyPrivateLink}>
                  {privateCopied ? t("infAdd.privateCopied") : t("infAdd.privateCopy")}
                </Button>
                <p className="small muted" style={{ whiteSpace: "pre-line" }}>
                  {t("infAdd.privateSteps")}
                </p>
                {privateTime ? <div className="small muted-3">{t("infAdd.privateValid", { time: privateTime })}</div> : null}
              </div>
            ) : (
              <Button variant="outline" block icon="link" onClick={createPrivateLink} loading={privateBusy}>
                {t("infAdd.privateCreate")}
              </Button>
            )}
          </Card>

          <Card>
            <div className="card-title" style={{ marginBottom: 12 }}>
              <Icon name="pricetags" size={18} />
              Notos Infinity
            </div>
            {slots && slots.total > 0 ? (
              <div className="stack-sm">
                <div style={{ fontWeight: 700 }}>{t("infAdd.slotsUsed", { used: slots.used ?? 0, total: slots.total })}</div>
                <div className="inf-progress">
                  <span style={{ width: `${Math.min(100, Math.round(((slots.used ?? 0) / Math.max(1, slots.total)) * 100))}%` }} />
                </div>
                <div className="inline">
                  <Badge tone={slots.free > 0 ? "ok" : "warn"}>{t("home.statSlotsNote", { free: slots.free ?? 0, total: slots.total })}</Badge>
                  {slots.nextExpiry ? <Badge tone="muted">{t("home.expires", { date: formatShortDate(slots.nextExpiry) })}</Badge> : null}
                </div>
              </div>
            ) : (
              <p className="small muted-3">{t("home.statSlotsNone")}</p>
            )}
            <div className="mt-2">
              <Button variant="ghost" size="sm" icon="external" onClick={() => window.open("https://notosapp.com/pricing", "_blank", "noopener,noreferrer")}>
                {t("home.buySlot")}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
