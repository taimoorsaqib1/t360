"use client";

import React from "react";

/* Small styled building blocks for the event wizard form. They follow the
   dashboard's inline-style design system (CSS custom properties), not Tailwind,
   so they match the rest of the app. */

const labelStyle: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 600,
  fontSize: 13.5,
  color: "var(--gray-800)",
};
const helpStyle: React.CSSProperties = {
  fontFamily: "var(--font-body)",
  fontSize: 12.5,
  color: "var(--text-muted)",
  margin: "5px 0 0",
  lineHeight: 1.45,
};
export const inputStyle: React.CSSProperties = {
  width: "100%",
  fontFamily: "var(--font-body)",
  fontSize: 14.5,
  color: "var(--gray-900)",
  padding: "10px 13px",
  borderRadius: "var(--radius-md)",
  border: "1.5px solid var(--border-default)",
  outline: "none",
  background: "#fff",
};

/* ── Two-column body: scrollable content (left) + sticky preview (right) ── */
export function TwoCol({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 28, alignItems: "flex-start", flexWrap: "wrap", paddingTop: 22 }}>
      <div style={{ flex: "1 1 640px", minWidth: 0, maxWidth: 720 }}>{left}</div>
      <aside style={{ flex: "1 1 320px", maxWidth: 400, position: "sticky", top: 16, width: "100%" }}>{right}</aside>
    </div>
  );
}

/* ── Collapsible section ── */
export function Section({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <section style={{ border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", background: "#fff", marginBottom: 16 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "16px 20px", background: open ? "var(--gray-50)" : "#fff", border: "none", cursor: "pointer",
          fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--gray-900)", textAlign: "left",
          borderRadius: open ? "var(--radius-lg) var(--radius-lg) 0 0" : "var(--radius-lg)",
        }}
      >
        {title}
        <i className={`fa-solid fa-chevron-${open ? "up" : "down"}`} style={{ fontSize: 13, color: "var(--text-muted)" }} />
      </button>
      {open && <div style={{ padding: "18px 20px 22px", display: "flex", flexDirection: "column", gap: 18 }}>{children}</div>}
    </section>
  );
}

/* ── Field wrapper: label (+ required star), control, help + counter ── */
export function Field({ label, required, help, counter, children }: { label: string; required?: boolean; help?: string; counter?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
        <label style={labelStyle}>
          {label}
          {required && <span style={{ color: "var(--t360-orange)", marginLeft: 4 }}>*</span>}
        </label>
        {counter && <span style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)" }}>{counter}</span>}
      </div>
      {children}
      {help && <p style={helpStyle}>{help}</p>}
    </div>
  );
}

/* ── Text input ── */
export function TextInput({ value, onChange, maxLength, type = "text", placeholder }: { value: string; onChange: (v: string) => void; maxLength?: number; type?: string; placeholder?: string }) {
  return (
    <input
      type={type}
      value={value}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      style={inputStyle}
    />
  );
}

/* ── Textarea ── */
export function TextArea({ value, onChange, maxLength, rows = 4, placeholder }: { value: string; onChange: (v: string) => void; maxLength?: number; rows?: number; placeholder?: string }) {
  return (
    <textarea
      value={value}
      maxLength={maxLength}
      rows={rows}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }}
    />
  );
}

