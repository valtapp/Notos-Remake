import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/lib/icons";
import { Modal, Spinner } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

/* ------------------------------------------------------------------ */
/* Modèle de page envoyé par le serveur Notos Infinity                 */
/* ------------------------------------------------------------------ */

export function createPageStore() {
  return { seq: 0, root: 0, dpi: 96, nodes: new Map(), txt: new Map(), kids: new Map(), over: new Map() };
}

export function applyPage(store, payload) {
  if (!payload || typeof payload !== "object") return false;
  if (payload.full) {
    store.nodes.clear();
    store.txt.clear();
    store.over.clear();
  }
  if (payload.seq !== undefined) store.seq = payload.seq;
  if (payload.root !== undefined) store.root = payload.root;
  store.dpi = payload.dpi || 96;
  for (const node of payload.nodes || []) {
    store.nodes.set(node.id, node);
    store.over.delete(node.id);
  }
  for (const id of payload.gone || []) {
    store.nodes.delete(id);
    store.txt.delete(id);
  }
  for (const item of payload.txt || []) {
    if ("set" in item) store.txt.set(item.id, item.set);
    else store.txt.set(item.id, (store.txt.get(item.id) || "") + (item.add || ""));
  }
  const changed =
    Boolean(payload.full) ||
    (payload.nodes || []).length > 0 ||
    (payload.gone || []).length > 0 ||
    (payload.txt || []).length > 0;
  if (changed) rebuildKids(store);
  return changed;
}

function rebuildKids(store) {
  const map = new Map();
  for (const node of store.nodes.values()) {
    if (node.p == null) continue;
    let list = map.get(node.p);
    if (!list) {
      list = [];
      map.set(node.p, list);
    }
    list.push(node);
  }
  for (const list of map.values()) list.sort((a, b) => (a.y || 0) - (b.y || 0) || (a.x || 0) - (b.x || 0));
  store.kids = map;
}

/* ------------------------------------------------------------------ */
/* Aides de rendu                                                      */
/* ------------------------------------------------------------------ */

const INLINE_TYPES = new Set(["label", "check", "radio", "button", "num", "combo", "progress"]);
const FIELD_TYPES = new Set(["num", "text", "combo"]);
const EMOJI_ICONS = {
  "🔄": "sync",
  "↻": "refresh",
  "🎒": "bag",
  "🧰": "tool",
  "🛡": "shield",
  "🕵": "eye",
  "🤝": "users",
  "⚔": "swords",
  "🌾": "leaf",
  "🚜": "tractor",
  "🗺": "map",
  "🧭": "compass",
  "👹": "monster",
  "💊": "heal",
  "⛵": "boat",
  "⚗": "flask",
  "🏟": "arena",
  "🎯": "target",
  "🌳": "tree",
  "✖": "x",
  "↩": "back",
  "⏳": "hourglass",
  "✅": "checkCircle",
  "🧹": "refresh",
  "💎": "gem",
  "🏦": "bank",
  "🪺": "nest",
  "🐾": "paw",
  "🎪": "tent",
  "🔬": "flask",
  "📜": "scroll",
  "🎁": "gift",
  "📊": "chart",
  "📈": "trend",
  "⚡": "bolt",
  "🔑": "key",
  "🌐": "globe",
  "🚩": "flag",
  "🏠": "home",
  "🌀": "wind",
  "⚠": "alert",
  "🔒": "lock",
  "✉": "mail",
};
const EMOJI_RE = /(?:[\u2190-\u21FF\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDFFF])[\uFE0E\uFE0F\u200D]*/g;

function stripEmoji(text) {
  return String(text || "").replace(EMOJI_RE, "").replace(/\s{2,}/g, " ").trim();
}

function splitEmojiIcon(text) {
  const match = /^\s*((?:[\u2190-\u21FF\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDFFF])[\uFE0E\uFE0F\u200D]*)/.exec(text || "");
  const raw = match ? match[1].replace(/[\uFE0E\uFE0F\u200D]/g, "") : null;
  return { icon: raw ? EMOJI_ICONS[raw] || null : null, label: stripEmoji(text) };
}

function isVisible(node) {
  if (node.t === "label" && !(node.tx || "").trim()) return false;
  if (node.t === "list" && !(node.items || []).length) return false;
  return true;
}

function isInline(node) {
  return INLINE_TYPES.has(node.t) || (node.t === "text" && !node.ml);
}

function panelInfo(store, node) {
  if (node.t !== "panel" && node.t !== "form") return null;
  if (node.tx) return { title: node.tx, skip: 0 };
  const kids = store.kids.get(node.id) || [];
  const first = kids[0];
  if (kids.length >= 2 && first && first.t === "label" && (first.tx || "").trim() && (first.y || 0) < 24 && first.f && first.f[2] & 1) {
    return { title: first.tx.trim(), skip: first.id };
  }
  return null;
}

/** Regroupe les petits contrôles alignés sur une même ligne visuelle. */
function groupRows(store, kids) {
  const out = [];
  let line = null;
  for (const node of kids) {
    if (!isVisible(node)) continue;
    if (!isInline(node)) {
      out.push({ block: node });
      line = null;
      continue;
    }
    const top = node.y || 0;
    const bottom = top + Math.max(node.h || 0, 1);
    const mid = (top + bottom) / 2;
    if (line && mid >= line.top - 3 && mid <= line.bot + 3) line.items.push(node);
    else {
      line = { top, bot: bottom, items: [node] };
      out.push(line);
    }
  }
  for (const row of out) {
    if (row.items) row.items.sort((a, b) => (a.x || 0) - (b.x || 0));
  }
  return out;
}

