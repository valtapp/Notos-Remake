import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { BrandMark, Icon } from "@/lib/icons";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { errorMessage } from "@/lib/api";
import { auth as authApi, discordApi, infinityApi, sharesApi, transfersApi } from "@/lib/endpoints";
import { Button, Input, Select, Banner, Spinner, Card } from "@/components/ui";
import { GoogleButton } from "@/components/GoogleButton";

/* ------------------------------------------------------------------ */
/* Décor latéral commun aux écrans de connexion                        */
/* ------------------------------------------------------------------ */

export function AuthShell({ children }) {
  const { t } = useI18n();
  return (
    <div className="auth-shell">
      <div className="aurora" aria-hidden="true">
        <span className="a1" />
        <span className="a2" />
        <span className="a3" />
      </div>
      <section className="auth-art">
        <div>
          <div className="brand" style={{ padding: 0, marginBottom: 44 }}>
            <BrandMark size={44} />
            <div className="brand-text">
              <span className="brand-name" style={{ fontSize: 24 }}>
                notos
              </span>
              <span className="brand-sub">Infinity console</span>
            </div>
          </div>
          <div className="auth-headline">
            <div className="auth-kicker">
              <Icon name="wind" size={14} />
              {t("auth.kicker")}
            </div>
            <h1>
              {t("auth.hero1")}
              <br />
              <em>{t("auth.hero2")}</em>
            </h1>
            <p>{t("auth.heroSub")}</p>
          </div>
        </div>
        <div>
          <div className="auth-features">
            {[
              ["activity", "auth.feat1t", "auth.feat1d"],
              ["apps", "auth.feat2t", "auth.feat2d"],
              ["shield", "auth.feat3t", "auth.feat3d"],
            ].map(([icon, title, desc]) => (
              <div className="auth-feature" key={title}>
                <Icon name={icon} size={20} />
                <b>{t(title)}</b>
                <span>{t(desc)}</span>
              </div>
            ))}
          </div>
          <div className="auth-foot-note">
            <Icon name="lock" size={14} />
            {t("auth.encrypted")}
          </div>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">{children}</div>
      </section>
    </div>
  );
}

