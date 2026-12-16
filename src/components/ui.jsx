import { Icon } from "@/lib/icons";

export function Spinner({ size = 18 }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-label="Chargement" />;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  loading = false,
  block = false,
  className = "",
  type = "button",
  ...rest
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${size === "sm" ? "btn-sm" : size === "lg" ? "btn-lg" : ""} ${block ? "btn-block" : ""} ${className}`}
      disabled={rest.disabled || loading}
      {...rest}
    >
      {loading ? <Spinner size={16} /> : icon ? <Icon name={icon} size={size === "sm" ? 16 : 18} /> : null}
      {children}
      {iconRight && !loading ? <Icon name={iconRight} size={size === "sm" ? 16 : 18} /> : null}
    </button>
  );
}

export function IconButton({ icon, label, bordered = false, className = "", size = 19, ...rest }) {
  return (
    <button type="button" className={`btn-icon ${bordered ? "bordered" : ""} ${className}`} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={size} />
    </button>
  );
}

export function Field({ label, hint, error, children, className = "" }) {
  return (
    <div className={`field ${className}`}>
      {label ? <label className="field-label">{label}</label> : null}
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Input({ label, hint, error, icon, className = "", inputClassName = "", ...rest }) {
  const control = icon ? (
    <div className="input-icon">
      <Icon name={icon} size={18} />
      <input className={`input ${error ? "invalid" : ""} ${inputClassName}`} {...rest} />
    </div>
  ) : (
    <input className={`input ${error ? "invalid" : ""} ${inputClassName}`} {...rest} />
  );
  if (!label && !hint && !error) return control;
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {control}
    </Field>
  );
}

export function Select({ label, hint, error, options, children, className = "", ...rest }) {
  const control = (
    <select className="select" {...rest}>
      {options
        ? options.map((opt) => (
            <option key={String(opt.value)} value={opt.value}>
              {opt.label}
            </option>
          ))
        : children}
    </select>
  );
  if (!label && !hint && !error) return <div className={className}>{control}</div>;
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {control}
    </Field>
  );
}

export function Switch({ checked, onChange, label, hint, disabled, id }) {
  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={checked ? "true" : "false"}
      aria-label={label}
      id={id}
      className="switch"
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
    />
  );
  if (!label && !hint) return control;
  return (
    <div className="toggle-row">
      <div>
        <b>{label}</b>
        {hint ? <span>{hint}</span> : null}
      </div>
      {control}
    </div>
  );
}

export function ToggleRow({ label, hint, checked, onChange, disabled, children }) {
  return (
    <div className="toggle-row">
      <div>
        <b>{label}</b>
        {hint ? <span>{hint}</span> : null}
        {children ? <div className="mt-1">{children}</div> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked ? "true" : "false"}
        aria-label={label}
        className="switch"
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
      />
    </div>
  );
}

export function Badge({ tone = "muted", children, dot = false, pulse = false, className = "" }) {
  return (
    <span className={`badge badge-${tone} ${className}`}>
      {dot ? <span className={`dot ${pulse ? "dot-pulse" : ""}`} /> : null}
      {children}
    </span>
  );
}

export function Card({ children, className = "", pad = true, ...rest }) {
  return (
    <div className={`card ${pad ? "card-pad" : ""} ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function CardHead({ title, icon, sub, right }) {
  return (
    <div className="card-head">
      <div>
        <div className="card-title">
          {icon ? <Icon name={icon} size={18} /> : null}
          {title}
        </div>
        {sub ? <div className="card-sub">{sub}</div> : null}
      </div>
      {right ? <div className="inline">{right}</div> : null}
    </div>
  );
}

export function Banner({ tone = "info", icon, children, className = "" }) {
  const icons = { info: "info", warn: "alert", danger: "alert", ok: "checkCircle", neutral: "info" };
  return (
    <div className={`banner ${tone !== "neutral" ? `banner-${tone}` : ""} ${className}`}>
      <Icon name={icon || icons[tone] || "info"} size={18} />
      <div className="grow">{children}</div>
    </div>
  );
}

export function EmptyState({ icon = "sparkles", title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={30} />
      </div>
      {title ? <div className="empty-title">{title}</div> : null}
      {text ? <p className="empty-text">{text}</p> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export function PageHead({ eyebrow, title, sub, actions }) {
  return (
    <header className="page-head">
      <div>
        {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
        <h1 className="page-title">{title}</h1>
        {sub ? <p className="page-sub">{sub}</p> : null}
      </div>
      {actions ? <div className="head-actions">{actions}</div> : null}
    </header>
  );
}

export function Stat({ icon, label, value, note, accent = false }) {
  return (
    <div className={`stat ${accent ? "stat-accent" : ""}`}>
      <div className="stat-label">
        {icon ? <Icon name={icon} size={15} /> : null}
        {label}
      </div>
      <div className="stat-value">{value}</div>
      {note ? <div className="stat-note">{note}</div> : null}
    </div>
  );
}

export function Segmented({ items, value, onChange }) {
  return (
    <div className="seg" role="tablist">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={value === item.value}
          className={`seg-item ${value === item.value ? "active" : ""}`}
          onClick={() => onChange(item.value)}
        >
          {item.icon ? <Icon name={item.icon} size={16} /> : null}
          {item.label}
          {item.count !== undefined ? <span className="seg-count">{item.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, maxWidth }) {
  if (!open) return null;
  return (
    <div className="modal-back" role="presentation" onMouseDown={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        style={maxWidth ? { maxWidth } : undefined}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h2 className="modal-title">{title}</h2>
          <IconButton icon="x" label="Fermer" onClick={onClose} />
        </div>
        {children}
        {footer ? <div className="dialog-actions">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Skeleton({ height = 80, width = "100%", radius = 14, className = "" }) {
  return <div className={`skeleton ${className}`} style={{ height, width, borderRadius: radius }} />;
}

export function KV({ k, children }) {
  return (
    <div className="kv">
      <span className="kv-key">{k}</span>
      <span className="kv-val">{children}</span>
    </div>
  );
}
