"use client";

import React from "react";
import {
  listTickets, listPromoCodes, deleteTicket, createTicket, setTicketOrder, deletePromoCode, updateEvent,
  type Ticket, type PromoCode, type EventInput, type TicketKind,
} from "@/lib/events";
import { TwoCol, Section, CheckRow, NumberInput, InfoTip, StatusPill, BtnPrimary, BtnGhost } from "./ui";
import { TicketModal, PromoModal } from "./ItemModals";
import { CheckoutPreview } from "./CheckoutPreview";

const money = (n: number) => `$${n.toFixed(2)}`;

type CreateKind = TicketKind | "promo";
type ModalState =
  | { type: "ticket" | "addon"; ticket?: Ticket }
  | { type: "promo"; promo?: PromoCode }
  | null;

export function TicketsTab({
  eventId, capacity, restrictOneType, setEventField, onBack, onContinue,
}: {
  eventId: string; capacity: number | null; restrictOneType: boolean;
  setEventField: (patch: Partial<EventInput>) => void;
  onBack: () => void; onContinue: () => void;
}) {
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [promos, setPromos] = React.useState<PromoCode[]>([]);
  const [modal, setModal] = React.useState<ModalState>(null);
  const [dragId, setDragId] = React.useState<string | null>(null);

  const reload = React.useCallback(() => {
    listTickets(eventId).then(setTickets).catch(() => setTickets([]));
    listPromoCodes(eventId).then(setPromos).catch(() => setPromos([]));
  }, [eventId]);

  React.useEffect(() => { reload(); }, [reload]);

  // Event-level settings persist immediately (and update the live preview).
  function setCapacity(v: number | null) { setEventField({ capacity: v }); updateEvent(eventId, { capacity: v }).catch(() => {}); }
  function setRestrict(v: boolean) { setEventField({ restrictOneType: v }); updateEvent(eventId, { restrictOneType: v }).catch(() => {}); }

  async function duplicate(t: Ticket) {
    const rest: Record<string, unknown> = { ...t };
    for (const k of ["id", "createdAt", "updatedAt"]) delete rest[k];
    await createTicket({ ...(rest as Omit<Ticket, "id" | "createdAt" | "updatedAt">), name: `${t.name} (Copy)`, quantitySold: 0, sortOrder: tickets.length });
    reload();
  }
  async function removeTicket(t: Ticket) {
    if (!window.confirm(`Delete "${t.name || "this ticket"}"? This cannot be undone.`)) return;
    await deleteTicket(t.id);
    reload();
  }
  async function removePromo(p: PromoCode) {
    if (!window.confirm(`Delete promo code "${p.code}"? This cannot be undone.`)) return;
    await deletePromoCode(p.id);
    reload();
  }

  // ── Drag reorder ──
  function onDragOver(overId: string) {
    if (!dragId || dragId === overId) return;
    setTickets((prev) => {
      const from = prev.findIndex((t) => t.id === dragId);
      const to = prev.findIndex((t) => t.id === overId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }
  function onDrop() {
    if (dragId) setTicketOrder(tickets.map((t) => t.id)).catch(() => {});
    setDragId(null);
  }

  const left = (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: "0 0 16px" }}>
        Tickets, add ons and codes <span style={{ fontWeight: 500, fontSize: 15, color: "var(--text-muted)" }}>(optional)</span>
      </h2>

      {/* Capacity */}
      <Section title="Capacity" defaultOpen>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <CheckRow checked={capacity != null} onChange={(v) => setCapacity(v ? 100 : null)} label="Set capacity" />
          <InfoTip text="Limit the total number of registrations for this event." />
        </div>
        {capacity != null && (
          <div style={{ maxWidth: 220 }}>
            <NumberInput value={capacity} onChange={(v) => setCapacity(v)} min={1} placeholder="Ex, 100" />
          </div>
        )}
      </Section>

      {/* Registrations */}
      <Section title="Registrations" defaultOpen>
        <CheckRow checked={restrictOneType} onChange={setRestrict} label="Restrict registrants' selection to one ticket type" />

        {tickets.length === 0 ? (
          <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "4px 0" }}>No tickets yet. Use Create to add one.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {tickets.map((t) => (
              <div
                key={t.id}
                draggable
                onDragStart={() => setDragId(t.id)}
                onDragOver={(e) => { e.preventDefault(); onDragOver(t.id); }}
                onDragEnd={onDrop}
                onDrop={onDrop}
                style={{
                  display: "flex", alignItems: "flex-start", gap: 12, padding: "13px 14px",
                  border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", background: "#fff",
                  boxShadow: dragId === t.id ? "var(--shadow-md)" : "var(--shadow-sm)", opacity: dragId === t.id ? 0.6 : 1,
                }}
              >
                <i className="fa-solid fa-grip-vertical" style={{ cursor: "grab", color: "var(--text-muted)", marginTop: 3, fontSize: 14 }} title="Drag to reorder" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--gray-900)" }}>{t.name || "Untitled"}</span>
                    {t.kind === "addon" && <span style={tagStyle}>Add on</span>}
                    {t.isBundle && <span style={{ ...tagStyle, background: "var(--blue-50)", color: "var(--t360-blue)" }}>Bundle</span>}
                    <StatusPill status={t.status} />
                  </div>
                  {t.description && (
                    <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "4px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.description}</p>
                  )}
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)", margin: "6px 0 0" }}>
                    Price {money(t.price)} <span style={{ color: "var(--border-default)" }}>•</span> Quantity {t.unlimited || t.quantity == null ? "Unlimited" : t.quantity}
                  </p>
                </div>
                <CardMenu
                  items={[
                    { icon: "fa-pen", label: "Edit", onClick: () => setModal({ type: t.kind, ticket: t }) },
                    { icon: "fa-copy", label: "Duplicate", onClick: () => duplicate(t) },
                    { icon: "fa-trash", label: "Delete", danger: true, onClick: () => removeTicket(t) },
                  ]}
                />
              </div>
            ))}
          </div>
        )}

        <CreateMenu onPick={(k) => setModal(k === "promo" ? { type: "promo" } : { type: k })} />
      </Section>

      {/* Promo codes */}
      <Section title="Promo codes" defaultOpen>
        {promos.length === 0 ? (
          <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "4px 0" }}>No promo codes yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {promos.map((p) => (
              <div key={p.id} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "13px 14px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", background: "#fff", boxShadow: "var(--shadow-sm)" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--gray-900)", letterSpacing: ".03em" }}>{p.code}</span>
                    <StatusPill status={p.status} />
                  </div>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)", margin: "6px 0 0" }}>
                    Discount {p.discountType === "percent" ? `${p.discountValue}%` : money(p.discountValue)} <span style={{ color: "var(--border-default)" }}>•</span> Quantity {p.unlimited || p.quantity == null ? "Unlimited" : p.quantity}
                  </p>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: "4px 0 0", display: "flex", alignItems: "center", gap: 6 }}>
                    <InfoTip text="Where this discount can be applied at checkout." />
                    Applies to {p.appliesTo === "entire_order" ? "Entire order" : (tickets.find((t) => t.id === p.ticketId)?.name || "a specific ticket")}
                  </p>
                </div>
                <CardMenu
                  items={[
                    { icon: "fa-pen", label: "Edit", onClick: () => setModal({ type: "promo", promo: p }) },
                    { icon: "fa-trash", label: "Delete", danger: true, onClick: () => removePromo(p) },
                  ]}
                />
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Bottom bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 6 }}>
        <BtnGhost onClick={onBack}>Back</BtnGhost>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <CreateMenu compact onPick={(k) => setModal(k === "promo" ? { type: "promo" } : { type: k })} />
          <BtnPrimary onClick={onContinue}>Continue</BtnPrimary>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <TwoCol left={left} right={<CheckoutPreview tickets={tickets} restrictOneType={restrictOneType} />} />

      {modal?.type === "ticket" || modal?.type === "addon" ? (
        <TicketModal
          eventId={eventId}
          kind={modal.type}
          initial={modal.ticket}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); reload(); }}
        />
      ) : modal?.type === "promo" ? (
        <PromoModal
          eventId={eventId}
          initial={modal.promo}
          tickets={tickets}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); reload(); }}
        />
      ) : null}
    </>
  );
}