/* ── Select ── */
export function SelectInput({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

/* ── Single-select pill group (Location type) ── */
export function PillGroup({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            style={{
              appearance: "none", cursor: "pointer",
              border: `1.5px solid ${on ? "var(--t360-blue)" : "var(--border-default)"}`,
              background: on ? "var(--t360-blue)" : "#fff",
              color: on ? "#fff" : "var(--gray-800)",
              fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5,
              padding: "9px 18px", borderRadius: "var(--radius-pill)",
              transition: "background var(--dur-fast), color var(--dur-fast), border-color var(--dur-fast)",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Checkbox row ── */
export function CheckRow({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-800)" }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ width: 17, height: 17, accentColor: "var(--t360-blue)" }} />
      {label}
    </label>
  );
}

/* ── Number input ── */
export function NumberInput({ value, onChange, min, max, placeholder, prefix }: { value: number | null; onChange: (v: number | null) => void; min?: number; max?: number; placeholder?: string; prefix?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", border: "1.5px solid var(--border-default)", borderRadius: "var(--radius-md)", background: "#fff", overflow: "hidden" }}>
      {prefix && <span style={{ padding: "0 0 0 13px", fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--text-muted)" }}>{prefix}</span>}
      <input
        type="number"
        value={value ?? ""}
        min={min}
        max={max}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        style={{ ...inputStyle, border: "none", borderRadius: 0, paddingLeft: prefix ? 6 : 13 }}
      />
    </div>
  );
}

/* ── Radio group (row of options) ── */
export function RadioGroup({ value, onChange, options, name }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; name: string }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
      {options.map((o) => (
        <label key={o.value} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-800)" }}>
          <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} style={{ width: 16, height: 16, accentColor: "var(--t360-blue)" }} />
          {o.label}
        </label>
      ))}
    </div>
  );
}

/* ── Info tooltip (i) icon with a hover bubble ── */
export function InfoTip({ text }: { text: string }) {
  const [show, setShow] = React.useState(false);
  return (
    <span style={{ position: "relative", display: "inline-flex" }} onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      <i className="fa-solid fa-circle-info" style={{ fontSize: 12.5, color: "var(--text-muted)", cursor: "help" }} />
      {show && (
        <span style={{ position: "absolute", bottom: "140%", left: "50%", transform: "translateX(-50%)", zIndex: 30, width: 210, background: "var(--gray-900)", color: "#fff", fontFamily: "var(--font-body)", fontSize: 12, lineHeight: 1.4, padding: "8px 10px", borderRadius: 8, boxShadow: "var(--shadow-md)", textAlign: "center" }}>
          {text}
        </span>
      )}
    </span>
  );
}

/* ── Modal shell (centered dialog + dark overlay) ── */
export function Modal({ title, onClose, children, footer, width = 520 }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(17,24,39,.55)", display: "grid", placeItems: "center", padding: 20, overflowY: "auto" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: width, background: "#fff", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-lg)", maxHeight: "calc(100vh - 40px)", display: "flex", flexDirection: "column" }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 22px", borderBottom: "1px solid var(--border-subtle)" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--gray-900)", margin: 0 }}>{title}</h2>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", fontSize: 17, color: "var(--text-muted)" }}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div style={{ padding: "20px 22px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 18 }}>{children}</div>
        {footer && <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, padding: "16px 22px", borderTop: "1px solid var(--border-subtle)" }}>{footer}</div>}
      </div>
    </div>
  );
}

/* ── Buttons for modals / toolbars ── */
export function BtnPrimary({ children, onClick, disabled, type = "button" }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; type?: "button" | "submit" }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ appearance: "none", border: "none", cursor: disabled ? "default" : "pointer", background: "var(--t360-blue)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "10px 20px", borderRadius: "var(--radius-pill)", opacity: disabled ? 0.5 : 1 }}>
      {children}
    </button>
  );
}
export function BtnGhost({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} style={{ appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)", color: "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "10px 18px", borderRadius: "var(--radius-pill)" }}>
      {children}
    </button>
  );
}

/* ── Status pill (Available / Unavailable) ── */
export function StatusPill({ status }: { status: string }) {
  const on = status === "available";
  return (
    <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, padding: "3px 10px", borderRadius: "var(--radius-pill)", background: on ? "#e6f6ef" : "var(--gray-800)", color: on ? "#1a7f52" : "#fff", textTransform: "capitalize" }}>
      {on ? "Available" : "Unavailable"}
    </span>
  );
}

/* ── Toast (success / error notice) ── */
export function Toast({ tone = "success", children, onClose }: { tone?: "success" | "error"; children: React.ReactNode; onClose: () => void }) {
  const ok = tone === "success";
  return (
    <div
      style={{
        position: "fixed", bottom: 24, right: 24, zIndex: 1000, maxWidth: 380,
        display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 16px",
        borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)",
        background: ok ? "#e6f6ef" : "#fdecea", border: `1px solid ${ok ? "#bfe3d1" : "#f5c2c0"}`,
        color: ok ? "#1a7f52" : "#b3261e", fontFamily: "var(--font-body)", fontSize: 13.5,
      }}
    >
      <i className={`fa-solid ${ok ? "fa-circle-check" : "fa-circle-exclamation"}`} style={{ fontSize: 16, marginTop: 1 }} />
      <div style={{ flex: 1 }}>{children}</div>
      <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", fontSize: 14 }} aria-label="Dismiss">
        <i className="fa-solid fa-xmark" />
      </button>
    </div>
  );
}
