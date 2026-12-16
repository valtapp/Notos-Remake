import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Icon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { useDialog } from "@/lib/dialog";
import { infinityApi } from "@/lib/endpoints";
import { Badge, Button, Card, Spinner } from "@/components/ui";
import InfinityRenderer, { applyPage, createPageStore, InfinityPickerModal } from "@/infinity/InfinityRenderer";

function makeViewer() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export default function InfinityAccountPage() {
  const { igg = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();
  const { alert } = useDialog();

  const id = String(igg);
  const navState = location.state || {};
  const [meta, setMeta] = useState({ name: navState.name || id, canRemove: Boolean(navState.canRemove) });
  const [status, setStatus] = useState("loading"); // loading | ok | offline | error | locked
  const [banner, setBanner] = useState(null);
  const [version, setVersion] = useState(0);
  const [picker, setPicker] = useState(null);
  const [promptDialog, setPromptDialog] = useState(null);

  const storeRef = useRef(null);
  if (!storeRef.current) storeRef.current = createPageStore();
  const store = storeRef.current;

  const loop = useRef({
    viewer: makeViewer(),
    timer: 0,
    busy: false,
    again: false,
    active: false,
    locked: false,
    flashUntil: 0,
    chain: Promise.resolve(),
  }).current;

  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    if (navState.name) return;
    infinityApi
      .accounts()
      .then((res) => {
        const found = (res?.accounts || []).find((item) => String(item.igg) === id);
        if (found) setMeta({ name: found.name || id, canRemove: Boolean(found.canRemove) });
      })
      .catch(() => {});
  }, [id, navState.name]);

  const flash = useCallback((message) => {
    loop.flashUntil = Date.now() + 4000;
    setBanner(message);
    window.setTimeout(() => {
      if (Date.now() >= loop.flashUntil) setBanner(null);
    }, 4050);
  }, [loop]);

  const poll = useCallback(async () => {
    let res;
    try {
      res = await infinityApi.page(id, loop.viewer, store.seq);
    } catch {
      setStatus((prev) => (store.root ? prev : "error"));
      flash(tRef.current("inf.connectionLost"));
      loop.offline = true;
      return "offline";
    }
    if (!loop.active) return "idle";
    if (res?._httpStatus === 0) {
      loop.offline = true;
      setStatus((prev) => (store.root ? prev : "error"));
      flash(tRef.current("inf.connectionLost"));
      return "offline";
    }
    if (res?._httpStatus === 503 || res?.offline) {
      loop.offline = true;
      setStatus("offline");
      flash(tRef.current("inf.appOffline"));
      return "offline";
    }
    if (res?.code === "SLOT_EXPIRED") {
      loop.locked = true;
      setStatus("locked");
      return "locked";
    }
    if (res?._httpStatus) {
      loop.offline = false;
      setStatus((prev) => (store.root ? prev : "error"));
      flash(res.error || `HTTP ${res._httpStatus}`);
      return "error";
    }
    loop.offline = false;
    if (applyPage(store, res)) setVersion((v) => v + 1);
    setStatus("ok");
    if (Date.now() >= loop.flashUntil) setBanner(null);
    return "ok";
  }, [id, loop, store, flash]);

  const schedule = useCallback(
    (delay) => {
      window.clearTimeout(loop.timer);
      if (!loop.active) return;
      loop.timer = window.setTimeout(async () => {
        if (!loop.active) return;
        if (loop.busy) {
          loop.again = true;
          return;
        }
        loop.busy = true;
        let result = "ok";
        try {
          result = await poll();
        } finally {
          loop.busy = false;
        }
        if (loop.locked) return;
        if (loop.again) {
          loop.again = false;
          schedule(0);
        } else {
          schedule(delay ?? (result === "ok" ? 1000 : 3000));
        }
      }, delay ?? 0);
    },
    [loop, poll]
  );

  const startLoop = useCallback(() => {
    if (loop.active) return;
    loop.active = true;
    loop.locked = false;
    store.seq = 0;
    schedule(0);
  }, [loop, schedule, store]);

  const stopLoop = useCallback(() => {
    loop.active = false;
    window.clearTimeout(loop.timer);
  }, [loop]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") startLoop();
      else stopLoop();
    };
    if (document.visibilityState === "visible") startLoop();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stopLoop();
    };
  }, [startLoop, stopLoop]);

  const deliver = useCallback(
    async (payload, answers) => {
      let res;
      try {
        res = await infinityApi.event(id, loop.viewer, { ...payload, answers });
      } catch {
        flash(tRef.current("inf.actionNotSent"));
        return;
      }
      if (res?.error) flash(res.error);
      for (const msg of res?.msgs || []) {
        await alert({
          title: msg.caption || tRef.current("inf.notification"),
          message: msg.text,
          buttons: [tRef.current("inf.modalOk")],
        });
      }
      if (res?.question) {
        const question = res.question;
        const labels = (question.buttons || [tRef.current("inf.confirm"), tRef.current("inf.cancel")]).slice(0, 3);
        const choice = await alert({
          title: question.caption || tRef.current("inf.notification"),
          message: question.text,
          buttons: labels,
        });
        if (choice === 0) return deliver(payload, [...answers, true]);
        return;
      }
      if (res?.download) flash(tRef.current("inf.downloadOnWeb"));
      schedule(0);
    },
    [id, loop.viewer, alert, flash, schedule]
  );

  const send = useCallback(
    (node, payload, optimistic, opts = {}) => {
      if (optimistic) {
        store.over.set(node.id, { patch: optimistic, until: Date.now() + 2500 });
        setVersion((v) => v + 1);
        window.setTimeout(() => setVersion((v) => v + 1), 2550);
      }
      loop.chain = loop.chain
        .then(() => deliver({ id: node.id, ...payload }, []))
        .catch(() => {
          if (!opts.quiet) flash(tRef.current("inf.actionNotSent"));
        });
    },
    [store, loop, deliver, flash]
  );

  const goBack = useCallback(() => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate("/", { replace: true });
  }, [navigate]);

  const removeAccount = useCallback(async () => {
    const choice = await alert({
      title: tRef.current("inf.removeTitle"),
      message: tRef.current("inf.removeText", { name: meta.name }),
      buttons: [tRef.current("common.cancel"), tRef.current("inf.remove")],
    });
    if (choice !== 1) return;
    try {
      const res = await infinityApi.remove(id);
      if (res && res.ok === false) throw new Error(res.error || tRef.current("inf.removeFailed"));
      stopLoop();
      goBack();
    } catch (err) {
      flash(err instanceof Error && err.message ? err.message : tRef.current("inf.removeFailed"));
    }
  }, [alert, id, meta.name, stopLoop, goBack, flash]);

  const imageSource = useCallback(
    (nodeId, image, tile) => {
      const seq = store.seq;
      return tile ? infinityApi.image(id, nodeId, seq, tile[0], tile[1]) : infinityApi.image(id, nodeId, seq);
    },
    [id, store]
  );
  const iconSource = useCallback((name, size) => infinityApi.icon(name, size), []);
  const journal = useCallback((payload) => infinityApi.journal(id, payload), [id]);

  const handlePick = useCallback((config) => setPicker(config), []);
  const handlePrompt = useCallback((config) => setPromptDialog(config), []);

  const dialog = useMemo(() => {
    if (picker) return { kind: "pick", ...picker };
    if (promptDialog) return { kind: "edit", ...promptDialog };
    return null;
  }, [picker, promptDialog]);

  const closeDialog = useCallback(() => {
    setPicker(null);
    setPromptDialog(null);
  }, []);

  const live = status === "ok" && !loop.offline;
  const statusLabel =
    status === "loading"
      ? t("common.loading")
      : status === "locked"
        ? t("inf.locked")
        : live
          ? t("inf.live")
          : status === "offline"
            ? t("inf.offline")
            : t("inf.offline");

  return (
    <div className="inf-shell">
      <div className="inf-header">
        <button type="button" className="btn-icon bordered" onClick={goBack} aria-label={t("inf.back")} title={t("inf.back")}>
          <Icon name="arrowLeft" size={19} />
        </button>
        <span className={`acc-glyph ${live ? "" : "off"}`} style={{ width: 42, height: 42, borderRadius: 13 }}>
          <Icon name="infinity" size={22} />
        </span>
        <div className="inf-title">
          <div className="inf-name">{meta.name}</div>
          <div className="inf-sub">{t("inf.iggLabel", { igg: id })}</div>
        </div>
        <Badge tone={status === "locked" ? "danger" : live ? "ok" : status === "loading" ? "warn" : "danger"} dot pulse={live} className="hide-xs">
          {statusLabel}
        </Badge>
        {meta.canRemove ? (
          <button type="button" className="btn-icon" onClick={removeAccount} aria-label={t("inf.remove")} title={t("inf.remove")}>
            <Icon name="trash" size={19} />
          </button>
        ) : null}
      </div>

      {banner && status !== "locked" ? (
        <div className={`inf-status-banner ${status === "offline" ? "warn" : ""}`}>
          <Icon name={status === "offline" ? "globe" : "info"} size={16} />
          <span>{banner}</span>
        </div>
      ) : null}

      {store.root && status !== "locked" ? (
        <InfinityRenderer
          store={store}
          version={version}
          send={send}
          imageSource={imageSource}
          iconSource={iconSource}
          journal={journal}
          onPick={handlePick}
          onPrompt={handlePrompt}
        />
      ) : (
        <Card className="card-pad">
          <div className="center-box">
            {status === "loading" ? (
              <>
                <Spinner size={30} />
                <div className="muted">{t("inf.opening")}</div>
              </>
            ) : status === "locked" ? (
              <>
                <span className="empty-icon" style={{ color: "var(--bad)", background: "var(--bad-soft)" }}>
                  <Icon name="lock" size={30} />
                </span>
                <div className="empty-title">{t("inf.locked")}</div>
                <p className="empty-text">{t("inf.slotExpiredText")}</p>
                <div className="inline">
                  <Button icon="external" onClick={() => window.open("https://notosapp.com/member", "_blank", "noopener,noreferrer")}>
                    {t("inf.renew")}
                  </Button>
                  {meta.canRemove ? (
                    <Button variant="danger" icon="trash" onClick={removeAccount}>
                      {t("inf.remove")}
                    </Button>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <span className="empty-icon">
                  <Icon name={status === "offline" ? "globe" : "alert"} size={28} />
                </span>
                <div className="empty-title">{t("inf.unavailable")}</div>
                <p className="empty-text">{banner || ""}</p>
                <Button
                  icon="refresh"
                  onClick={() => {
                    store.seq = 0;
                    setStatus("loading");
                    loop.active = false;
                    loop.locked = false;
                    startLoop();
                  }}
                >
                  {t("common.retry")}
                </Button>
              </>
            )}
          </div>
        </Card>
      )}

      <InfinityPickerModal dialog={dialog} onClose={closeDialog} />
    </div>
  );
}
