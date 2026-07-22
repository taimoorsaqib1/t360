"use client";

import React from "react";
import {
  listAllRegistrations, listRegistrations, listEvents, listTickets, listPromoCodes,
  type Registration, type Ticket, type PromoCode,
} from "@/lib/events";

const money = (n: number) => `$${(n ?? 0).toFixed(2)}`;

/* "Latest activity reports" — Orders, Tickets, Add-ons, Promo codes, with live
   totals. Global by default, or scoped to a single event when `eventId` is set. */
export function EventReports({ onOpenOrders, eventId }: { onOpenOrders?: () => void; eventId?: string }) {
  const [regs, setRegs] = React.useState<Registration[] | null>(null);
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [promos, setPromos] = React.useState<PromoCode[]>([]);

  React.useEffect(() => {
    (async () => {
      if (eventId) {
        const [rs, tk, pc] = await Promise.all([
          listRegistrations(eventId), listTickets(eventId).catch(() => []), listPromoCodes(eventId).catch(() => []),
        ]);
        setTickets(tk); setPromos(pc); setRegs(rs);
        return;
      }
      const rs = await listAllRegistrations();
      const evs = await listEvents().catch(() => []);
      const ids = evs.map((e) => e.id);
      const [tk, pc] = await Promise.all([
        Promise.all(ids.map((id) => listTickets(id).catch(() => []))),
        Promise.all(ids.map((id) => listPromoCodes(id).catch(() => []))),
      ]);
      setTickets(tk.flat()); setPromos(pc.flat()); setRegs(rs);
    })().catch(() => setRegs([]));
  }, [eventId]);

  if (regs === null) return <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading...</p>;

  const kindOf = (id: string) => tickets.find((t) => t.id === id)?.kind;
  const orders = regs.length;
  const revenue = regs.filter((r) => r.paymentStatus === "paid").reduce((s, r) => s + (r.amountPaid || 0), 0);
  const ticketsSold = regs.filter((r) => kindOf(r.ticketId) !== "addon").length;
  const addonsSold = regs.filter((r) => kindOf(r.ticketId) === "addon").length;
  const redemptions = regs.filter((r) => r.promoCodeUsed).length;
  const activeCodes = promos.filter((p) => p.status === "available").length;

  return (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: "0 0 16px" }}>Latest activity reports</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 18 }}>
        <Card icon="fa-bag-shopping" title="Orders" desc="View and manage all orders for this event." metric={orders.toLocaleString()} sub={`${money(revenue)} collected`} onClick={onOpenOrders} />
        <Card icon="fa-ticket" title="Tickets" desc="Keep track of your ticket inventory and sales." metric={ticketsSold.toLocaleString()} sub="sold" />
        <Card icon="fa-store" title="Add-ons" desc="Manage your add-on inventory and keep tabs on add-ons sold." metric={addonsSold.toLocaleString()} sub="sold" />
        <Card icon="fa-percent" title="Promo codes" desc="View your promo codes and all code redemptions." metric={redemptions.toLocaleString()} sub={`${activeCodes} active code${activeCodes === 1 ? "" : "s"}`} />
      </div>
    </div>
  );
}

function Card({ icon, title, desc, metric, sub, onClick }: { icon: string; title: string; desc: string; metric: string; sub: string; onClick?: () => void }) {
  const [hover, setHover] = React.useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ background: "#fff", border: `1px solid ${hover && onClick ? "var(--t360-blue)" : "var(--border-subtle)"}`, borderRadius: "var(--radius-lg)", padding: "22px 24px", boxShadow: hover && onClick ? "var(--shadow-md)" : "var(--shadow-sm)", cursor: onClick ? "pointer" : "default", transition: "box-shadow var(--dur-base), border-color var(--dur-fast)", display: "flex", alignItems: "flex-start", gap: 16 }}
    >
      <div style={{ flex: 1 }}>
        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: "0 0 5px" }}>{title}</h3>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "0 0 12px" }}>{desc}</p>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, color: "var(--t360-blue)" }}>{metric}</span>
          <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>{sub}</span>
        </div>
      </div>
      <i className={`fa-solid ${icon}`} style={{ fontSize: 26, color: "var(--blue-100)", marginTop: 4 }} />
    </div>
  );
}
