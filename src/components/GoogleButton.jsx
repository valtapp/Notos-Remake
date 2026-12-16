import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { Spinner } from "@/components/ui";

const GSI_SRC = "https://accounts.google.com/gsi/client";
const DEFAULT_CLIENT_ID = "498805840811-5srrl3n2di99ei9j30g9s0h9lo7hrloh.apps.googleusercontent.com";
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || DEFAULT_CLIENT_ID;
// Origines connues pour ne pas être autorisées dans Google Cloud : inutile de charger le bouton Google.
const BLOCKED_HOSTS = new Set(["valtapp.github.io"]);
const isBlockedHost = typeof window !== "undefined" && BLOCKED_HOSTS.has(window.location.hostname);

let gsiPromise = null;
function loadGsi() {
  if (typeof window === "undefined" || window.google?.accounts?.id) return Promise.resolve();
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${GSI_SRC}"]`);
      if (existing) {
        existing.addEventListener("load", resolve);
        existing.addEventListener("error", () => reject(new Error("GSI_LOAD_FAILED")));
        if (window.google?.accounts?.id) resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("GSI_LOAD_FAILED"));
      document.head.appendChild(script);
    });
  }
  return gsiPromise;
}

export function GoogleButton({ onCredential, text = "continue_with", disabled = false }) {
  const { t, language } = useI18n();
  const slotRef = useRef(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  const [renderFailed, setRenderFailed] = useState(false);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  const initialize = useCallback(() => {
    if (!window.google?.accounts?.id) return;
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: (response) => {
        if (response?.credential) callbackRef.current?.(response.credential);
      },
      cancel_on_tap_outside: true,
    });
    setReady(true);
  }, []);

  useEffect(() => {
    if (isBlockedHost) return;
    let cancelled = false;
    loadGsi()
      .then(() => {
        if (!cancelled) initialize();
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message === "GSI_LOAD_FAILED" ? t("google.loadFailed") : String(err?.message || err));
      });
    return () => {
      cancelled = true;
    };
  }, [initialize, t]);

  const [width, setWidth] = useState(320);
  useEffect(() => {
    const update = () => {
      const w = slotRef.current?.clientWidth || 320;
      setWidth(Math.max(220, Math.min(400, Math.floor(w))));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (!ready || !slotRef.current || !window.google?.accounts?.id) return;
    try {
      window.google.accounts.id.renderButton(slotRef.current, {
        theme: document.documentElement.getAttribute("data-theme") === "light" ? "outline" : "filled_black",
        size: "large",
        text,
        shape: "pill",
        width,
        logo_alignment: "center",
        locale: language === "fr" ? "fr" : "en",
      });
      setRenderFailed(false);
    } catch {
      setRenderFailed(true);
    }
  }, [ready, width, text, language]);

  const tryPrompt = () => {
    try {
      window.google?.accounts?.id?.prompt?.();
    } catch {
      setError(t("google.unavailable"));
    }
  };

  if (isBlockedHost) {
    return (
      <div className="stack-sm">
        <span className="field-hint">
          {t("google.unavailable")} {t("google.usePassword")}
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="stack-sm">
        <button type="button" className="google-fallback" onClick={tryPrompt} disabled={disabled}>
          <span className="google-g">G</span>
          {t("auth.google")}
        </button>
        <span className="field-hint">{error}</span>
      </div>
    );
  }

  return (
    <div className="google-slot" style={{ opacity: disabled ? 0.55 : 1, pointerEvents: disabled ? "none" : undefined }}>
      {!ready ? <Spinner size={18} /> : null}
      <div ref={slotRef} style={{ display: ready && !renderFailed ? "flex" : "none", justifyContent: "center" }} />
      {renderFailed ? (
        <button type="button" className="google-fallback" onClick={tryPrompt}>
          <span className="google-g">G</span>
          {t("auth.google")}
        </button>
      ) : null}
    </div>
  );
}

/** Utilitaire partagé : échange un jeton Google contre une session / un compte. */
export function isGoogleConfigured() {
  return Boolean(CLIENT_ID);
}

export async function postGoogleCredential(path, credential) {
  return api.post(path, { credential });
}
