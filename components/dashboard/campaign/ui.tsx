"use client";

import React from "react";

/* Shared building blocks for the campaign wizard. */

export function Field({ label, help, error, children, htmlFor }: { label: string; help?: string; error?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label htmlFor={htmlFor} style={{ display: "block", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--gray-900)", marginBottom: 6 }}>
        {label}
      </label>
      {children}
      {help && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: "5px 0 0" }}>{help}</p>}
      {error && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "#b3261e", margin: "5px 0 0" }}>{error}</p>}
    </div>
  );
}

export const inputStyle: React.CSSProperties = {
  width: "100%",
  fontFamily: "var(--font-body)",
  fontSize: 15,
  color: "var(--gray-900)",
  padding: "11px 14px",
  borderRadius: "var(--radius-md)",
  border: "1.5px solid var(--border-default)",
  outline: "none",
  background: "#fff",
};

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [focus, setFocus] = React.useState(false);
  return (
    <input
      {...props}
      onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
      onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
      style={{ ...inputStyle, borderColor: focus ? "var(--t360-blue)" : "var(--border-default)", ...(props.style || {}) }}
    />
  );
}

export function SelectorCard({ active, onClick, icon, title, desc, badge }: { active: boolean; onClick: () => void; icon: string; title: string; desc: string; badge?: string }) {
  const [hover, setHover] = React.useState(false);
  const on = active;
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        textAlign: "left", cursor: "pointer", flex: 1, minWidth: 220,
        background: on ? "var(--blue-50)" : "#fff",
        border: `2px solid ${on ? "var(--t360-blue)" : hover ? "var(--blue-100)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-lg)", padding: "16px 18px",
        transition: "border-color var(--dur-fast), background var(--dur-fast)",
        position: "relative",
      }}
    >
      {badge && (
        <span style={{ position: "absolute", top: 12, right: 12, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10, textTransform: "uppercase", letterSpacing: ".03em", background: "var(--t360-orange)", color: "#fff", borderRadius: 999, padding: "2px 8px" }}>{badge}</span>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <span style={{ display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: 8, background: on ? "var(--t360-blue)" : "var(--gray-100)", color: on ? "#fff" : "var(--t360-blue)" }}>
          <i className={icon} />
        </span>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--gray-900)" }}>{title}</span>
      </div>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 13, lineHeight: 1.5, color: "var(--text-muted)", margin: 0 }}>{desc}</p>
    </button>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      style={{
        width: 44, height: 25, borderRadius: 999, border: "none", cursor: "pointer", position: "relative",
        background: on ? "var(--t360-teal)" : "var(--gray-300, #cbd2dc)", transition: "background var(--dur-fast)", flex: "none",
      }}
    >
      <span style={{ position: "absolute", top: 3, left: on ? 22 : 3, width: 19, height: 19, borderRadius: "50%", background: "#fff", transition: "left var(--dur-fast)", boxShadow: "0 1px 3px rgba(0,0,0,.25)" }} />
    </button>
  );
}

/* Brand colors are shared to every ColorField via context so swatches show up
   without prop-drilling through the whole builder tree. */
export const BrandSwatchContext = React.createContext<string[]>([]);

function normalizeHex(v: string): string {
  const s = (v || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  if (/^#[0-9a-fA-F]{3}$/.test(s)) return "#" + s.slice(1).split("").map((c) => c + c).join("");
  if (/^#[0-9a-fA-F]{8}$/.test(s)) return s.slice(0, 7); // strip alpha for the native picker
  return "#000000";
}

/* Color control: a native swatch picker plus a text box for typing a hex code
   manually (#0000, #2554A5, …), and quick brand swatches when available. */
export function ColorField({ value, onChange, swatches }: { value?: string; onChange: (v: string) => void; swatches?: string[] }) {
  const brand = React.useContext(BrandSwatchContext);
  const presets = Array.from(new Set([...(swatches || []), ...brand])).filter(Boolean);
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <input type="color" value={normalizeHex(value || "")} onChange={(e) => onChange(e.target.value)} style={{ width: 34, height: 30, border: "1.5px solid var(--border-default)", borderRadius: 7, background: "#fff", cursor: "pointer", padding: 2, flex: "none" }} />
      <input value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder="#0000" spellCheck={false} style={{ width: 92, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12.5, padding: "7px 9px", borderRadius: 7, border: "1.5px solid var(--border-default)", outline: "none", textTransform: "lowercase" }} />
      {presets.length > 0 && (
        <span style={{ display: "inline-flex", gap: 4 }}>
          {presets.slice(0, 6).map((c) => (
            <button key={c} type="button" title={c} onClick={() => onChange(c)} style={{ width: 20, height: 20, borderRadius: 5, border: "1.5px solid var(--border-subtle)", background: c, cursor: "pointer", padding: 0 }} />
          ))}
        </span>
      )}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, margin: "0 0 14px" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--gray-900)", margin: 0 }}>{children}</h2>
      {action}
    </div>
  );
}