/** Aplatit les panneaux sans titre dans une liste de nœuds. */
function flattenNodes(store, nodes, dim = false) {
  const out = [];
  for (const node of nodes) {
    if (node.t === "panel") {
      const kids = (store.kids.get(node.id) || []).filter(isVisible).sort((a, b) => (a.x || 0) - (b.x || 0));
      out.push(...flattenNodes(store, kids, dim || Boolean(node.dis)));
    } else {
      out.push({ node, dim });
    }
  }
  return out;
}

function isShortUnit(node) {
  return Boolean(node && node.t === "label" && (node.tx || "").trim().length <= 5);
}

function buildLines(store, items, inheritedDim = false) {
  const flat = flattenNodes(store, items, inheritedDim);
  const list = flat.map((entry) => ({ ...entry }));
  const toggleItems = list.filter((entry) => entry.node.t === "check" || entry.node.t === "radio");
  const chipsMode = toggleItems.length >= 2 && toggleItems.every((entry) => (entry.node.tx || "").length <= 14);
  const lines = [];
  let textGroup = null;

  const flushText = (heading = false) => {
    if (textGroup) {
      lines.push({ ...textGroup, heading });
      textGroup = null;
    }
  };
  const takeToggles = (start, target) => {
    let i = start;
    while (list[i + 1] && (list[i + 1].node.t === "check" || list[i + 1].node.t === "radio")) {
      i += 1;
      target.push(list[i]);
    }
    return i;
  };

  for (let i = 0; i < list.length; i += 1) {
    const entry = list[i];
    const node = entry.node;
    const dim = entry.dim;
    const next = list[i + 1];

    if (node.t === "label") {
      if (next && (FIELD_TYPES.has(next.node.t) || next.node.t === "progress")) {
        flushText(true);
        const descriptor = {
          kind: next.node.t === "progress" ? "progress" : "field",
          label: { node, dim },
          ctl: next,
        };
        i += 1;
        if (isShortUnit(list[i + 1]?.node) && !(list[i + 2] && FIELD_TYPES.has(list[i + 2].node.t))) {
          i += 1;
          descriptor.unit = list[i];
        }
        if (list[i + 1] && list[i + 1].node.t === "button" && !(list[i + 2] && list[i + 2].node.t === "button")) {
          i += 1;
          descriptor.after = list[i];
        }
        lines.push(descriptor);
        continue;
      }
      if (chipsMode && next && (next.node.t === "check" || next.node.t === "radio")) {
        flushText(true);
        const chips = [];
        i = takeToggles(i, chips);
        lines.push({ kind: "chips", label: { node, dim }, items: chips });
        continue;
      }
      if (!textGroup) textGroup = { kind: "text", items: [] };
      textGroup.items.push({ node, dim });
      continue;
    }

    flushText(node.t !== "button");

    if (node.t === "check" || node.t === "radio") {
      if (chipsMode) {
        const chips = [entry];
        i = takeToggles(i, chips);
        const labelEntry = list[i + 1] && list[i + 1].node.t === "label" ? null : null;
        lines.push({ kind: "chips", label: labelEntry, items: chips });
      } else {
        lines.push({ kind: "switch", ctl: entry });
      }
      continue;
    }

    if (node.t === "button") {
      let group = lines[lines.length - 1];
      if (!group || group.kind !== "buttons") {
        group = { kind: "buttons", items: [] };
        lines.push(group);
      }
      group.items.push(entry);
      continue;
    }

    if (FIELD_TYPES.has(node.t)) {
      const previous = lines[lines.length - 1];
      const descriptor = { kind: "field", label: null, ctl: entry, cont: Boolean(previous && previous.kind === "switch") };
      if (isShortUnit(list[i + 1]?.node) && !(list[i + 2] && FIELD_TYPES.has(list[i + 2].node.t))) {
        i += 1;
        descriptor.unit = list[i];
      }
      lines.push(descriptor);
      continue;
    }

    if (node.t === "progress") {
      lines.push({ kind: "progress", label: null, ctl: entry });
    }
  }
  flushText(false);
  return lines;
}

/* ------------------------------------------------------------------ */
/* Contexte de rendu                                                   */
/* ------------------------------------------------------------------ */

const RenderContext = createContext(null);

function useRender() {
  return useContext(RenderContext);
}

function effective(store, node) {
  const override = store.over.get(node.id);
  if (override && override.until > Date.now()) return { ...node, ...override.patch };
  return node;
}

/* ------------------------------------------------------------------ */
/* Contrôles unitaires                                                 */
/* ------------------------------------------------------------------ */

