import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/lib/icons";

const DialogContext = createContext(null);

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);

  const open = useCallback((config) => {
    return new Promise((resolve) => {
      resolver.current = resolve;
      setDialog(config);
    });
  }, []);

  const close = useCallback((value) => {
    const resolve = resolver.current;
    resolver.current = null;
    setDialog(null);
    if (resolve) resolve(value);
  }, []);

  const confirm = useCallback(
    ({ title, message, confirmLabel = "Confirmer", cancelLabel = "Annuler", danger = false }) =>
      open({ kind: "confirm", title, message, confirmLabel, cancelLabel, danger }),
    [open]
  );

  const alert = useCallback(({ title, message, buttons }) => open({ kind: "alert", title, message, buttons }), [open]);

  const prompt = useCallback(
    ({ title, label, initial = "", placeholder = "", inputMode = "text", confirmLabel = "Valider" }) =>
      open({ kind: "prompt", title, label, initial, placeholder, inputMode, confirmLabel }),
    [open]
  );

  const value = useMemo(() => ({ confirm, alert, prompt }), [confirm, alert, prompt]);

  useEffect(() => {
    if (!dialog) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") close(dialog.kind === "prompt" ? null : false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialog, close]);

  return (
    <DialogContext.Provider value={value}>
      {children}
      {dialog ? <DialogView dialog={dialog} onClose={close} /> : null}
    </DialogContext.Provider>
  );
}

function DialogView({ dialog, onClose }) {
  const [text, setText] = useState(dialog.initial ?? "");
  const inputRef = useRef(null);

  useEffect(() => {
    if (dialog.kind === "prompt") {
      window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select?.();
      }, 30);
    }
  }, [dialog.kind]);

  const tone = dialog.kind === "confirm" && dialog.danger ? "danger" : "accent";
  const iconName = dialog.kind === "confirm" ? (dialog.danger ? "alert" : "info") : dialog.kind === "prompt" ? "edit" : "sparkles";

  const buttons =
    dialog.kind === "confirm"
      ? [
          { label: dialog.cancelLabel, value: false, variant: "ghost" },
          { label: dialog.confirmLabel, value: true, variant: dialog.danger ? "danger" : "primary" },
        ]
      : dialog.kind === "prompt"
        ? [
            { label: "Annuler", value: null, variant: "ghost" },
            { label: dialog.confirmLabel, value: "__ok__", variant: "primary" },
          ]
        : (dialog.buttons?.length ? dialog.buttons : ["OK"]).map((label, index) => ({
            label,
            value: index,
            variant: index === 0 ? "primary" : "ghost",
          }));

  const submit = (event) => {
    event.preventDefault();
    if (dialog.kind === "prompt") {
      onClose(text);
      return;
    }
    onClose(buttons[0]?.value);
  };

  return (
    <div className="modal-back" role="presentation" onMouseDown={() => onClose(dialog.kind === "prompt" ? null : false)}>
      <div
        className={`modal-card dialog-card tone-${tone}`}
        role="dialog"
        aria-modal="true"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="dialog-head">
          <span className="dialog-icon">
            <Icon name={iconName} size={20} />
          </span>
          <div>
            {dialog.title ? <h2 className="dialog-title">{dialog.title}</h2> : null}
          </div>
        </div>
        {dialog.message ? <p className="dialog-message">{dialog.message}</p> : null}
        {dialog.kind === "prompt" ? (
          <form onSubmit={submit}>
            {dialog.label ? <label className="field-label">{dialog.label}</label> : null}
            <input
              ref={inputRef}
              className="input"
              value={text}
              inputMode={dialog.inputMode}
              placeholder={dialog.placeholder}
              onChange={(event) => setText(event.target.value)}
            />
            <div className="dialog-actions">
              {buttons.map((button, index) => (
                <button
                  key={index}
                  type={button.value === "__ok__" ? "submit" : "button"}
                  className={`btn btn-${button.variant}`}
                  onClick={button.value === "__ok__" ? undefined : () => onClose(button.value)}
                >
                  {button.label}
                </button>
              ))}
            </div>
          </form>
        ) : (
          <div className="dialog-actions">
            {buttons.map((button, index) => (
              <button key={index} type="button" className={`btn btn-${button.variant}`} onClick={() => onClose(button.value)}>
                {button.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useDialog must be used inside DialogProvider");
  return ctx;
}
