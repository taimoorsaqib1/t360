"use client";

import React from "react";
import type { Ticket } from "@/lib/events";

const money = (n: number) => `$${n.toFixed(2)}`;

/* Live "Checkout experience (1/3)" preview. Registrants pick a ticket (radio
   when the event restricts to one type, otherwise checkboxes) and a quantity;
   the total updates live. It carries its own local selection state so the
   admin can play with it. */
export function CheckoutPreview({ tickets, restrictOneType }: { tickets: Ticket[]; restrictOneType: boolean }) {
  const regs = tickets.filter((t) => t.kind === "ticket" && t.status === "available");
  // Selections keyed by ticket id. Stale ids (deleted tickets) are simply
  // ignored below, since totals and rows only ever iterate `regs`.
  const [sel, setSel] = React.useState<Record<string, number>>({});

  function toggle(id: string, on: boolean) {
    setSel((prev) => {
      if (restrictOneType) return on ? { [id]: 1 } : {};
      const next = { ...prev };
      if (on) next[id] = next[id] || 1; else delete next[id];
      return next;
    });
  }
  function step(id: string, delta: number) {
    const t = regs.find((x) => x.id === id);
    const max = t?.limitPerOrder && t.limitPerOrder > 0 ? t.limitPerOrder : Infinity;
    setSel((prev) => {
      const q = Math.min(max, Math.max(1, (prev[id] || 1) + delta));
      return { ...prev, [id]: q };
    });
  }

  const total = regs.reduce((sum, t) => sum + (sel[t.id] ? t.price * sel[t.id] : 0), 0);

  return (
    <div>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 12px" }}>
        Previewing, Checkout experience (1/3)
      </p>

      <div style={{ background: "#f9fafb", borderRadius: "var(--radius-lg)", padding: 18 }}>
        <div style={{ background: "#fff", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-sm)", padding: 18 }}>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, letterSpacing: ".05em", color: "var(--text-muted)", margin: "0 0 14px" }}>REGISTRATIONS</p>

          {regs.length === 0 ? (
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", textAlign: "center", padding: "26px 0" }}>
              Add a ticket to preview the checkout experience
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {regs.map((t) => {
                const on = !!sel[t.id];
                const left = t.displayRemaining !== false && !t.unlimited && t.quantity != null ? Math.max(0, t.quantity - (t.quantitySold || 0)) : null;
                return (
                  <div key={t.id} style={{ border: `1.5px solid ${on ? "var(--t360-blue)" : "var(--border-subtle)"}`, borderRadius: "var(--radius-md)", padding: "12px 14px" }}>
                    <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer" }}>
                      <input
                        type={restrictOneType ? "radio" : "checkbox"}
                        name="reg"
                        checked={on}
                        onChange={(e) => toggle(t.id, e.target.checked)}
                        style={{ marginTop: 3, width: 16, height: 16, accentColor: "var(--t360-blue)" }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, color: "var(--gray-900)" }}>{t.name || "Untitled ticket"}</span>
                          {left != null && (
                            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, background: "#fff3e6", color: "#9a3412", padding: "2px 8px", borderRadius: "var(--radius-pill)" }}>{left} left</span>
                          )}
                          {t.isBundle && (
                            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, background: "var(--blue-50)", color: "var(--t360-blue)", padding: "2px 8px", borderRadius: "var(--radius-pill)" }}>Bundle</span>
                          )}
                        </div>
                        <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)", marginTop: 2 }}>Price, {money(t.price)}</div>
                        {t.description && <div style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", marginTop: 4, lineHeight: 1.45 }}>{t.description}</div>}

                        {/* Quantity stepper (enabled once selected) */}
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, opacity: on ? 1 : 0.4, pointerEvents: on ? "auto" : "none" }}>
                          <StepBtn onClick={() => step(t.id, -1)}>−</StepBtn>
                          <span style={{ minWidth: 22, textAlign: "center", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14 }}>{sel[t.id] || 1}</span>
                          <StepBtn onClick={() => step(t.id, 1)}>+</StepBtn>
                        </div>
                      </div>
                    </label>
                  </div>
                );
              })}
            </div>
          )}

          {/* Total + Continue */}
          <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 16, paddingTop: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--gray-800)" }}>
                Total <i className="fa-solid fa-chevron-down" style={{ fontSize: 10, color: "var(--text-muted)" }} />
              </span>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)" }}>{money(total)}</span>
            </div>
            <button type="button" style={{ width: "100%", marginTop: 12, appearance: "none", border: "none", cursor: "default", background: "#111827", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, padding: "12px", borderRadius: "var(--radius-md)" }}>
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} style={{ width: 28, height: 28, borderRadius: 7, border: "1.5px solid var(--border-default)", background: "#fff", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--gray-800)", display: "grid", placeItems: "center" }}>
      {children}
    </button>
  );
}