function formatNum(value, node) {
  const dec = node.dec || 0;
  let [intPart, frac] = Math.abs(value).toFixed(dec).split(".");
  if (node.th) intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${value < 0 ? "-" : ""}${intPart}${frac ? `,${frac}` : ""}`;
}

function parseNum(text) {
  const parsed = parseFloat(String(text).replace(/[\s\u202F]/g, "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function NumControl({ entry }) {
  const { store, send } = useRender();
  const raw = entry.node;
  const node = effective(store, raw);
  const [draft, setDraft] = useState(null);
  const disabled = Boolean(node.dis || node.ro);
  const commit = (value) => {
    const v = clamp(value, node.min ?? -Infinity, node.max ?? Infinity);
    if (v !== node.v) send(raw, { k: "value", v }, { v, tx: formatNum(v, node) });
  };
  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseNum(draft);
    setDraft(null);
    if (parsed !== null) commit(parsed);
  };
  return (
    <div className={`inf-num ${disabled ? "dim" : ""}`}>
      <button type="button" disabled={disabled || node.v <= (node.min ?? -Infinity)} onClick={() => commit(node.v - (node.inc || 1))} aria-label="-">
        <Icon name="minus" size={15} />
      </button>
      <input
        value={draft !== null ? draft : node.tx ?? formatNum(node.v ?? 0, node)}
        inputMode="decimal"
        readOnly={disabled}
        onFocus={(event) => {
          if (disabled) return;
          setDraft(String(node.v ?? ""));
          window.setTimeout(() => event.target.select(), 0);
        }}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        aria-label={entry.label ? stripEmoji(entry.label.node.tx) : "valeur"}
      />
      <button type="button" disabled={disabled || node.v >= (node.max ?? Infinity)} onClick={() => commit(node.v + (node.inc || 1))} aria-label="+">
        <Icon name="plus" size={15} />
      </button>
    </div>
  );
}

function TextControl({ entry, node }) {
  const { store, send } = useRender();
  const raw = node;
  const current = effective(store, raw);
  const [draft, setDraft] = useState(null);
  const disabled = Boolean(current.dis || current.ro);
  const value = draft !== null ? draft : current.tx || "";
  const commit = () => {
    if (draft === null) return;
    const next = draft;
    setDraft(null);
    if (next !== (current.tx || "")) send(raw, { k: "text", v: next, commit: true }, { tx: next });
  };
  if (current.ml && !entry.unit) {
    const rows = Math.min(6, Math.max(2, String(value).split("\n").length));
    return (
      <textarea
        className={`textarea ${disabled ? "dim" : ""}`}
        style={{ minHeight: rows * 24 + 24, width: "100%" }}
        value={value}
        readOnly={disabled}
        placeholder={current.ph || ""}
        onFocus={() => !disabled && setDraft(current.tx || "")}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        spellCheck={false}
      />
    );
  }
  return (
    <input
      className={`input ${disabled ? "dim" : ""}`}
      style={{ maxWidth: 260 }}
      type={current.pw ? "password" : "text"}
      value={value}
      readOnly={disabled}
      placeholder={current.ph || ""}
      onFocus={() => !disabled && setDraft(current.tx || "")}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
    />
  );
}

function ComboControl({ entry, pick }) {
  const { store, send } = useRender();
  const raw = entry.node;
  const node = effective(store, raw);
  const items = raw.items || [];
  if (!items.length && raw.dd !== 2) {
    return <TextControl entry={entry} node={{ ...raw, items: undefined }} />;
  }
  const selected = node.sel >= 0 && node.sel < items.length ? items[node.sel] : node.tx || "";
  const open = () => {
    send(raw, { k: "dropdown" }, null, { quiet: true });
    pick({
      title: stripEmoji(entry.label?.node?.tx || ""),
      items: () => store.nodes.get(raw.id)?.items || items,
      sel: node.sel,
      onPick: (index) => {
        const list = store.nodes.get(raw.id)?.items || items;
        raw.items = list;
        send(raw, { k: "select", v: index }, { sel: index, tx: list[index] });
      },
    });
  };
  return (
    <button type="button" className={`select inf-combo ${node.dis ? "dim" : ""}`} disabled={Boolean(node.dis)} onClick={open} style={{ textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <span className="truncate">{selected || "…"}</span>
      <span className="inf-combo-chev">
        <Icon name="chevronDown" size={15} />
      </span>
    </button>
  );
}

function ToggleControl({ entry }) {
  const { store, send } = useRender();
  const raw = entry.node;
  const node = effective(store, raw);
  const on = node.on > 0;
  const toggle = () => {
    if (node.dis) return;
    if (node.t === "radio") send(raw, { k: "check", v: true }, { on: 1 });
    else send(raw, { k: "check", v: !on }, { on: on ? 0 : 1 });
  };
  return (
    <div
      role="switch"
      aria-checked={on ? "true" : "false"}
      tabIndex={node.dis ? -1 : 0}
      className={`lineRow ${node.dis ? "dim" : ""}`}
      onClick={toggle}
      onKeyDown={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          toggle();
        }
      }}
      style={{ cursor: node.dis ? "default" : "pointer" }}
    >
      <span className="fieldLabelText" style={node.f && node.f[2] & 1 ? { color: "var(--tx)", fontWeight: 700 } : undefined}>
        {stripEmoji(node.tx)}
      </span>
      <span className="switch" aria-checked={on ? "true" : "false"} />
    </div>
  );
}

function ChipControl({ entry }) {
  const { store, send } = useRender();
  const raw = entry.node;
  const node = effective(store, raw);
  const on = node.on > 0;
  const toggle = () => {
    if (node.dis) return;
    if (node.t === "radio") send(raw, { k: "check", v: true }, { on: 1 });
    else send(raw, { k: "check", v: !on }, { on: on ? 0 : 1 });
  };
  return (
    <button type="button" className={`chip-toggle ${on ? "on" : ""} ${node.dis ? "dim" : ""}`} disabled={Boolean(node.dis)} onClick={toggle}>
      {stripEmoji(node.tx)}
    </button>
  );
}

function ButtonControl({ entry }) {
  const { store, send } = useRender();
  const raw = entry.node;
  const node = effective(store, raw);
  const { icon, label } = splitEmojiIcon(node.tx);
  const wide = Boolean(entry.wide);
  const lower = (label || "").toLowerCase();
  const stop = /arrêter|arreter|stop|désactiver|desactiver|supprimer|delete/.test(lower);
  const start = /démarrer|demarrer|start|lancer|connecter|activer/.test(lower);
  const kind = stop ? "danger" : start ? "primary" : colorKind(node.bc);
  return (
    <button
      type="button"
      className={`inf-btn ${wide ? "wide" : ""} ${node.dis ? "dim" : ""} ${kind || "available"}`}
      disabled={Boolean(node.dis)}
      onClick={() => send(raw, { k: "click" })}
    >
      {icon ? <Icon name={icon} size={16} /> : null}
      <span>{label || "…"}</span>
    </button>
  );
}

/** Classe visuelle d'un bouton d'après sa couleur serveur (rouge = arrêt, vert = action). */
function colorKind(color) {
  const hex = /^#?([0-9a-f]{6})$/i.exec(color || "");
  if (!hex) return null;
  const n = parseInt(hex[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  if (sat < 0.45 || max <= 40) return null;
  if (r > g * 1.35 && r > b * 1.35) return "danger";
  if (g >= r && g >= b) return "primary";
  return "accent";
}

/* ------------------------------------------------------------------ */
/* Lignes, champs et blocs                                             */
/* ------------------------------------------------------------------ */

function Descriptor({ descriptor }) {
  const { pick, send } = useRender();
  const { kind } = descriptor;

  if (kind === "text") {
    const total = descriptor.items.reduce((acc, item) => acc + stripEmoji(item.node.tx).length, 0);
    const note = total > 90;
    return (
      <div className="line">
        <div className={`lineText ${note ? "lineNote" : ""} ${descriptor.heading ? "lineHeading" : ""}`}>
          {descriptor.items.map((item, index) => (
            <span key={index}>
              {index ? " " : ""}
              <span className={item.dim ? "dim" : ""}>{stripEmoji(item.node.tx)}</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "switch") return <ToggleControl entry={descriptor.ctl} />;

  if (kind === "field" || kind === "progress") {
    const ctl = descriptor.ctl;
    const labelNode = descriptor.label?.node;
    const ctlNode = ctl.node;
    let control;
    if (kind === "progress") {
      const max = Math.max(ctlNode.max || 100, 1);
      const pct = clamp(Math.round(((ctlNode.v || 0) / max) * 100), 0, 100);
      control = (
        <div className="inf-progress" role="progressbar" aria-valuenow={pct}>
          <span style={{ width: `${pct}%` }} />
        </div>
      );
    } else if (ctlNode.t === "num") control = <NumControl entry={{ ...ctl, label: descriptor.label }} />;
    else if (ctlNode.t === "combo") control = <ComboControl entry={{ ...ctl, label: descriptor.label }} pick={pick} />;
    else control = <TextControl entry={ctl} node={ctlNode} />;

    return (
      <div className={`lineRow ${ctl.dim || descriptor.label?.dim ? "dim" : ""} ${descriptor.cont ? "lineCont" : ""}`}>
        {labelNode ? <div className="fieldLabelText">{stripEmoji(labelNode.tx)}</div> : null}
        <div className="fieldCtl">
          {control}
          {descriptor.unit ? <span className="inf-unit">{stripEmoji(descriptor.unit.node.tx)}</span> : null}
          {descriptor.after ? (
            <button type="button" className="inf-btn available" disabled={Boolean(descriptor.after.node.dis)} onClick={() => send(descriptor.after.node, { k: "click" })}>
              {splitEmojiIcon(descriptor.after.node.tx).label}
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  if (kind === "chips") {
    return (
      <div className="line">
        {descriptor.label ? <div className="fieldLabelText">{stripEmoji(descriptor.label.node.tx)}</div> : null}
        <div className="chipsWrap">
          {descriptor.items.map((item) => (
            <ChipControl key={item.node.id} entry={item} />
          ))}
        </div>
      </div>
    );
  }

  if (kind === "buttons") {
    const wide = descriptor.items.length > 1;
    return (
      <div className="inf-buttons">
        {descriptor.items.map((item) => (
          <ButtonControl key={item.node.id} entry={{ ...item, wide }} />
        ))}
      </div>
    );
  }
  return null;
}

function Rows({ kids, hero = false, inCard = false }) {
  const { store } = useRender();
  const rows = groupRows(store, kids.filter(isVisible));
  const blocks = [];
  let buffer = [];

  const flush = () => {
    if (!buffer.length) return;
    blocks.push(
      <div className={`inf-lines ${hero ? "" : ""}`} key={`l-${blocks.length}`}>
        {buffer.map((descriptor, index) => (
          <Descriptor key={descriptorKey(descriptor, index)} descriptor={descriptor} />
        ))}
      </div>
    );
    buffer = [];
  };

  for (const row of rows) {
    if (row.block) {
      flush();
      blocks.push(<Block key={row.block.id} node={row.block} inCard={inCard} />);
    } else {
      const lines = buildLines(store, row.items);
      for (const line of lines) {
        // Un bloc texte isolé et court s'affiche comme une note discrète.
        if (line.kind === "text" && buffer.length && buffer[buffer.length - 1].kind === "buttons") flush();
        buffer.push(line);
      }
      if (lines.some((line) => line.kind === "buttons" || line.kind === "switch")) flush();
    }
  }
  flush();
  return <>{blocks}</>;
}

function descriptorKey(descriptor, index) {
  const source = descriptor.ctl?.node?.id ?? descriptor.label?.node?.id ?? descriptor.items?.[0]?.node?.id ?? index;
  return `${descriptor.kind}-${source}-${index}`;
}

function countActive(store, nodes) {
  let count = 0;
  for (const node of nodes) {
    if ((node.t === "check" || node.t === "radio") && node.on > 0) count += 1;
    const kids = store.kids.get(node.id);
    if (kids && kids.length) count += countActive(store, kids);
  }
  return count;
}

function Section({ title, node, kids }) {
  const { t } = useI18n();
  const { store, collapsed, toggleCollapse } = useRender();
  const closed = collapsed.has(node.id);
  const { icon } = splitEmojiIcon(title);
  const active = countActive(store, kids);
  return (
    <section className={`inf-section ${closed ? "closed" : ""} ${node.dis ? "dim" : ""}`}>
      <button type="button" className="inf-section-head" onClick={() => toggleCollapse(node.id, !closed)} aria-expanded={!closed}>
        <span className="inf-sec-icon">
          <Icon name={icon || "sliders"} size={18} />
        </span>
        <span className="inf-sec-title">{stripEmoji(title)}</span>
        {active > 0 ? (
          <span className="inf-sec-count" title={t("inf.activeOptions")}>
            <Icon name="check" size={12} />
            {active}
          </span>
        ) : null}
        {node.dis ? <span className="badge badge-muted">{t("inf.needsConnection")}</span> : null}
        <span className="chev">
          <Icon name="chevronUp" size={17} />
        </span>
      </button>
      {!closed ? (
        <div className="inf-sec-body">
          <Rows kids={kids} inCard />
        </div>
      ) : null}
    </section>
  );
}

function Block({ node, inCard, depth = 0 }) {
  const { store } = useRender();
  const kids = (store.kids.get(node.id) || []).filter(isVisible);

  if (node.t === "panel" || node.t === "form") {
    const info = panelInfo(store, node);
    const inner = info ? kids.filter((kid) => kid.id !== info.skip) : kids;
    if (info) return <Section title={info.title} node={node} kids={inner} />;
    return (
      <div className={`inf-group-card ${node.dis ? "dim" : ""}`} style={inCard ? { padding: "6px 0", border: "none", background: "transparent", boxShadow: "none", backdropFilter: "none" } : undefined}>
        <Rows kids={inner} inCard={inCard || depth > 0} />
      </div>
    );
  }
  if (node.t === "tabs") return <TabsBlock node={node} />;
  if (node.t === "grid") return <GridBlock node={node} />;
  if (node.t === "list") return <ListBlock node={node} />;
  if (node.t === "text") return <TextBlock node={node} />;
  if (node.t === "img") {
    if (node.rows) return <RowsBlock node={node} />;
    return <ImageBlock node={node} />;
  }
  // Type inconnu (nouveau composant envoyé par le serveur) : on affiche ses enfants ou son texte.
  const unknownKids = (store.kids.get(node.id) || []).filter(isVisible);
  if (unknownKids.length) {
    return (
      <div className={`inf-group-card ${node.dis ? "dim" : ""}`}>
        <Rows kids={unknownKids} inCard />
      </div>
    );
  }
  if ((node.tx || "").trim()) return <Rows kids={[{ ...node, t: "label" }]} inCard />;
  return null;
}

function TabsBlock({ node }) {
  const { store, send } = useRender();
  const current = effective(store, node);
  const tabs = node.tabs || [];
  const body = (store.kids.get(node.id) || [])[0];
  const bodyKids = body ? (store.kids.get(body.id) || []).filter(isVisible) : [];
  return (
    <div>
      <div className="inf-tabs" role="tablist">
        {tabs.map((tab, index) => {
          const label = Array.isArray(tab) ? tab[0] : String(tab);
          const active = index === (current.sel ?? 0);
          return (
            <button
              key={`${index}-${label}`}
              type="button"
              role="tab"
              aria-selected={active}
              className={`inf-tab ${active ? "on" : ""}`}
              onClick={() => !active && send(node, { k: "tab", v: index }, { sel: index })}
            >
              {stripEmoji(label)}
            </button>
          );
        })}
      </div>
      {body ? (
        <div className="card card-pad">
          <Rows kids={bodyKids} inCard />
        </div>
      ) : null}
    </div>
  );
}

function GridBlock({ node }) {
  const { store, send, pick, prompt } = useRender();
  const cols = node.cols || [];
  const rows = node.rows || [];
  const limit = 250;
  const readOnlyRow = (row, col, cell) => Boolean(node.ro || row?.ro || col?.ro || cell?.ro);

  const cellValue = (cell) => (cell !== null && typeof cell === "object" ? cell : { v: cell });

  const onCell = (row, col, colIndex) => {
    const cell = cellValue(row.c[colIndex]);
    const locked = readOnlyRow(row, col, cell);
    if (col.k === "c") {
      if (!locked) send(node, { k: "cell", r: row.r, c: colIndex, v: !cell.v }, null, { quiet: true });
      else send(node, { k: "cellclick", r: row.r, c: colIndex }, null, { quiet: true });
      return;
    }
    if (col.k === "b") {
      send(node, { k: "cellclick", r: row.r, c: colIndex });
      return;
    }
    if (col.k === "k" && !locked) {
      const items = (col.items || []).map(String);
      pick({
        title: col.h || "",
        items: () => (store.nodes.get(node.id)?.cols?.[colIndex]?.items || items).map(String),
        sel: items.indexOf(String(cell.v)),
        onPick: (index) => {
          const live = store.nodes.get(node.id)?.cols?.[colIndex]?.items || items;
          send(node, { k: "cell", r: row.r, c: colIndex, v: String(live[index]) });
        },
      });
      return;
    }
    if (!locked) {
      prompt({
        title: col.h || "",
        value: String(cell.v ?? ""),
        onDone: (value) => send(node, { k: "cell", r: row.r, c: colIndex, v: value }),
      });
    } else {
      send(node, { k: "cellclick", r: row.r, c: colIndex }, null, { quiet: true });
    }
  };

  if (!cols.length) return null;
  return (
    <div className="inf-grid-wrap">
      <table className="inf-grid">
        {node.chh ? (
          <thead>
            <tr>
              {cols.map((col, index) => (
                <th key={index}>{stripEmoji(col.h)}</th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {rows.slice(0, limit).map((row) => (
            <tr key={row.r} className={row.a ? "clickable" : ""} style={row.s ? { background: "var(--accent-soft)" } : undefined}>
              {cols.map((col, colIndex) => {
                const rawCell = row.c?.[colIndex];
                const cell = cellValue(rawCell);
                if (col.k === "c") {
                  return (
                    <td key={colIndex} style={{ width: 44 }}>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 26, height: 26, color: cell.v ? "var(--accent)" : "var(--tx-3)" }}
                        onClick={() => onCell(row, col, colIndex)}
                        aria-label="cases"
                      >
                        <Icon name={cell.v ? "checkSquare" : "square"} size={17} />
                      </button>
                    </td>
                  );
                }
                if (col.k === "b") {
                  return (
                    <td key={colIndex}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => onCell(row, col, colIndex)}>
                        {String(cell.v ?? "") || stripEmoji(col.h) || "…"}
                      </button>
                    </td>
                  );
                }
                return (
                  <td
                    key={colIndex}
                    className={cell.b || row.b ? "b" : ""}
                    style={{ cursor: col.k === "k" || !readOnlyRow(row, col, cell) ? "pointer" : undefined }}
                    onClick={(event) => {
                      if (event.target.closest("button")) return;
                      if (col.k !== "k") onCell(row, col, colIndex);
                    }}
                    onDoubleClick={() => send(node, { k: "celldbl", r: row.r, c: colIndex }, null, { quiet: true })}
                  >
                    {String(cell.v ?? "")}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length ? <div className="empty" style={{ border: "none", margin: 0 }}>—</div> : null}
    </div>
  );
}

function ListBlock({ node }) {
  const { store, send, t } = useRender();
  const items = node.items || [];
  const selected = new Set(node.sel || []);
  return (
    <div className={`inf-list ${node.dis ? "dim" : ""}`}>
      {items.map((item, index) => (
        <button
          key={index}
          type="button"
          className={`inf-list-item ${selected.has(index) ? "sel" : ""}`}
          onClick={() => send(node, { k: "select", v: index }, { sel: [index] })}
          onDoubleClick={() => send(node, { k: "dblclick", v: index }, null, { quiet: true })}
        >
          {String(item)}
        </button>
      ))}
      {!items.length ? <div className="inf-list-item">{t("common.none")}</div> : null}
    </div>
  );
}

function TextBlock({ node }) {
  const { store, send } = useRender();
  const current = effective(store, node);
  const [draft, setDraft] = useState(null);
  const value = store.txt.get(node.id) || "";
  const editable = !node.ro && !node.dis;

  if (editable) {
    const commit = () => {
      if (draft === null) return;
      if (draft !== value) send(node, { k: "text", v: draft, commit: true });
      setDraft(null);
    };
    return (
      <textarea
        className="textarea mono"
        style={{ minHeight: 180, width: "100%", fontSize: 12.5 }}
        value={draft !== null ? draft : value}
        spellCheck={false}
        onFocus={() => setDraft(value)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
      />
    );
  }
  return <LogBlock text={value} node={node} />;
}

function LogBlock({ text, node }) {
  const { journal, t } = useRender();
  const [blocks, setBlocks] = useState([]);
  const [state, setState] = useState({ cursor: null, more: Boolean(journal), ended: false, capped: false, loading: false, failed: false });
  const scrollRef = useRef(null);
  const started = useRef(false);

  const lines = useMemo(() => {
    const parts = (text || "").split(/\r?\n/);
    if (parts.length && parts[parts.length - 1] === "") parts.pop();
    return parts;
  }, [text]);

  const loadOlder = useCallback(async () => {
    if (!journal || state.loading || !state.more) return;
    if (state.failed) return;
    const anchor = [...lines.slice(0, 3)];
    const payload = state.cursor ? { cursor: state.cursor } : { anchor };
    if (!payload.cursor && !anchor.length) return;
    setState((prev) => ({ ...prev, loading: true }));
    const res = await journal(payload);
    if (!res || res._httpStatus || res.ok !== true) {
      setState((prev) => ({ ...prev, loading: false, failed: true }));
      window.setTimeout(() => setState((prev) => ({ ...prev, failed: false })), 30_000);
      return;
    }
    const older = Array.isArray(res.lines) ? res.lines : [];
    if (older.length) setBlocks((prev) => [...prev, older]);
    const more = Boolean(res.more) && Boolean(res.cursor);
    setState({ cursor: res.cursor || null, more, ended: !more, capped: false, loading: false, failed: false });
  }, [journal, lines, state]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (!started.current) {
      started.current = true;
      el.scrollTop = el.scrollHeight;
    } else {
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
      if (nearBottom) el.scrollTop = el.scrollHeight;
    }
  }, [text]);

  const head = !journal || (!lines.length && !blocks.length)
    ? null
    : state.loading
      ? t("inf.journalLoading")
      : state.ended
        ? t("inf.journalStart")
        : state.failed
          ? t("inf.journalUnavailable")
          : t("inf.journalOlder");

  return (
    <div className="inf-log" style={{ height: node.h ? undefined : 300 }}>
      {head ? (
        state.loading || state.ended || state.failed ? (
          <div className="inf-log-head" style={{ color: "var(--tx-3)" }}>
            {state.loading ? <Spinner size={12} /> : null}
            {head}
          </div>
        ) : (
          <button type="button" className="inf-log-head" onClick={loadOlder}>
            <Icon name="arrowUp" size={13} />
            {head}
          </button>
        )
      ) : null}
      <div className="inf-log-scroll" ref={scrollRef}>
        {blocks.map((older, index) => (
          <pre className="inf-log-lines" key={index}>
            {older.join("\n")}
          </pre>
        ))}
        {lines.length ? <pre className="inf-log-lines">{lines.join("\n")}</pre> : <pre className="inf-log-lines"> </pre>}
      </div>
    </div>
  );
}

function ImageBlock({ node }) {
  const { imageSource, store, send } = useRender();
  const [url, setUrl] = useState(null);
  const width = Math.round((node.cw || 0) * (96 / (store.dpi || 96)));
  const height = Math.round((node.ch || 0) * (96 / (store.dpi || 96)));
  useEffect(() => {
    let alive = true;
    let created = null;
    if (!node.cw && !node.ch) return undefined;
    imageSource(node.id, node.img, null)
      .then((blobUrl) => {
        created = blobUrl;
        if (alive) setUrl(blobUrl);
        else URL.revokeObjectURL(blobUrl);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [node.id, node.img, node.cw, node.ch, imageSource]);

  const onClick = (event) => {
    if (node.dis || !node.cw || !node.ch) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const k = 96 / (store.dpi || 96);
    send(node, {
      k: "mouse",
      x: Math.round((event.clientX - rect.left) / k),
      y: Math.round((event.clientY - rect.top) / k),
      n: 1,
    });
  };

  if (!width || !height) return null;
  return (
    <div className="inf-img" style={{ width, maxWidth: "100%" }}>
      {url ? (
        <img src={url} width={width} height={height} alt="" draggable={false} onClick={onClick} style={{ cursor: node.dis ? "default" : "pointer" }} />
      ) : (
        <div style={{ height }} />
      )}
    </div>
  );
}

function IconSource({ name, size = 56 }) {
  const { iconSource } = useRender();
  const [url, setUrl] = useState(null);
  const px = Math.min(512, Math.ceil((size * (window.devicePixelRatio || 1)) / 32) * 32);
  useEffect(() => {
    let alive = true;
    iconSource(name, px)
      .then((blobUrl) => {
        if (alive) setUrl(blobUrl);
        else URL.revokeObjectURL(blobUrl);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [name, px, iconSource]);
  return (
    <div style={{ width: size, height: size, flexShrink: 0, borderRadius: 14, overflow: "hidden", background: "var(--panel-2)", display: "grid", placeItems: "center" }}>
      {url ? <img src={url} width={size} height={size} alt="" draggable={false} /> : null}
    </div>
  );
}

function RowsBlock({ node }) {
  const { send, t } = useRender();
  const rows = node.rows || {};
  const items = rows.items || [];
  return (
    <div className={`card card-pad ${node.dis ? "dim" : ""}`}>
      {rows.head ? <div className="card-title mb-2">{stripEmoji(rows.head)}</div> : null}
      <div className="stack-sm">
        {items.slice(0, 250).map((item, index) => (
          <div className="row-card" key={index} style={{ background: "var(--panel-2)" }}>
            {item.ic ? <IconSource name={item.ic} size={clamp(item.is || 56, 36, 84)} /> : null}
            <div className="row-main stack-sm" style={{ gap: 3 }}>
              {(item.l || []).map((line, lineIndex) => (
                <span key={lineIndex} className={line.s ? "small muted-3" : "row-title"} style={{ whiteSpace: line.n === 1 ? "nowrap" : "normal", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {stripEmoji(line.t)}
                </span>
              ))}
            </div>
            {item.a && item.a.length ? (
              <div className="row-actions">
                {item.a.map((action, actionIndex) =>
                  action.k === "check" ? (
                    <button
                      key={actionIndex}
                      type="button"
                      className={`chip-toggle ${action.on ? "on" : ""} ${action.dis ? "dim" : ""}`}
                      disabled={Boolean(action.dis || node.dis)}
                      onClick={() => send(node, { k: "mouse", x: action.x, y: action.y, n: 1 })}
                    >
                      {action.on ? "✓ " : ""}
                      {stripEmoji(action.t)}
                    </button>
                  ) : (
                    <button
                      key={actionIndex}
                      type="button"
                      className="inf-btn available"
                      disabled={Boolean(action.dis || node.dis)}
                      onClick={() => send(node, { k: "mouse", x: action.x, y: action.y, n: 1 })}
                    >
                      <Icon name="play" size={12} />
                      {stripEmoji(action.t)}
                    </button>
                  )
                )}
              </div>
            ) : null}
          </div>
        ))}
        {!items.length ? <span className="muted-3 small">{rows.empty || t("inf.emptyTable")}</span> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page complète                                                       */
/* ------------------------------------------------------------------ */

export default function InfinityRenderer({ store, version, send, imageSource, iconSource, journal, onPick, onPrompt }) {
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(() => new Set());
  const toggleCollapse = useCallback((id, closed) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (closed) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const ctx = useMemo(
    () => ({
      store,
      version,
      send,
      imageSource,
      iconSource,
      journal,
      t,
      collapsed,
      toggleCollapse,
      pick: (config) => onPick(config),
      prompt: (config) => onPrompt(config),
    }),
    [store, version, send, imageSource, iconSource, journal, t, collapsed, toggleCollapse, onPick, onPrompt]
  );

  const root = store.nodes.get(store.root);
  if (!root) return null;
  const kids = (store.kids.get(root.id) || []).filter(isVisible);
  const tabsNode = kids.find((kid) => kid.t === "tabs") || null;
  const above = kids.filter((kid) => kid !== tabsNode && (!tabsNode || (kid.y || 0) < (tabsNode.y || 0)));
  const below = kids.filter((kid) => kid !== tabsNode && tabsNode && (kid.y || 0) >= (tabsNode.y || 0));

  // Zone « héro » : les panneaux titrés sont aplatis en lignes, comme dans l'application d'origine.
  const heroNodes = tabsNode
    ? above.flatMap((kid) => {
        const info = panelInfo(store, kid);
        return info ? (store.kids.get(kid.id) || []).filter((child) => child.id !== info.skip && isVisible(child)) : [kid];
      })
    : above;

  const hasHero = heroNodes.length > 0;

  return (
    <RenderContext.Provider value={ctx}>
      <div className="inf-body">
        {hasHero ? (
          tabsNode ? (
            <div className="inf-hero">
              <Rows kids={heroNodes} hero />
            </div>
          ) : (
            <Rows kids={heroNodes} />
          )
        ) : null}
        {tabsNode ? <TabsBlock node={tabsNode} /> : null}
        {below.length ? <Rows kids={below} /> : null}
      </div>
    </RenderContext.Provider>
  );
}

/** Sélecteur / saisie pour les nœuds combo, grid et list. */
export function InfinityPickerModal({ dialog, onClose }) {
  const { t } = useI18n();
  const [value, setValue] = useState("");
  useEffect(() => {
    if (dialog?.kind === "edit") setValue(dialog.value || "");
  }, [dialog]);
  if (!dialog) return null;
  const items = dialog.kind === "pick" ? dialog.items() : [];
  return (
    <Modal open onClose={onClose} title={dialog.title || (dialog.kind === "pick" ? t("inf.choose") : "")} maxWidth={460}>
      {dialog.kind === "pick" ? (
        <div className="stack-sm" style={{ maxHeight: "56vh", overflowY: "auto" }}>
          {items.map((item, index) => (
            <button
              key={index}
              type="button"
              className="row-card"
              style={{ width: "100%", textAlign: "left", background: index === dialog.sel ? "var(--accent-soft)" : "var(--panel-2)" }}
              onClick={() => {
                onClose();
                dialog.onPick(index);
              }}
            >
              <span className="row-main row-title" style={{ fontWeight: index === dialog.sel ? 800 : 600 }}>
                {String(item)}
              </span>
              {index === dialog.sel ? <Icon name="check" size={18} /> : null}
            </button>
          ))}
          {!items.length ? <p className="muted">{t("common.none")}</p> : null}
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const next = value;
            onClose();
            dialog.onDone(next);
          }}
        >
          <input className="input" value={value} autoFocus onChange={(event) => setValue(event.target.value)} />
          <div className="dialog-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t("inf.modalCancel")}
            </button>
            <button type="submit" className="btn btn-primary">
              {t("inf.modalOk")}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
