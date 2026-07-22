"use client";

import React from "react";
import Link from "next/link";
import {
  getEventBySlug, listTickets, listFormFields, listPromoCodes, createRegistration, eventDateRange,
  type EventRecord, type Ticket, type FormField, type PromoCode,
} from "@/lib/events";
import { createSubscriber } from "@/lib/db";

const money = (n: number) => `$${n.toFixed(2)}`;
const inputStyle: React.CSSProperties = {
  width: "100%", fontFamily: "var(--font-body)", fontSize: 15, color: "var(--gray-900)",
  padding: "11px 14px", borderRadius: "var(--radius-md)", border: "1.5px solid var(--border-default)", outline: "none", background: "#fff",
};
const labelStyle: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13.5, color: "var(--gray-800)", display: "block", marginBottom: 6 };

type Answer = string | string[];

export function RegisterFlow({ slug }: { slug: string }) {
  const [event, setEvent] = React.useState<EventRecord | null | undefined>(undefined);
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [fields, setFields] = React.useState<FormField[]>([]);
  const [promos, setPromos] = React.useState<PromoCode[]>([]);

  const [step, setStep] = React.useState(1);
  const [sel, setSel] = React.useState<Record<string, number>>({});
  const [promoInput, setPromoInput] = React.useState("");
  const [promo, setPromo] = React.useState<PromoCode | null>(null);
  const [promoErr, setPromoErr] = React.useState("");
  const [reg, setReg] = React.useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [answers, setAnswers] = React.useState<Record<string, Answer>>({});
  const [optIn, setOptIn] = React.useState(false);
  const [card, setCard] = React.useState({ number: "", exp: "", cvc: "" });
  const [payErr, setPayErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");

  React.useEffect(() => {
    getEventBySlug(slug)
      .then(async (e) => {
        setEvent(e);
        if (e) {
          setTickets(await listTickets(e.id).catch(() => []));
          setFields(await listFormFields(e.id).catch(() => []));
          setPromos(await listPromoCodes(e.id).catch(() => []));
        }
      })
      .catch(() => setEvent(null));
  }, [slug]);

  if (event === undefined) return <Center>Loading...</Center>;
  if (!event || event.status !== "active") {
    return <Center><strong style={{ display: "block", fontSize: 22, marginBottom: 8 }}>Registration not available</strong>This event may not be published yet.</Center>;
  }
  if (event.acceptingRegistrations === false) {
    return <Center><strong style={{ display: "block", fontSize: 22, marginBottom: 8 }}>Registration is closed</strong>This event is no longer accepting new registrations.</Center>;
  }

  const regTickets = tickets.filter((t) => t.kind === "ticket" && t.status === "available");
  const selectedTickets = regTickets.filter((t) => sel[t.id]);
  const restrict = event.restrictOneType ?? true;

  const subtotal = selectedTickets.reduce((s, t) => s + t.price * (sel[t.id] || 0), 0);
  const discount = computeDiscount(promo, subtotal, sel);
  const fee = event.feeMode === "add" ? (event.platformFee ?? 0) : 0;
  const total = Math.max(0, subtotal - discount) + fee;

  // ── Selection ──
  function toggle(id: string, on: boolean) {
    setSel((prev) => {
      if (restrict) return on ? { [id]: 1 } : {};
      const next = { ...prev };
      if (on) next[id] = next[id] || 1; else delete next[id];
      return next;
    });
  }
  const stepQty = (id: string, d: number) => setSel((p) => ({ ...p, [id]: Math.max(1, (p[id] || 1) + d) }));

  function applyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const found = promos.find((p) => p.code.toUpperCase() === code && p.status === "available");
    if (!found) { setPromo(null); setPromoErr("That code isn't valid."); return; }
    setPromo(found); setPromoErr("");
  }

  // ── Validation per step ──
  function validateForm(): string {
    if (!reg.firstName.trim() || !reg.lastName.trim() || !reg.email.trim()) return "Please fill in your name and email.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(reg.email.trim())) return "Please enter a valid email address.";
    for (const f of fields) {
      if (!f.required) continue;
      const a = answers[f.id];
      if (f.fieldType === "agreement") { if (a !== "yes") return `Please accept, ${f.label}`; continue; }
      if (["section_header", "section_divider", "static_text"].includes(f.fieldType)) continue;
      if (f.fieldType === "checkboxes") { if (!Array.isArray(a) || a.length === 0) return `Please answer, ${f.label}`; continue; }
      if (!a || (typeof a === "string" && !a.trim())) return `Please answer, ${f.label}`;
    }
    return "";
  }

  async function submit() {
    if (!event) return;
    setBusy(true);
    setErr("");
    try {
      const paid = total > 0;
      // Allocate the order's after-discount amount across the selected lines.
      const afterDiscount = Math.max(0, subtotal - discount);
      await Promise.all(selectedTickets.map((t) => {
        const line = t.price * (sel[t.id] || 0);
        const amount = subtotal > 0 ? Math.round((line / subtotal) * afterDiscount * 100) / 100 : 0;
        return createRegistration({
          eventId: event.id,
          ticketId: t.id,
          firstName: reg.firstName.trim(),
          lastName: reg.lastName.trim(),
          email: reg.email.trim(),
          phone: reg.phone.trim() || undefined,
          customAnswers: answers,
          amountPaid: amount + (event.feeMode === "add" ? (event.platformFee ?? 0) / selectedTickets.length : 0),
          promoCodeUsed: promo?.code ?? null,
          paymentStatus: paid ? "paid" : "free",
          paymentMethod: paid ? "mock" : null,
        });
      }));

      // Transactional confirmation email (no-op until SMTP is configured).
      fetch("/api/events/confirm-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          firstName: reg.firstName.trim(),
          lastName: reg.lastName.trim(),
          email: reg.email.trim(),
          ticket: selectedTickets.map((t) => t.name).join(", "),
          amount: total > 0 ? money(total) : "Free",
        }),
      }).catch(() => {});

      // Marketing opt-in: file the registrant as a subscriber (public create).
      if (event.marketingOptIn && optIn) {
        await createSubscriber({
          firstName: reg.firstName.trim(),
          lastName: reg.lastName.trim(),
          name: `${reg.firstName} ${reg.lastName}`.trim(),
          email: reg.email.trim(),
          languageCombination: "",
          source: "Event",
          status: "subscribed",
          lists: event.optInListId ? [event.optInListId] : [],
        }).catch(() => {});
      }

      setStep(4);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not complete your registration.");
    } finally {
      setBusy(false);
    }
  }

  // Sandbox card processing. No real gateway: 4242... approves, 4000...0002
  // declines, and we simulate a short "processing" delay before completing.
  // TODO: Replace with real Stripe PaymentIntent confirmation in production.
  async function pay() {
    setPayErr("");
    if (total > 0) {
      const digits = card.number.replace(/\D/g, "");
      if (digits.length < 15) { setPayErr("Enter a test card number. Try 4242 4242 4242 4242."); return; }
      if (!card.exp.trim() || card.cvc.replace(/\D/g, "").length < 3) { setPayErr("Enter the test card's expiry and CVC (any future date and 3 digits)."); return; }
      setBusy(true);
      await new Promise((r) => setTimeout(r, 1300)); // simulate the gateway
      if (digits === "4000000000000002") { setBusy(false); setPayErr("Your card was declined (test decline card). Use 4242 4242 4242 4242 to approve."); return; }
    }
    await submit();
  }

  return (
    <div style={{ background: "var(--gray-50)", minHeight: "100vh", padding: "32px 20px 80px" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <Link href={`/events/${event.slug}`} style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--t360-blue)", textDecoration: "none" }}>
          <i className="fa-solid fa-arrow-left" style={{ marginRight: 7, fontSize: 12 }} />Back to event
        </Link>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, color: "var(--gray-900)", margin: "12px 0 2px" }}>{event.title}</h1>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "0 0 20px" }}>{eventDateRange(event)}</p>

        {step < 4 && <Stepper step={step} />}

        <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)", padding: 24, marginTop: 16 }}>
          {/* Step 1 — tickets */}
          {step === 1 && (
            <>
              <SectionLabel>Registrations</SectionLabel>
              {regTickets.length === 0 ? (
                <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>No tickets are available for this event yet.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {regTickets.map((t) => {
                    const on = !!sel[t.id];
                    return (
                      <div key={t.id} style={{ border: `1.5px solid ${on ? "var(--t360-blue)" : "var(--border-subtle)"}`, borderRadius: "var(--radius-md)", padding: "14px 16px" }}>
                        <label style={{ display: "flex", gap: 11, alignItems: "flex-start", cursor: "pointer" }}>
                          <input type={restrict ? "radio" : "checkbox"} name="reg" checked={on} onChange={(e) => toggle(t.id, e.target.checked)} style={{ marginTop: 3, width: 17, height: 17, accentColor: "var(--t360-blue)" }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                              <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15.5, color: "var(--gray-900)" }}>{t.name}{t.isBundle ? " (Bundle)" : ""}</span>
                              <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--gray-900)" }}>{t.price > 0 ? money(t.price) : "Free"}</span>
                            </div>
                            {t.description && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "4px 0 0" }}>{t.description}</p>}
                            {on && (
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
                                <Step onClick={() => stepQty(t.id, -1)}>−</Step>
                                <span style={{ minWidth: 22, textAlign: "center", fontFamily: "var(--font-display)", fontWeight: 700 }}>{sel[t.id] || 1}</span>
                                <Step onClick={() => stepQty(t.id, 1)}>+</Step>
                              </div>
                            )}
                          </div>
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Promo code */}
              <div style={{ marginTop: 18 }}>
                <label style={labelStyle}>Promo code</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())} placeholder="Enter a code" style={{ ...inputStyle, flex: 1 }} />
                  <button type="button" onClick={applyPromo} style={ghostBtn}>Apply</button>
                </div>
                {promo && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "#1a7f52", margin: "6px 0 0" }}>Applied {promo.code}, {promo.discountType === "percent" ? `${promo.discountValue}% off` : `${money(promo.discountValue)} off`}.</p>}
                {promoErr && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "#b3261e", margin: "6px 0 0" }}>{promoErr}</p>}
              </div>

              <TotalRow subtotal={subtotal} discount={discount} fee={fee} total={total} />
              <Nav
                right={<button type="button" disabled={selectedTickets.length === 0} onClick={() => setStep(2)} style={{ ...primaryBtn, opacity: selectedTickets.length ? 1 : 0.5, cursor: selectedTickets.length ? "pointer" : "not-allowed" }}>Continue</button>}
              />
            </>
          )}

          {/* Step 2 — form */}
          {step === 2 && (
            <>
              <SectionLabel>Your details</SectionLabel>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div><label style={labelStyle}>First name *</label><input value={reg.firstName} onChange={(e) => setReg({ ...reg, firstName: e.target.value })} style={inputStyle} /></div>
                <div><label style={labelStyle}>Last name *</label><input value={reg.lastName} onChange={(e) => setReg({ ...reg, lastName: e.target.value })} style={inputStyle} /></div>
              </div>
              <div style={{ marginTop: 12 }}><label style={labelStyle}>Email address *</label><input type="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} style={inputStyle} /></div>
              <div style={{ marginTop: 12 }}><label style={labelStyle}>Phone number</label><input value={reg.phone} onChange={(e) => setReg({ ...reg, phone: e.target.value })} style={inputStyle} /></div>

              {/* Marketing opt-in — sits under the contact fields, before custom fields */}
              {event.marketingOptIn && (
                <>
                  <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 16, cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--gray-800)" }}>
                    <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} style={{ marginTop: 2, width: 16, height: 16, accentColor: "var(--t360-blue)" }} />
                    {event.optInLabel || "I would like to receive your marketing emails."}
                  </label>
                  <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)", margin: "16px 0 0" }} />
                </>
              )}

              {fields.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 18 }}>
                  {fields.map((f) => (
                    <React.Fragment key={f.id}>
                      <FieldInput f={f} value={answers[f.id]} onChange={(v) => setAnswers((p) => ({ ...p, [f.id]: v }))} />
                      {["yes_no", "multiple_choice", "checkboxes", "agreement"].includes(f.fieldType) && <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)", margin: 0 }} />}
                    </React.Fragment>
                  ))}
                </div>
              )}

              {err && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "#b3261e", margin: "14px 0 0" }}>{err}</p>}
              <Nav
                left={<button type="button" onClick={() => setStep(1)} style={ghostBtn}>Back</button>}
                right={<button type="button" onClick={() => { const v = validateForm(); if (v) { setErr(v); } else { setErr(""); setStep(3); } }} style={primaryBtn}>Continue</button>}
              />
            </>
          )}

          {/* Step 3 — payment (mock) */}
          {step === 3 && (
            <>
              <SectionLabel>Payment</SectionLabel>
              <TotalRow subtotal={subtotal} discount={discount} fee={fee} total={total} />
              {total > 0 ? (
                <div style={{ marginTop: 16 }}>
                  {/* Sandbox banner */}
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start", background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: "var(--radius-md)", padding: "11px 13px", marginBottom: 14 }}>
                    <i className="fa-solid fa-flask" style={{ color: "#9a3412", fontSize: 14, marginTop: 2 }} />
                    <div style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "#9a3412", lineHeight: 1.5 }}>
                      <strong>Sandbox mode.</strong> No real charge. Approve with <strong>4242 4242 4242 4242</strong>, decline with <strong>4000 0000 0000 0002</strong> (any future expiry and any 3-digit CVC).
                      <button type="button" onClick={() => setCard({ number: "4242 4242 4242 4242", exp: "12 / 34", cvc: "123" })} style={{ display: "block", marginTop: 5, background: "none", border: "none", padding: 0, color: "#9a3412", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, textDecoration: "underline", cursor: "pointer" }}>Autofill test card</button>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                    {["Visa", "Mastercard", "Amex", "Discover"].map((c) => (
                      <span key={c} style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, color: "var(--gray-800)", background: "var(--gray-100)", border: "1px solid var(--border-subtle)", padding: "5px 11px", borderRadius: 6 }}>{c}</span>
                    ))}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <input placeholder="Card number" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} inputMode="numeric" style={inputStyle} />
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      <input placeholder="MM / YY" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} style={inputStyle} />
                      <input placeholder="CVC" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value })} inputMode="numeric" style={inputStyle} />
                    </div>
                  </div>
                  {payErr && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "#b3261e", margin: "12px 0 0" }}>{payErr}</p>}
                </div>
              ) : (
                <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-800)", marginTop: 12 }}>This registration is free. No payment needed.</p>
              )}
              {err && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "#b3261e", margin: "14px 0 0" }}>{err}</p>}
              <Nav
                left={<button type="button" onClick={() => setStep(2)} style={ghostBtn}>Back</button>}
                right={<button type="button" disabled={busy} onClick={pay} style={{ ...primaryBtn, background: "#111827", opacity: busy ? 0.6 : 1 }}>{busy ? "Processing..." : total > 0 ? `Pay ${money(total)}` : "Complete registration"}</button>}
              />
            </>
          )}

          {/* Step 4 — confirmation */}
          {step === 4 && (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#e6f6ef", color: "#1a7f52", display: "grid", placeItems: "center", margin: "0 auto 16px", fontSize: 24 }}>
                <i className="fa-solid fa-check" />
              </div>
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)", margin: "0 0 8px" }}>You&apos;re registered!</h2>
              <p style={{ fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--text-body)", margin: "0 0 6px" }}>
                Thanks {reg.firstName || "for signing up"}. A confirmation will be sent to {reg.email}.
              </p>
              <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "0 0 4px" }}>
                {selectedTickets.map((t) => t.name).join(", ")} · {total > 0 ? `Paid ${money(total)}` : "Free"}
              </p>
              {total > 0 && <p style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "#9a3412", margin: "0 0 22px" }}>Sandbox test payment, no real charge was made.</p>}
              {total === 0 && <div style={{ marginBottom: 22 }} />}
              <Link href={`/events/${event.slug}`} style={{ ...primaryBtn, textDecoration: "none", display: "inline-block" }}>Back to event</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Discount calc ── */
