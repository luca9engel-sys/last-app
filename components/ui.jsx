"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { Minus, Plus, Check } from "lucide-react";

/* ══════════════════════════════════════════════════════════════
   Gruppierte Liste — eine Fläche, Zeilen durch Haarlinien
   getrennt. Ersetzt den Stapel einzelner Kästen.
   ══════════════════════════════════════════════════════════════ */
export const GroupList = ({ children, inset = 16, className = "", stagger }) => (
  <div className={`glist ${stagger ? "stag" : ""} ${className}`} style={{ "--rule-inset": `${inset}px` }}>
    {children}
  </div>
);

export const GroupRow = ({ children, onClick, className = "", as }) => {
  const Tag = as || (onClick ? "button" : "div");
  return (
    <Tag onClick={onClick}
      className={`${onClick ? "press-row hov tap w-full text-left" : ""} block ${className}`}>
      {children}
    </Tag>
  );
};

export const SectionLabel = ({ children, action, className = "" }) => (
  <div className={`flex items-baseline justify-between px-5 pb-2.5 ${className}`}>
    <span className="t-meta text-ink4">{children}</span>
    {action}
  </div>
);

/* ══════════════════════════════════════════════════════════════
   Icon-Badge
   ══════════════════════════════════════════════════════════════ */
export function Badge({ icon: Icon, tone = "neutral", size = 30, round = false, className = "", style }) {
  const tones = {
    neutral: "bg-recess text-ink3",
    accent:  "bg-accent text-accentink",
    wash:    "bg-ink/[.06] text-ink3",
    ok:      "bg-ok/14 text-ok",
    danger:  "bg-danger/12 text-danger",
    glass:   "bg-white/16 text-white backdrop-blur-xl",
  };
  return (
    <span style={{ width: size, height: size, ...style }}
      className={`shrink-0 grid place-items-center ${round ? "rounded-full" : "rounded-[9px]"} ${tones[tone]} ${className}`}>
      <Icon style={{ width: size * 0.48, height: size * 0.48 }} strokeWidth={2} />
    </span>
  );
}

/* ══════════════════════════════════════════════════════════════
   Segmented Control mit gleitendem Indikator
   ══════════════════════════════════════════════════════════════ */
