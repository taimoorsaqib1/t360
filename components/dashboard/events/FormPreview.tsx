"use client";

import React from "react";
import { eventDateRange, type FormField, type Ticket, type EventRecord } from "@/lib/events";
import { inputStyle } from "./ui";

const money = (n: number) => `$${n.toFixed(2)}`;
const fieldLabelStyle: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13, color: "var(--gray-800)", display: "block", marginBottom: 6 };
const reqNote: React.CSSProperties = { color: "var(--text-muted)", fontWeight: 500, fontSize: 12 };
// Choice-style fields get a divider after them to separate the question blocks.
const CHOICE = new Set(["yes_no", "multiple_choice", "checkboxes", "agreement"]);
const rowDivider: React.CSSProperties = { border: "none", borderTop: "1px solid var(--border-subtle)", margin: 0 };

/* Live "Checkout experience (2/3)" preview: the registration form as a
   registrant sees it, with an order summary. Inputs are mock (non-persisting). */
export function FormPreview({
  fields, tickets, event, marketingOptIn, optInLabel,
}: {
  fields: FormField[]; tickets: Ticket[]; event: EventRecord | null;
  marketingOptIn: boolean; optInLabel: string;
}) {
  const regTickets = tickets.filter((t) => t.kind === "ticket" && t.status === "available");

  return (
    <div>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 12px", textAlign: "center" }}>
        Previewing, Checkout experience (2/3)
      </p>

      <div style={{ background: "#e9ebef", borderRadius: "var(--radius-lg)", padding: 14 }}>
        <div style={{ background: "#fff", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-sm)", padding: 18 }}>
          {/* Top bar */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <i className="fa-solid fa-arrow-left" style={{ color: "var(--gray-800)", fontSize: 14 }} />
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, background: "var(--gray-100)", color: "var(--gray-800)", padding: "4px 11px", borderRadius: 6 }}>Time remaining, 25 min</span>
          </div>

          {/* Event image + title + date */}
          {event?.imageUrl && (
            <div style={{ width: "100%", borderRadius: 8, overflow: "hidden", marginBottom: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={event.imageUrl} alt="" style={{ width: "100%", display: "block" }} />
            </div>
          )}
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--gray-900)", margin: "0 0 4px", lineHeight: 1.25 }}>{event?.title || "Untitled Event"}</h3>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: "0 0 14px" }}>{event ? eventDateRange(event) : ""}</p>

          <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 14 }}>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, letterSpacing: ".05em", color: "var(--text-muted)", margin: "0 0 12px" }}>CONTACT INFORMATION</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
              <div><label style={fieldLabelStyle}>First name <span style={reqNote}>(Required)</span></label><input placeholder="First name" style={inputStyle} readOnly /></div>
              <div><label style={fieldLabelStyle}>Last name <span style={reqNote}>(Required)</span></label><input placeholder="Last name" style={inputStyle} readOnly /></div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={fieldLabelStyle}>Email address <span style={reqNote}>(Required)</span></label>
              <input placeholder="you@example.com" style={inputStyle} readOnly />
              <p style={{ fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--text-muted)", margin: "5px 0 0" }}>This will be used for your confirmation email.</p>
            </div>

            {/* Marketing opt-in — sits directly under the email, before any custom fields */}
            {marketingOptIn && (
              <>
                <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "default", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--gray-800)", marginBottom: 12 }}>
                  <input type="checkbox" style={{ marginTop: 2, width: 16, height: 16, accentColor: "var(--t360-blue)" }} readOnly />
                  {optInLabel || "I would like to receive your marketing emails."}
                </label>
                <hr style={{ ...rowDivider, marginBottom: 14 }} />
              </>
            )}

            {/* Custom fields */}
            {fields.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 14 }}>
                {fields.map((f) => (
                  <React.Fragment key={f.id}>
                    <PreviewField f={f} />
                    {CHOICE.has(f.fieldType) && <hr style={rowDivider} />}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          {/* Order summary */}
          <div style={{ marginTop: 16, background: "var(--gray-50)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", padding: 16 }}>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--gray-900)", margin: "0 0 12px" }}>Order summary</p>
            {regTickets.length === 0 ? (
              <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: 0 }}>Add tickets to see them here.</p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {regTickets.map((t) => (
                  <div key={t.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--gray-800)" }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name} (0)</span>
                    <span style={{ flex: "none" }}>{money(0)}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border-subtle)", marginTop: 12, paddingTop: 10, fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--gray-800)" }}>
              <span>Subtotal</span><span>{money(0)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, color: "var(--gray-900)" }}>
              <span>Total</span><span>{money(0)}</span>
            </div>
            <button type="button" style={{ width: "100%", marginTop: 12, appearance: "none", border: "none", cursor: "default", background: "#111827", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "11px", borderRadius: "var(--radius-md)" }}>
              Complete order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewField({ f }: { f: FormField }) {
  const star = f.required ? <span style={reqNote}> (Required)</span> : null;

  if (f.fieldType === "section_header") {
    return <h4 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, color: "var(--gray-900)", margin: "4px 0 0" }}>{f.label || "Section header"}</h4>;
  }
  if (f.fieldType === "section_divider") {
    return <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)", margin: "2px 0" }} />;
  }
  if (f.fieldType === "static_text") {
    return <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>{f.label}</p>;
  }
  if (f.fieldType === "agreement") {
    return (
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--gray-800)" }}>
        <input type="checkbox" style={{ marginTop: 2, width: 16, height: 16, accentColor: "var(--t360-blue)" }} readOnly />
        <span>{f.label}{star}</span>
      </label>
    );
  }

  return (
    <div>
      <label style={fieldLabelStyle}>{f.label}{star}</label>
      {f.fieldType === "text" && <input style={inputStyle} readOnly />}
      {f.fieldType === "long_text" && <textarea rows={3} style={{ ...inputStyle, resize: "vertical" }} readOnly />}
      {f.fieldType === "yes_no" && (
        <div style={{ display: "flex", gap: 18 }}>
          {["Yes", "No"].map((o) => (
            <label key={o} style={{ display: "flex", alignItems: "center", gap: 7, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)" }}>
              <input type="radio" name={f.id} style={{ width: 15, height: 15, accentColor: "var(--t360-blue)" }} readOnly /> {o}
            </label>
          ))}
        </div>
      )}
      {f.fieldType === "multiple_choice" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {f.options.map((o, i) => (
            <label key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)" }}>
              <input type="radio" name={f.id} style={{ width: 15, height: 15, accentColor: "var(--t360-blue)" }} readOnly /> {o}
            </label>
          ))}
        </div>
      )}
      {f.fieldType === "checkboxes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {f.options.map((o, i) => (
            <label key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)" }}>
              <input type="checkbox" style={{ width: 15, height: 15, accentColor: "var(--t360-blue)" }} readOnly /> {o}
            </label>
          ))}
        </div>
      )}
      {f.fieldType === "dropdown" && (
        <select style={{ ...inputStyle, cursor: "pointer" }} defaultValue="">
          <option value="">Select an option</option>
          {f.options.map((o, i) => <option key={i} value={o}>{o}</option>)}
        </select>
      )}
    </div>
  );
}