function computeDiscount(promo: PromoCode | null, subtotal: number, sel: Record<string, number>): number {
  if (!promo || subtotal <= 0) return 0;
  // For a specific-ticket promo we'd scope to that line; here we approximate on
  // the order subtotal, which is the common case (entire order).
  void sel;
  if (promo.discountType === "percent") return Math.min(subtotal, (subtotal * promo.discountValue) / 100);
  return Math.min(subtotal, promo.discountValue);
}

/* ── Small pieces ── */
function Center({ children }: { children: React.ReactNode }) {
  return <div style={{ minHeight: "60vh", display: "grid", placeItems: "center", textAlign: "center", padding: 40, fontFamily: "var(--font-body)", color: "var(--gray-800)" }}><div>{children}</div></div>;
}
function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, letterSpacing: ".05em", color: "var(--text-muted)", textTransform: "uppercase", margin: "0 0 14px" }}>{children}</p>;
}
function Stepper({ step }: { step: number }) {
  const labels = ["Tickets", "Details", "Payment"];
  return (
    <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
      {labels.map((l, i) => (
        <div key={l} style={{ flex: 1, textAlign: "center" }}>
          <div style={{ height: 4, borderRadius: 2, background: i + 1 <= step ? "var(--t360-blue)" : "var(--border-default)" }} />
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: i + 1 <= step ? "var(--t360-blue)" : "var(--text-muted)" }}>{l}</span>
        </div>
      ))}
    </div>
  );
}
function TotalRow({ subtotal, discount, fee, total }: { subtotal: number; discount: number; fee: number; total: number }) {
  return (
    <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 16, paddingTop: 14, display: "flex", flexDirection: "column", gap: 6 }}>
      {discount > 0 && <Row label="Subtotal" value={money(subtotal)} muted />}
      {discount > 0 && <Row label="Discount" value={`- ${money(discount)}`} muted />}
      {fee > 0 && <Row label="Platform fee" value={money(fee)} muted />}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-800)" }}>Total</span>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)" }}>{total > 0 ? money(total) : "Free"}</span>
      </div>
    </div>
  );
}
function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--font-body)", fontSize: 13, color: muted ? "var(--text-muted)" : "var(--gray-800)" }}><span>{label}</span><span>{value}</span></div>;
}
function Nav({ left, right }: { left?: React.ReactNode; right: React.ReactNode }) {
  return <div style={{ display: "flex", alignItems: "center", justifyContent: left ? "space-between" : "flex-end", gap: 12, marginTop: 20 }}>{left}{right}</div>;
}
function Step({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} style={{ width: 30, height: 30, borderRadius: 7, border: "1.5px solid var(--border-default)", background: "#fff", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16 }}>{children}</button>;
}

