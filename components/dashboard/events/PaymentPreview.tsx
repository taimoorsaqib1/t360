"use client";

import React from "react";
import { eventDateRange, type EventInput, type Ticket } from "@/lib/events";
import { CardBrands } from "./PaymentsTab";

const money = (n: number) => `$${n.toFixed(2)}`;

/* Live "Checkout experience (3/3)" preview: the payment step a registrant
   reaches last. PayPal / Venmo buttons are visual mocks. */
export function PaymentPreview({ form, tickets }: { form: EventInput; tickets: Ticket[] }) {
  const priced = tickets.filter((t) => t.kind === "ticket" && t.price > 0);
  const total = priced.length ? Math.min(...priced.map((t) => t.price)) : 0;

  return (
    <div>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 12px" }}>
        Previewing, Checkout experience (3/3)
      </p>

      <div style={{ background: "#f9fafb", borderRadius: "var(--radius-lg)", padding: 18 }}>
        <div style={{ background: "#fff", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-sm)", padding: 18 }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--gray-900)", margin: "0 0 4px" }}>{form.title.trim() || "Untitled Event"}</h3>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: "0 0 16px" }}>{eventDateRange(form)}</p>

          <CardBrands />

          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--text-muted)", margin: "16px 0 8px" }}>Pay with</p>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" style={{ flex: 1, appearance: "none", border: "none", cursor: "default", background: "#ffc439", color: "#111827", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, padding: "11px", borderRadius: "var(--radius-md)" }}>PayPal</button>
            <button type="button" style={{ flex: 1, appearance: "none", border: "none", cursor: "default", background: "#3d95ce", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, padding: "11px", borderRadius: "var(--radius-md)" }}>Venmo</button>
          </div>

          <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 16, paddingTop: 14, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--gray-800)" }}>Total</span>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)" }}>{total > 0 ? money(total) : "Free"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