function AuthBackdrop({ children }) {
  return (
    <div style={{ position: "relative", zIndex: 1, minHeight: "100dvh", padding: "32px 20px 60px" }}>
      <div className="aurora" aria-hidden="true">
        <span className="a1" />
        <span className="a2" />
        <span className="a3" />
      </div>
      <div style={{ maxWidth: 470, margin: "0 auto", position: "relative" }}>
        <Link to="/" className="brand" style={{ marginBottom: 28, padding: 0, width: "fit-content" }}>
          <BrandMark size={40} />
          <div className="brand-text">
            <span className="brand-name">notos</span>
            <span className="brand-sub">Infinity console</span>
          </div>
        </Link>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Connexion                                                           */
/* ------------------------------------------------------------------ */

export function LoginPage() {
  const { t } = useI18n();
  const { user, login, completeGoogle, completeDiscord } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [discordStep, setDiscordStep] = useState(null); // null | "code"
  const [discordCode, setDiscordCode] = useState("");
  const [discordBusy, setDiscordBusy] = useState(false);

  const nextPath = location.state?.from?.pathname || "/";

  useEffect(() => {
    if (user) navigate(nextPath, { replace: true });
  }, [user, navigate, nextPath]);

  if (user) return null;

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(errorMessage(err, t("auth.cannotLogin")));
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = useCallback(
    async (credential) => {
      try {
        await completeGoogle(credential);
        navigate(nextPath, { replace: true });
      } catch (err) {
        toast.error(errorMessage(err, t("auth.googleError")));
      }
    },
    [completeGoogle, navigate, nextPath, t, toast]
  );

  const requestDiscord = async () => {
    if (!email.trim()) {
      toast.info(t("auth.discordNeedEmail"));
      return;
    }
    setDiscordBusy(true);
    try {
      await authApi.discordRequestCode(email.trim());
      setDiscordStep("code");
      setDiscordCode("");
      toast.success(t("auth.discordCodeSent"));
    } catch (err) {
      toast.error(errorMessage(err, t("auth.discordCannotSend")));
    } finally {
      setDiscordBusy(false);
    }
  };

  const verifyDiscord = async (event) => {
    event.preventDefault();
    if (discordCode.trim().length !== 6) {
      toast.info(t("auth.discordMustBe6"));
      return;
    }
    setDiscordBusy(true);
    try {
      await completeDiscord(discordCode.trim());
      navigate(nextPath, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err, t("auth.discordInvalid")));
    } finally {
      setDiscordBusy(false);
    }
  };

  return (
    <AuthShell>
      <h2>{t("auth.welcome")}</h2>
      <p>{t("auth.signInSub")}</p>

      {location.state?.notice ? <Banner tone="info" className="mb-2">{location.state.notice}</Banner> : null}

      <form className="auth-form" onSubmit={submit}>
        <Input label={t("auth.email")} type="email" autoComplete="email" required placeholder={t("auth.emailPh")} value={email} onChange={(event) => setEmail(event.target.value)} icon="mail" />
        <div>
          <Input label={t("auth.password")} type="password" autoComplete="current-password" required placeholder={t("auth.passwordPh")} value={password} onChange={(event) => setPassword(event.target.value)} icon="lock" error={error} />
          <Link to="/forgot-password" className="auth-link" style={{ marginTop: 8 }}>
            {t("auth.forgot")}
          </Link>
        </div>
        <Button type="submit" size="lg" block loading={busy}>
          {busy ? t("auth.submitting") : t("auth.submit")}
        </Button>
      </form>

      <div className="auth-divider">{t("auth.or")}</div>

      <div className="stack-sm">
        <GoogleButton onCredential={onGoogle} text="continue_with" />

        {discordStep === "code" ? (
          <form className="card card-pad" style={{ padding: 16 }} onSubmit={verifyDiscord}>
            <p className="small muted" style={{ marginBottom: 10 }}>
              {t("auth.discordCodeHint")}
            </p>
            <div className="input-group">
              <input
                className="input mono"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={discordCode}
                onChange={(event) => setDiscordCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                style={{ letterSpacing: "0.4em", textAlign: "center", fontSize: 18 }}
              />
            </div>
            <div className="inline mt-1">
              <Button type="submit" variant="outline" loading={discordBusy} icon="discord">
                {t("auth.verify")}
              </Button>
              <Button variant="ghost" size="sm" onClick={requestDiscord} disabled={discordBusy}>
                {t("auth.resend")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDiscordStep(null)}>
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        ) : (
          <button type="button" className="google-fallback" onClick={requestDiscord} disabled={discordBusy}>
            {discordBusy ? <Spinner size={16} /> : <Icon name="discord" size={19} />}
            {t("auth.discordLogin")}
          </button>
        )}
      </div>

      <p className="auth-switch">
        {t("auth.noAccount")} <Link to="/register">{t("auth.createLink")}</Link>
      </p>
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Inscription                                                         */
/* ------------------------------------------------------------------ */

export function RegisterPage() {
  const { t, language, setLanguage } = useI18n();
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", language });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password, form.language);
      setLanguage(form.language, true);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <h2>{t("auth.registerTitle")}</h2>
      <p>{t("auth.registerSub")}</p>
      <form className="auth-form" onSubmit={submit}>
        <Input label={t("auth.name")} required placeholder={t("auth.namePh")} value={form.name} onChange={(event) => setForm((f) => ({ ...f, name: event.target.value }))} icon="user" />
        <Input label={t("auth.email")} type="email" autoComplete="email" required placeholder={t("auth.emailPh")} value={form.email} onChange={(event) => setForm((f) => ({ ...f, email: event.target.value }))} icon="mail" />
        <Input label={t("auth.password")} type="password" autoComplete="new-password" required minLength={8} placeholder={t("auth.passwordPh")} hint={t("auth.passwordHint")} value={form.password} onChange={(event) => setForm((f) => ({ ...f, password: event.target.value }))} icon="lock" error={error} />
        <Select label={t("common.language")} value={form.language} onChange={(event) => setForm((f) => ({ ...f, language: event.target.value }))} options={[{ value: "fr", label: "Français" }, { value: "en", label: "English" }]} />
        <Button type="submit" size="lg" block loading={busy}>
          {busy ? t("auth.registering") : t("auth.registerSubmit")}
        </Button>
      </form>
      <p className="auth-switch">
        {t("auth.haveAccount")} <Link to="/login">{t("auth.loginLink")}</Link>
      </p>
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Mot de passe oublié                                                 */
/* ------------------------------------------------------------------ */

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [step, setStep] = useState("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err, t("common.error")));
    } finally {
      setBusy(false);
    }
  };

  const stepIndex = { request: 0, verify: 1, reset: 2, done: 3 }[step];

  return (
    <AuthShell>
      <h2>{t("auth.forgotTitle")}</h2>
      <p>{t("auth.forgotSub")}</p>
      <div className="stepper" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`stepper-dot ${i < stepIndex ? "on" : ""}`} />
        ))}
      </div>

      {step === "request" ? (
        <form
          className="auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              await authApi.forgotPassword(email.trim());
              setStep("verify");
            });
          }}
        >
          <Input label={t("auth.email")} type="email" required icon="mail" value={email} onChange={(event) => setEmail(event.target.value)} error={error} />
          <Button type="submit" size="lg" block loading={busy}>
            {t("auth.sendCode")}
          </Button>
        </form>
      ) : null}

      {step === "verify" ? (
        <form
          className="auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              const res = await authApi.verifyResetCode(email.trim(), code.trim());
              setToken(res?.token || "");
              setStep("reset");
            });
          }}
        >
          <Input label={t("auth.codeLabel")} inputMode="numeric" maxLength={6} required icon="key" placeholder={t("auth.codePh")} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} error={error} />
          <Button type="submit" size="lg" block loading={busy}>
            {t("auth.verify")}
          </Button>
        </form>
      ) : null}

      {step === "reset" ? (
        <form
          className="auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              await authApi.resetPassword(token, password);
              setStep("done");
            });
          }}
        >
          <Input label={t("auth.newPassword")} type="password" required minLength={8} hint={t("auth.passwordHint")} icon="lock" value={password} onChange={(event) => setPassword(event.target.value)} error={error} />
          <Button type="submit" size="lg" block loading={busy}>
            {t("auth.resetSubmit")}
          </Button>
        </form>
      ) : null}

      {step === "done" ? (
        <div className="stack-sm">
          <Banner tone="ok">{t("auth.resetDone")}</Banner>
          <Link to="/login" className="btn btn-primary btn-lg btn-block">
            {t("auth.backToLogin")}
          </Link>
        </div>
      ) : null}

      {step !== "done" ? (
        <p className="auth-switch">
          <Link to="/login">{t("auth.backToLogin")}</Link>
        </p>
      ) : null}
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Acceptation d'un partage / d'un transfert                           */
/* ------------------------------------------------------------------ */

