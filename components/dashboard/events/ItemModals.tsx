"use client";

import React from "react";
import {
  emptyTicket, createTicket, updateTicket,
  emptyPromo, createPromoCode, updatePromoCode,
  type Ticket, type TicketInput, type TicketKind,
  type PromoCode, type PromoCodeInput,
} from "@/lib/events";
import { Modal, Field, TextInput, TextArea, SelectInput, RadioGroup, NumberInput, CheckRow, InfoTip, BtnPrimary, BtnGhost, inputStyle } from "./ui";

/* ── Ticket / Add-on modal (add-on is a ticket with kind "addon") ── */
export function TicketModal({
  eventId, kind, initial, onClose, onSaved,
}: {
  eventId: string; kind: TicketKind; initial?: Ticket;
  onClose: () => void; onSaved: () => void;
}) {
  const isAddon = kind === "addon";
  const [f, setF] = React.useState<TicketInput>(() => (initial
    ? { ...emptyTicket(eventId, kind), ...stripTicket(initial) }
    : emptyTicket(eventId, kind)));
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const set = (patch: Partial<TicketInput>) => setF((p) => ({ ...p, ...patch }));

  async function save() {
    if (!f.name.trim()) { setErr("Give this " + (isAddon ? "add on" : "ticket") + " a name."); return; }
    setBusy(true);
    setErr("");
    try {
      const expiresAt = f.saleRange && f.saleEndDate ? `${f.saleEndDate}T${f.saleEndTime || "23:59"}` : "";
      const payload: TicketInput = {
        ...f,
        quantity: f.unlimited ? null : f.quantity ?? 0,
        expiresAt, // kept in sync with the sale end for early-bird logic
      };
      if (initial) await updateTicket(initial.id, payload);
      else await createTicket(payload);
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save.");
      setBusy(false);
    }
  }

  return (
    <Modal
      title={initial ? (isAddon ? "Edit add on" : "Edit ticket") : (isAddon ? "Create add on" : "Create ticket")}
      onClose={onClose}
      width={560}
      footer={<><BtnGhost onClick={onClose}>Cancel</BtnGhost><BtnPrimary onClick={save} disabled={busy}>{busy ? "Saving..." : "Save and close"}</BtnPrimary></>}
    >
      <Field label={isAddon ? "Add on name" : "Name"} required counter={`${f.name.length}/100`}>
        <TextInput value={f.name} onChange={(v) => set({ name: v })} maxLength={100} placeholder={isAddon ? "Ex, Boxed lunch" : "Ex, General admission"} />
      </Field>
      <Field label="Description" counter={`${(f.description ?? "").length}/256`}>
        <TextArea value={f.description ?? ""} onChange={(v) => set({ description: v })} maxLength={256} rows={3} placeholder="Optional details shown at checkout" />
      </Field>
      <Field label="Price" help="Enter 0 for a free ticket.">
        <div style={{ maxWidth: 220 }}><NumberInput value={f.price} onChange={(v) => set({ price: v ?? 0 })} min={0} prefix="$" placeholder="0.00" /></div>
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="Quantity available" help="Leave blank for unlimited.">
          <NumberInput value={f.unlimited ? null : (f.quantity ?? null)} onChange={(v) => (v == null ? set({ unlimited: true, quantity: null }) : set({ unlimited: false, quantity: v }))} min={0} placeholder="Unlimited" />
        </Field>
        <Field label="Limit per order">
          <NumberInput value={f.limitPerOrder ?? null} onChange={(v) => set({ limitPerOrder: v })} min={1} placeholder="No limit" />
        </Field>
      </div>

      {!isAddon && (
        <div>
          <CheckRow checked={!!f.saleRange} onChange={(v) => set({ saleRange: v })} label="Set a ticket sale date range" />
          {f.saleRange && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 12 }}>
              <Field label="Start date" required><input type="date" value={f.saleStartDate ?? ""} onChange={(e) => set({ saleStartDate: e.target.value })} style={inputStyle} /></Field>
              <Field label="Start time" required><input type="time" value={f.saleStartTime ?? ""} onChange={(e) => set({ saleStartTime: e.target.value })} style={inputStyle} /></Field>
              <Field label="End date" required><input type="date" value={f.saleEndDate ?? ""} onChange={(e) => set({ saleEndDate: e.target.value })} style={inputStyle} /></Field>
              <Field label="End time" required><input type="time" value={f.saleEndTime ?? ""} onChange={(e) => set({ saleEndTime: e.target.value })} style={inputStyle} /></Field>
            </div>
          )}
        </div>
      )}

      <CheckRow checked={f.displayRemaining !== false} onChange={(v) => set({ displayRemaining: v })} label="Display remaining tickets on checkout" />

      {!isAddon && (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <CheckRow checked={!!f.requiredForAll} onChange={(v) => set({ requiredForAll: v })} label="Make ticket required for all registrations" />
            <InfoTip text="When on, every registration must include this ticket." />
          </div>
          <CheckRow checked={!!f.printable} onChange={(v) => set({ printable: v })} label="Generate printable ticket" />
          <div>
            <CheckRow checked={!!f.revealWithCode} onChange={(v) => set({ revealWithCode: v })} label="Reveal this ticket with a code" />
            {f.revealWithCode && <div style={{ marginTop: 10, maxWidth: 260 }}><TextInput value={f.revealCode ?? ""} onChange={(v) => set({ revealCode: v })} placeholder="Code that reveals this ticket" /></div>}
            <span title="Hidden tickets only appear at checkout when a registrant enters this exact code. Useful for private or member-only tickets." style={{ display: "inline-block", marginTop: 6, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, color: "var(--t360-blue)", textDecoration: "underline", cursor: "help" }}>What does this mean?</span>
          </div>
        </>
      )}

      {err && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "#b3261e", margin: 0 }}>{err}</p>}
    </Modal>
  );
}

