"use client";

import React from "react";
import { listTickets, updateEvent, type EventInput, type Ticket } from "@/lib/events";
import { TwoCol, Section, Field, SelectInput, TextInput, TextArea, BtnGhost } from "./ui";
import { PaymentPreview } from "./PaymentPreview";

/* Row of accepted-card brand pills. Text pills (not brand icons) so this works
   regardless of which Font Awesome sets are loaded. */
export function CardBrands() {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {["Visa", "Mastercard", "Amex", "Discover"].map((c) => (
        <span key={c} style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, color: "var(--gray-800)", background: "var(--gray-100)", border: "1px solid var(--border-subtle)", padding: "5px 11px", borderRadius: 6 }}>{c}</span>
      ))}
    </div>
  );
}

export function PaymentsTab({
  eventId, form, isActive, ready, setEventField, onBack, onActivate, activating,
}: {
  eventId: string; form: EventInput; isActive: boolean; ready: boolean;
  setEventField: (patch: Partial<EventInput>) => void;
  onBack: () => void; onActivate: () => void; activating: boolean;
}) {
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  React.useEffect(() => { listTickets(eventId).then(setTickets).catch(() => setTickets([])); }, [eventId]);

  const setSetting = (patch: Partial<EventInput>) => { setEventField(patch); updateEvent(eventId, patch).catch(() => {}); };

  function connectStripe() {
    // TODO: Replace with real Stripe Connect OAuth flow in production
    setSetting({ stripeConnected: !form.stripeConnected });
  }

  const left = (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: "0 0 16px" }}>Payments</h2>

      <Section title="Event currency" defaultOpen>
        <Field label="Currency" help="You can't change the currency once the event is active.">
          <div style={{ maxWidth: 220 }}>
            <SelectInput
              value={form.currency ?? "USD"}
              onChange={(v) => { if (!isActive) setSetting({ currency: v }); }}
              options={[
                { value: "USD", label: "$ USD" },
                { value: "CAD", label: "$ CAD" },
                { value: "EUR", label: "€ EUR" },
                { value: "GBP", label: "£ GBP" },
              ]}
            />
          </div>
        </Field>
      </Section>

      <Section title="Payment method" defaultOpen>
        <CardBrands />
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", border: `1.5px solid ${form.stripeConnected ? "#1a7f52" : "var(--blue-100)"}`, borderRadius: "var(--radius-lg)", background: "#fff" }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--t360-orange)", margin: "0 0 4px" }}>
              <i className="fa-solid fa-star" style={{ marginRight: 5 }} />Recommended
            </p>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--gray-900)", margin: 0 }}>Stripe, Credit cards</p>
          </div>
          <button
            type="button"
            onClick={connectStripe}
            style={{
              appearance: "none", border: form.stripeConnected ? "1.5px solid #1a7f52" : "none", cursor: "pointer",
              background: form.stripeConnected ? "#e6f6ef" : "var(--t360-blue)", color: form.stripeConnected ? "#1a7f52" : "#fff",
              fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "9px 18px", borderRadius: "var(--radius-pill)",
            }}
          >
            {form.stripeConnected ? "Connected" : "Connect"}
          </button>
        </div>
      </Section>

      <Section title="Confirmation email" defaultOpen={false}>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>
          Sent automatically to each registrant once email is set up. Use {"{{firstName}}"}, {"{{eventTitle}}"}, {"{{ticket}}"}, and {"{{amount}}"} to personalize it.
        </p>
        <Field label="Subject">
          <TextInput value={form.confirmationSubject ?? ""} onChange={(v) => setSetting({ confirmationSubject: v })} placeholder="You're registered for {{eventTitle}}" />
        </Field>
        <Field label="Message">
          <TextArea value={form.confirmationBody ?? ""} onChange={(v) => setSetting({ confirmationBody: v })} rows={8} placeholder="Hi {{firstName}}, thank you for registering..." />
        </Field>
      </Section>

      {/* Final step: activate */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 6 }}>
        <BtnGhost onClick={onBack}>Back</BtnGhost>
        <button
          type="button"
          onClick={onActivate}
          disabled={!ready || activating}
          title={ready ? "" : "Fill the required event details first"}
          style={{
            appearance: "none", border: "none", background: "var(--t360-blue)", color: "#fff",
            fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, padding: "12px 30px", borderRadius: "var(--radius-pill)",
            opacity: !ready || activating ? 0.5 : 1, cursor: !ready || activating ? "not-allowed" : "pointer",
          }}
        >
          {activating ? "Activating..." : isActive ? "Save changes" : "Activate event"}
        </button>
      </div>
    </div>
  );

  return <TwoCol left={left} right={<PaymentPreview form={form} tickets={tickets} />} />;
}