function AcceptCard({ kind }) {
  const { t } = useI18n();
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  const isShare = kind === "share";

  const accept = async () => {
    setBusy(true);
    setError(null);
    try {
      if (isShare) await sharesApi.accept(token);
      else await transfersApi.accept(token);
      setDone(true);
      toast.success(t(isShare ? "auth.acceptShareDone" : "auth.acceptTransferDone"));
    } catch (err) {
      setError(errorMessage(err, t("auth.acceptError")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="content" style={{ maxWidth: 640 }}>
      <Card>
        <div className="empty-icon" style={{ marginBottom: 16 }}>
          <Icon name={isShare ? "share" : "transfer"} size={28} />
        </div>
        <h1 style={{ fontSize: 24 }}>{t(isShare ? "auth.acceptShareTitle" : "auth.acceptTransferTitle")}</h1>
        <p className="muted mt-1" style={{ marginBottom: 20 }}>
          {t(isShare ? "auth.acceptShareSub" : "auth.acceptTransferSub")}
        </p>
        {error ? <Banner tone="danger" className="mb-2">{error}</Banner> : null}
        {done ? (
          <div className="stack-sm">
            <Banner tone="ok">{t(isShare ? "auth.acceptShareDone" : "auth.acceptTransferDone")}</Banner>
            <Button size="lg" block onClick={() => navigate("/", { replace: true })}>
              {t("auth.backToLogin")}
            </Button>
          </div>
        ) : (
          <Button size="lg" block loading={busy} icon={isShare ? "share" : "transfer"} onClick={accept}>
            {t(isShare ? "auth.acceptShareBtn" : "auth.acceptTransferBtn")}
          </Button>
        )}
        <div className="mt-2 small">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate("/")}>
            <Icon name="arrowLeft" size={15} />
            {t("notfound.home")}
          </button>
        </div>
      </Card>
    </div>
  );
}

export function AcceptSharePage() {
  return <AcceptCard kind="share" />;
}

export function AcceptTransferPage() {
  return <AcceptCard kind="transfer" />;
}

/* ------------------------------------------------------------------ */
/* Comptes Google en navigation privée (page autonome)                 */
/* ------------------------------------------------------------------ */

function readHashToken() {
  return new URLSearchParams(window.location.hash.replace(/^#/, "")).get("t") || "";
}

export function PrivateGooglePage() {
  const { t, language } = useI18n();
  const [token] = useState(readHashToken);
  const [status, setStatus] = useState(token ? "check" : "missing");
  const [owner, setOwner] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState([]);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!token) return undefined;
    let alive = true;
    setStatus("check");
    infinityApi
      .privateLink(token)
      .then((res) => {
        if (!alive) return;
        if (res?.ok) {
          setOwner(res.name || "");
          setExpiresAt(res.expiresAt ? new Date(res.expiresAt).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" }) : "");
          setStatus("ok");
        } else if (res?.code === "LINK_EXPIRED") setStatus("expired");
        else {
          setError(res?.error || t("infAdd.addFailed"));
          setStatus("error");
        }
      })
      .catch((err) => {
        if (!alive) return;
        setError(errorMessage(err, t("infAdd.addFailed")));
        setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [token, language, t]);

  const onCredential = async (credential) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const res = await infinityApi.privateGoogleMint(token, credential);
      if (res?.ok && res.iggid) {
        const entry = { iggid: String(res.iggid), name: res.name || String(res.iggid), expiresAt: res.expiresAt || null, locked: Boolean(res.locked) };
        setAdded((prev) => [entry, ...prev.filter((item) => item.iggid !== entry.iggid)]);
      } else if (res?.code === "LINK_EXPIRED") setStatus("expired");
      else if (res?.code === "NO_SLOT") setError(t("private.noSlotText"));
      else setError(res?.error || t("infAdd.addFailed"));
    } catch (err) {
      setError(errorMessage(err, t("infAdd.addFailed")));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <AuthBackdrop>
      <Card>
        <div className="card-title" style={{ marginBottom: 14 }}>
          <span className="inf-sec-icon">
            <Icon name="eyeOff" size={18} />
          </span>
          {t("private.title")}
        </div>

        {status === "check" ? (
          <div className="inline muted">
            <Spinner size={18} /> {t("private.checking")}
          </div>
        ) : null}

        {status === "missing" || status === "expired" ? <Banner tone="danger">{t(status === "missing" ? "private.missing" : "private.expired")}</Banner> : null}

        {status === "ok" ? (
          <div className="stack-sm">
            <p className="muted">{t("private.intro")}</p>
            {owner ? <div className="small muted-3">{t("private.owner", { name: owner })}</div> : null}
            {expiresAt ? <div className="small muted-3">{t("private.validUntil", { time: expiresAt })}</div> : null}
            <div className="mt-1">
              <GoogleButton onCredential={onCredential} text="signin_with" disabled={busy} />
            </div>
            <p className="small muted-3">{t("private.next")}</p>
          </div>
        ) : null}

        {busy ? (
          <div className="inline muted mt-2">
            <Spinner size={18} /> {t("private.minting")}
          </div>
        ) : null}
        {error ? <Banner tone="danger" className="mt-2">{error}</Banner> : null}

        {added.length ? (
          <div className="mt-2">
            <div className="field-label" style={{ marginBottom: 8 }}>
              {t("private.addedList")}
            </div>
            <div className="stack-sm">
              {added.map((item) => (
                <div className="row-card" key={item.iggid} style={{ background: "var(--panel-2)" }}>
                  <Icon name="checkCircle" size={18} />
                  <div className="row-main">
                    <div className="row-title">{item.name}</div>
                    <div className="row-sub">IGG {item.iggid}</div>
                  </div>
                  {item.locked ? <span className="badge badge-danger">{t("inf.slotExpired")}</span> : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>
    </AuthBackdrop>
  );
}