function stripTicket(t: Ticket): Partial<TicketInput> {
  const rest: Record<string, unknown> = { ...t };
  for (const k of ["id", "createdAt", "updatedAt"]) delete rest[k];
  return rest as Partial<TicketInput>;
}

/* ── Promo code modal ── */
export function PromoModal({
  eventId, initial, tickets, onClose, onSaved,
}: {
  eventId: string; initial?: PromoCode; tickets: Ticket[]; onClose: () => void; onSaved: () => void;
}) {
  const [f, setF] = React.useState<PromoCodeInput>(() => (initial
    ? { ...emptyPromo(eventId), ...stripPromo(initial) }
    : emptyPromo(eventId)));
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const set = (patch: Partial<PromoCodeInput>) => setF((p) => ({ ...p, ...patch }));

  async function save() {
    if (!f.code.trim()) { setErr("Enter a code."); return; }
    if (f.discountType === "percent" && (f.discountValue < 1 || f.discountValue > 100)) { setErr("A percentage must be between 1 and 100."); return; }
    setBusy(true);
    setErr("");
    try {
      const payload: PromoCodeInput = {
        ...f,
        code: f.code.trim().toUpperCase(),
        quantity: f.unlimited ? null : f.quantity ?? 0,
        ticketId: f.appliesTo === "specific_ticket" ? f.ticketId ?? null : null,
      };
      if (initial) await updatePromoCode(initial.id, payload);
      else await createPromoCode(payload);
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save.");
      setBusy(false);
    }
  }

  return (
    <Modal
      title={initial ? "Edit promo code" : "Create promo code"}
      onClose={onClose}
      width={520}
      footer={<><BtnGhost onClick={onClose}>Cancel</BtnGhost><BtnPrimary onClick={save} disabled={busy}>{busy ? "Saving..." : "Save promo code"}</BtnPrimary></>}
    >
      <Field label="Code" required>
        <TextInput value={f.code} onChange={(v) => set({ code: v.toUpperCase() })} placeholder="Ex, BOO25" />
      </Field>
      <Field label="Discount type">
        <RadioGroup name="dt" value={f.discountType} onChange={(v) => set({ discountType: v as "percent" | "flat" })} options={[{ value: "percent", label: "Percentage (%)" }, { value: "flat", label: "Flat amount ($)" }]} />
      </Field>
      <Field label="Discount value" help={f.discountType === "percent" ? "Between 1 and 100." : undefined}>
        <div style={{ maxWidth: 200 }}>
          <NumberInput value={f.discountValue} onChange={(v) => set({ discountValue: v ?? 0 })} min={f.discountType === "percent" ? 1 : 0} max={f.discountType === "percent" ? 100 : undefined} prefix={f.discountType === "flat" ? "$" : undefined} />
        </div>
      </Field>
      <Field label="Quantity">
        <RadioGroup name="pq" value={f.unlimited ? "unlimited" : "limited"} onChange={(v) => set({ unlimited: v === "unlimited" })} options={[{ value: "limited", label: "Limited" }, { value: "unlimited", label: "Unlimited" }]} />
        {!f.unlimited && <div style={{ marginTop: 10, maxWidth: 200 }}><NumberInput value={f.quantity ?? null} onChange={(v) => set({ quantity: v })} min={0} placeholder="Ex, 50" /></div>}
      </Field>
      <Field label="Applies to">
        <SelectInput value={f.appliesTo} onChange={(v) => set({ appliesTo: v as "entire_order" | "specific_ticket" })} options={[{ value: "entire_order", label: "Entire order" }, { value: "specific_ticket", label: "Specific ticket" }]} />
        {f.appliesTo === "specific_ticket" && (
          <div style={{ marginTop: 10 }}>
            <SelectInput
              value={f.ticketId ?? ""}
              onChange={(v) => set({ ticketId: v })}
              placeholder="Choose a ticket"
              options={tickets.filter((t) => t.kind === "ticket").map((t) => ({ value: t.id, label: t.name || "Untitled ticket" }))}
            />
          </div>
        )}
      </Field>
      {err && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "#b3261e", margin: 0 }}>{err}</p>}
    </Modal>
  );
}

function stripPromo(p: PromoCode): Partial<PromoCodeInput> {
  const rest: Record<string, unknown> = { ...p };
  for (const k of ["id", "createdAt"]) delete rest[k];
  return rest as Partial<PromoCodeInput>;
}