const primaryBtn: React.CSSProperties = { appearance: "none", border: "none", cursor: "pointer", background: "var(--t360-blue)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, padding: "11px 26px", borderRadius: "var(--radius-pill)" };
const ghostBtn: React.CSSProperties = { appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)", color: "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "10px 20px", borderRadius: "var(--radius-pill)" };

/* ── Interactive custom field ── */
function FieldInput({ f, value, onChange }: { f: FormField; value: Answer | undefined; onChange: (v: Answer) => void }) {
  const star = f.required ? <span style={{ color: "var(--t360-orange)" }}> *</span> : null;

  if (f.fieldType === "section_header") return <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, color: "var(--gray-900)", margin: "6px 0 0" }}>{f.label}</h3>;
  if (f.fieldType === "section_divider") return <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)" }} />;
  if (f.fieldType === "static_text") return <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>{f.label}</p>;
  if (f.fieldType === "agreement") {
    return (
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--gray-800)" }}>
        <input type="checkbox" checked={value === "yes"} onChange={(e) => onChange(e.target.checked ? "yes" : "")} style={{ marginTop: 2, width: 16, height: 16, accentColor: "var(--t360-blue)" }} />
        <span>{f.label}{star}</span>
      </label>
    );
  }

  const v = typeof value === "string" ? value : "";
  const arr = Array.isArray(value) ? value : [];
  return (
    <div>
      <label style={labelStyle}>{f.label}{star}</label>
      {f.fieldType === "text" && <input value={v} onChange={(e) => onChange(e.target.value)} style={inputStyle} />}
      {f.fieldType === "long_text" && <textarea rows={3} value={v} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, resize: "vertical" }} />}
      {f.fieldType === "yes_no" && (
        <div style={{ display: "flex", gap: 18 }}>
          {["Yes", "No"].map((o) => <label key={o} style={{ display: "flex", alignItems: "center", gap: 7, fontFamily: "var(--font-body)", fontSize: 14 }}><input type="radio" name={f.id} checked={v === o} onChange={() => onChange(o)} style={{ width: 15, height: 15, accentColor: "var(--t360-blue)" }} /> {o}</label>)}
        </div>
      )}
      {f.fieldType === "multiple_choice" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {f.options.map((o, i) => <label key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-body)", fontSize: 14 }}><input type="radio" name={f.id} checked={v === o} onChange={() => onChange(o)} style={{ width: 15, height: 15, accentColor: "var(--t360-blue)" }} /> {o}</label>)}
        </div>
      )}
      {f.fieldType === "checkboxes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {f.options.map((o, i) => (
            <label key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-body)", fontSize: 14 }}>
              <input type="checkbox" checked={arr.includes(o)} onChange={(e) => onChange(e.target.checked ? [...arr, o] : arr.filter((x) => x !== o))} style={{ width: 15, height: 15, accentColor: "var(--t360-blue)" }} /> {o}
            </label>
          ))}
        </div>
      )}
      {f.fieldType === "dropdown" && (
        <select value={v} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
          <option value="">Select an option</option>
          {f.options.map((o, i) => <option key={i} value={o}>{o}</option>)}
        </select>
      )}
    </div>
  );
}