export function Segmented({ options, value, onChange, size = "md" }) {
  const wrap = useRef(null);
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

  useEffect(() => {
    const el = wrap.current?.querySelector(`[data-v="${value}"]`);
    if (!el || !wrap.current) return;
    const w = wrap.current.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setPill({ left: r.left - w.left, width: r.width, ready: true });
  }, [value, options]);

  const h = size === "sm" ? "h-8" : "h-9";
  const px = size === "sm" ? "px-2.5" : "px-3";

  return (
    <div ref={wrap} className={`relative inline-flex ${h} p-[3px] rounded-full recess shrink-0 max-w-full overflow-hidden`}>
      <span aria-hidden="true"
        className="absolute top-[3px] bottom-[3px] rounded-full bg-surface shadow-1"
        style={{
          left: pill.left, width: pill.width,
          transition: pill.ready ? "left 300ms var(--ease-out), width 300ms var(--ease-out)" : "none",
        }} />
      {options.map(([v, label, Icon]) => (
        <button key={v} data-v={v} aria-label={label}
          onPointerDown={() => onChange(v)}
          className={`tap relative z-10 ${px} rounded-full text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap
            transition-colors duration-200 ${value === v ? "text-ink" : "text-ink4"}`}>
          {Icon && <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />}
          <span className={Icon ? "hidden min-[360px]:inline" : ""}>{label}</span>
        </button>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Toggle mit Physik
   ══════════════════════════════════════════════════════════════ */
export function Toggle({ checked, onChange, label }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label}
      onPointerDown={() => onChange(!checked)}
      className={`tap relative shrink-0 w-[50px] h-[30px] rounded-full transition-colors duration-300
        ${checked ? "bg-accent" : "bg-recess"}`}
      style={{ boxShadow: "inset 0 1px 3px rgb(0 0 0 / .16)" }}>
      <span className="absolute top-[3px] left-[3px] w-6 h-6 rounded-full bg-white"
        style={{
          boxShadow: "0 1px 1px rgb(0 0 0 / .1), 0 2px 6px rgb(0 0 0 / .2)",
          transform: checked ? "translateX(20px)" : "translateX(0)",
          transition: "transform 340ms cubic-bezier(.34,1.35,.6,1)",
        }} />
    </button>
  );
}

/* ══════════════════════════════════════════════════════════════
   Stepper — reagiert auf pointerdown, ohne Transition.
   Diese Aktion passiert im Training hundertfach; jede
   Verzögerung würde sich träge anfühlen.
   ══════════════════════════════════════════════════════════════ */
export function Stepper({ value, step = 1, onChange, unit, min = 0, max = 9999, compact }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const hold = useRef(null);

  const clamp = (v) => Math.min(max, Math.max(min, +(+v).toFixed(2)));
  const bump = useCallback((dir) => onChange(clamp(value + dir * step)), [value, step, onChange, min, max]);

  const startHold = (dir) => {
    bump(dir);
    let delay = 340;
    const tick = () => {
      bump(dir);
      delay = Math.max(55, delay * 0.7);
      hold.current = setTimeout(tick, delay);
    };
    hold.current = setTimeout(tick, delay);
  };
  const stopHold = () => { clearTimeout(hold.current); hold.current = null; };
  useEffect(() => () => clearTimeout(hold.current), []);

  const btn = `tap press-sm shrink-0 grid place-items-center rounded-[10px] bg-recess text-ink2
    active:bg-edge ${compact ? "w-9 h-9" : "w-10 h-10"}`;

  return (
    <div className="flex items-center gap-1.5 select-none">
      <button className={btn} aria-label={`${unit} verringern`}
        onPointerDown={(e) => { e.preventDefault(); startHold(-1); }}
        onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}>
        <Minus className="w-[15px] h-[15px]" strokeWidth={2.6} />
      </button>

      {editing ? (
        <input autoFocus type="number" inputMode="decimal" value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => { onChange(draft === "" ? value : clamp(parseFloat(draft) || 0)); setEditing(false); }}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className={`t-num flex-1 min-w-0 text-center bg-transparent outline-none font-bold text-ink
            ${compact ? "text-[15px] h-9" : "text-[17px] h-10"}`} />
      ) : (
        <button onClick={() => { setDraft(String(value)); setEditing(true); }}
          className={`tap flex-1 min-w-0 text-center ${compact ? "h-9" : "h-10"} grid place-items-center rounded-[10px]`}>
          <span className={`t-num font-bold text-ink ${compact ? "text-[15px]" : "text-[17px]"}`}>{value}</span>
        </button>
      )}

      <button className={btn} aria-label={`${unit} erhöhen`}
        onPointerDown={(e) => { e.preventDefault(); startHold(1); }}
        onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}>
        <Plus className="w-[15px] h-[15px]" strokeWidth={2.6} />
      </button>
    </div>
  );
}

export function CheckButton({ done, onClick, size = 38 }) {
  return (
    <button onPointerDown={onClick} aria-label={done ? "Satz zurücknehmen" : "Satz eintragen"}
      className={`tap press-sm shrink-0 grid place-items-center rounded-[11px]
        transition-colors duration-200 ${done ? "bg-accent text-accentink" : "bg-recess text-ink4"}`}
      style={{ width: size, height: size }}>
      <Check className="w-[17px] h-[17px]" strokeWidth={done ? 3.2 : 2.4} />
    </button>
  );
}

export const Chip = ({ children, active, onClick }) => (
  <button onPointerDown={onClick}
    className={`tap press shrink-0 h-[34px] px-3.5 rounded-full text-[13px] font-semibold
      transition-colors duration-200
      ${active ? "bg-ink text-canvas" : "bg-surface text-ink3 shadow-1"}`}>
    {children}
  </button>
);

export const Tag = ({ children, tone = "neutral" }) => (
  <span className={`inline-flex items-center h-[23px] px-2 rounded-[7px] text-[11px] font-semibold tracking-tight
    ${tone === "accent" ? "bg-accent/12 text-accent" : "bg-recess text-ink3"}`}>
    {children}
  </span>
);

/* ══════════════════════════════════════════════════════════════
   Sheet — Exit schneller als Enter
   ══════════════════════════════════════════════════════════════ */