const tagStyle: React.CSSProperties = {
  fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10.5, textTransform: "uppercase",
  letterSpacing: ".03em", background: "var(--gray-100)", color: "var(--gray-800)", padding: "2px 7px", borderRadius: "var(--radius-pill)",
};

/* ── "Create" dropdown ── */
function CreateMenu({ onPick, compact }: { onPick: (k: CreateKind) => void; compact?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const opts: { k: CreateKind; icon: string; label: string }[] = [
    { k: "ticket", icon: "fa-ticket", label: "Ticket" },
    { k: "addon", icon: "fa-gift", label: "Add on" },
    { k: "promo", icon: "fa-tag", label: "Promo code" },
  ];
  return (
    <div style={{ position: "relative", marginTop: compact ? 0 : 6, display: "inline-block" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{ display: "inline-flex", alignItems: "center", gap: 8, appearance: "none", cursor: "pointer", background: compact ? "var(--t360-blue)" : "#fff", color: compact ? "#fff" : "var(--t360-blue)", border: `1.5px solid ${compact ? "var(--t360-blue)" : "var(--blue-100)"}`, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "9px 18px", borderRadius: "var(--radius-pill)" }}
      >
        <i className="fa-solid fa-plus" style={{ fontSize: 12 }} /> Create <i className="fa-solid fa-chevron-down" style={{ fontSize: 10 }} />
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
          <div style={{ position: "absolute", left: 0, zIndex: 21, ...(compact ? { bottom: "112%" } : { top: "112%" }), background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 180, overflow: "hidden" }}>
            {opts.map((o) => (
              <button key={o.k} type="button" onClick={() => { setOpen(false); onPick(o.k); }} style={{ width: "100%", display: "flex", alignItems: "center", gap: 11, padding: "11px 15px", border: "none", background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-800)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--gray-50)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
              >
                <i className={`fa-solid ${o.icon}`} style={{ width: 16, color: "var(--t360-blue)" }} /> {o.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ── Card ••• menu ── */
function CardMenu({ items }: { items: { icon: string; label: string; onClick: () => void; danger?: boolean }[] }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div style={{ position: "relative", flex: "none" }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="More" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", fontSize: 15, padding: 4 }}>
        <i className="fa-solid fa-ellipsis" />
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
          <div style={{ position: "absolute", right: 0, top: "100%", zIndex: 21, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 150, overflow: "hidden" }}>
            {items.map((it) => (
              <button key={it.label} type="button" onClick={() => { setOpen(false); it.onClick(); }} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", border: "none", background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)", fontSize: 13.5, color: it.danger ? "#b3261e" : "var(--gray-800)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--gray-50)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
              >
                <i className={`fa-solid ${it.icon}`} style={{ width: 14 }} /> {it.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