export function Sheet({ open, onClose, title, children, full }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" onClick={onClose}
      style={{ background: "rgb(var(--scrim) / .5)", backdropFilter: "blur(3px)" }}>
      <div onClick={(e) => e.stopPropagation()}
        className={`sheet-in w-full max-w-2xl bg-canvas rounded-t-3xl overflow-hidden flex flex-col shadow-4
          ${full ? "h-[93vh]" : "max-h-[88vh]"}`}>
        <div className="shrink-0 pt-2.5 pb-1 grid place-items-center">
          <div className="w-9 h-[4px] rounded-full bg-edge" />
        </div>
        {title && <h2 className="shrink-0 t-display text-[22px] px-5 pt-3 pb-4">{title}</h2>}
        <div className="overflow-y-auto flex-1 pb-10">{children}</div>
      </div>
    </div>
  );
}

export function Confirm({ open, onClose, onConfirm, title, body, confirmLabel = "Bestätigen", danger }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-6" onClick={onClose}
      style={{ background: "rgb(var(--scrim) / .58)", backdropFilter: "blur(4px)" }}>
      <div onClick={(e) => e.stopPropagation()}
        className="pop-in w-full max-w-[340px] bg-surface rounded-2xl p-5 shadow-4">
        <h3 className="t-title text-[18px]">{title}</h3>
        <p className="text-ink3 text-[13.5px] mt-2 leading-[1.55]">{body}</p>
        <div className="flex gap-2 mt-5">
          <button onClick={onClose}
            className="tap press flex-1 h-11 rounded-xl bg-recess text-ink text-[14px] font-semibold">Abbrechen</button>
          <button onClick={onConfirm}
            className={`tap press flex-1 h-11 rounded-xl text-[14px] font-bold
              ${danger ? "bg-danger text-white" : "bg-ink text-canvas"}`}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export const Progress = ({ value, className = "" }) => (
  <div className={`h-[3px] bg-edge-soft overflow-hidden ${className}`} style={{ background: "rgb(var(--edge-soft))" }}>
    <div className="h-full bg-accent"
      style={{ width: `${Math.max(0, Math.min(100, value))}%`, transition: "width 420ms var(--ease-out)" }} />
  </div>
);

/* ══════════════════════════════════════════════════════════════
   Sparkline — Trendverlauf über Zeit
   ══════════════════════════════════════════════════════════════ */
export function Sparkline({ points = [], height = 64, showDots = true }) {
  if (points.length < 2) {
    return <div style={{ height }} className="grid place-items-center text-ink4 text-[12px]">
      Zu wenig Daten für einen Verlauf
    </div>;
  }
  const w = 300, h = height, pad = 6;
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = max - min || 1;
  const x = (i) => pad + (i / (points.length - 1)) * (w - pad * 2);
  const y = (v) => h - pad - ((v - min) / span) * (h - pad * 2);

  const d = points.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${d} L${x(points.length - 1).toFixed(1)},${h} L${x(0).toFixed(1)},${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="sparkfill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity=".18" />
          <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#sparkfill)" />
      <path className="spark-line" d={d} fill="none" stroke="rgb(var(--accent))"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        vectorEffect="non-scaling-stroke" />
      {showDots && points.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r="2.5" fill="rgb(var(--accent))"
          opacity={i === points.length - 1 ? 1 : 0} />
      ))}
    </svg>
  );
}

export function Elapsed({ from, className = "" }) {
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, []);
  const s = Math.max(0, Math.floor((Date.now() - from) / 1000));
  const p = (n) => String(n).padStart(2, "0");
  return <span className={`t-num ${className}`}>{p(Math.floor(s / 3600))}:{p(Math.floor(s / 60) % 60)}:{p(s % 60)}</span>;
}

export const fmt = (n) => Math.round(n).toLocaleString("de-DE");
export const shortDate = (t) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "short" });

/* Kategoriezuordnung — der Ton ist ein Marker, keine Fläche */
export const CAT = {
  "r-pull":    "var(--cat-pull)",
  "r-push":    "var(--cat-push)",
  "r-legs":    "var(--cat-legs)",
  "r-posture": "var(--cat-posture)",
  "r-core":    "var(--cat-core)",
};
export const catTone = (id) => CAT[id] || "var(--ink-4)";
