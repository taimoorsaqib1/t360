"use client";

import React from "react";
import {
  getEvent, listRegistrations, listTickets, listFormFields,
  type Registration, type Ticket, type FormField,
} from "@/lib/events";
import { Modal, CheckRow, BtnPrimary, BtnGhost } from "./ui";

const money = (n: number) => `$${(n ?? 0).toFixed(2)}`;
const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000;

function fmtWhen(ts?: { toDate?: () => Date } | null): string {
  const d = ts?.toDate?.();
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + ", " + d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
}

interface ExportLog { type: string; filename: string; at: number }

export function EventExports({ eventId }: { eventId: string }) {
  const [title, setTitle] = React.useState("event");
  const [regs, setRegs] = React.useState<Registration[] | null>(null);
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [fields, setFields] = React.useState<FormField[]>([]);
  const [menu, setMenu] = React.useState(false);
  const [custom, setCustom] = React.useState(false);
  const [log, setLog] = React.useState<ExportLog[]>([]);
  const [now, setNow] = React.useState(0);

  const logKey = `t360_event_exports_${eventId}`;

  React.useEffect(() => {
    getEvent(eventId).then((e) => setTitle(e?.title || "event")).catch(() => {});
    listRegistrations(eventId).then(setRegs).catch(() => setRegs([]));
    listTickets(eventId).then(setTickets).catch(() => setTickets([]));
    listFormFields(eventId).then(setFields).catch(() => setFields([]));
    try {
      const raw = JSON.parse(localStorage.getItem(logKey) || "[]") as ExportLog[];
      const t = Date.now();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNow(t);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLog(raw.filter((l) => t - l.at < NINETY_DAYS)); // 90-day expiry
    } catch { /* ignore */ }
  }, [eventId, logKey]);

  const ticketName = React.useMemo(() => Object.fromEntries(tickets.map((t) => [t.id, t.name])), [tickets]);
  const fieldLabel = React.useMemo(() => Object.fromEntries(fields.map((f) => [f.id, f.label])), [fields]);

  const has = (regs?.length ?? 0) > 0;

  function slug(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "event"; }

  function download(header: string[], rows: string[][], suffix: string, type: string) {
    const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
    const filename = `${slug(title)}-${suffix}.csv`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    const entry: ExportLog = { type, filename, at: Date.now() };
    setLog((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      try { localStorage.setItem(logKey, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  function fullReport() {
    setMenu(false);
    const fieldCols = fields.filter((f) => !["section_header", "section_divider", "static_text"].includes(f.fieldType));
    const header = ["First name", "Last name", "Email", "Phone", "Ticket", "Registration date", "Registration status", "Payment status", "Total", "Promo", "Payment method", ...fieldCols.map((f) => f.label)];
    const rows = (regs ?? []).map((r) => [
      r.firstName, r.lastName, r.email, r.phone ?? "", ticketName[r.ticketId] || "", fmtWhen(r.createdAt),
      r.registrationStatus ?? "registered", r.paymentStatus ?? "free", (r.paymentStatus ?? "free") === "free" ? "Free" : money(r.amountPaid || 0),
      r.promoCodeUsed ?? "", r.paymentMethod === "mock" ? "Card (sandbox)" : r.paymentMethod ?? "",
      ...fieldCols.map((f) => { const v = r.customAnswers?.[f.id]; return Array.isArray(v) ? v.join(" / ") : (v ?? "") as string; }),
    ]);
    download(header, rows, "full-report", "Full report");
  }

  function attendeeReport() {
    setMenu(false);
    const header = ["First name", "Last name", "Email", "Ticket", "Payment status", "Registration date"];
    const rows = (regs ?? []).map((r) => [r.firstName, r.lastName, r.email, ticketName[r.ticketId] || "", r.paymentStatus ?? "free", fmtWhen(r.createdAt)]);
    download(header, rows, "attendee-report", "Attendee report");
  }

  // Custom report — chosen columns.
  const CUSTOM_COLS = [
    { key: "firstName", label: "First name" }, { key: "lastName", label: "Last name" }, { key: "email", label: "Email" },
    { key: "phone", label: "Phone" }, { key: "ticket", label: "Ticket" }, { key: "registrationDate", label: "Registration date" },
    { key: "registrationStatus", label: "Registration status" }, { key: "paymentStatus", label: "Payment status" }, { key: "total", label: "Total" }, { key: "promo", label: "Promo code" },
    ...fields.filter((f) => !["section_header", "section_divider", "static_text"].includes(f.fieldType)).map((f) => ({ key: `f:${f.id}`, label: f.label })),
  ];
  const [picked, setPicked] = React.useState<Record<string, boolean>>({});
  function valueFor(r: Registration, key: string): string {
    switch (key) {
      case "firstName": return r.firstName; case "lastName": return r.lastName; case "email": return r.email;
      case "phone": return r.phone ?? ""; case "ticket": return ticketName[r.ticketId] || "";
      case "registrationDate": return fmtWhen(r.createdAt); case "registrationStatus": return r.registrationStatus ?? "registered";
      case "paymentStatus": return r.paymentStatus ?? "free"; case "total": return (r.paymentStatus ?? "free") === "free" ? "Free" : money(r.amountPaid || 0);
      case "promo": return r.promoCodeUsed ?? "";
      default: { const id = key.slice(2); const v = r.customAnswers?.[id]; return Array.isArray(v) ? v.join(" / ") : ((v ?? "") as string); }
    }
  }
  function runCustom() {
    const cols = CUSTOM_COLS.filter((c) => picked[c.key]);
    if (cols.length === 0) return;
    const header = cols.map((c) => c.label);
    const rows = (regs ?? []).map((r) => cols.map((c) => valueFor(r, c.key)));
    download(header, rows, "custom-report", "Custom report");
    setCustom(false);
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)", margin: "0 0 4px" }}>Exports</h2>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: 0 }}>These are your most recently exported reports. All reports expire 90 days from the date they&apos;re created.</p>
        </div>
        <div style={{ position: "relative" }}>
          <button type="button" onClick={() => setMenu((o) => !o)} disabled={!has} style={{ display: "inline-flex", alignItems: "center", gap: 8, appearance: "none", cursor: has ? "pointer" : "default", background: "#fff", color: "var(--t360-blue)", border: "1.5px solid var(--blue-100)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "9px 18px", borderRadius: "var(--radius-md)", opacity: has ? 1 : 0.5 }}>
            Export <i className="fa-solid fa-chevron-down" style={{ fontSize: 10 }} />
          </button>
          {menu && has && (
            <>
              <div onClick={() => setMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
              <div style={{ position: "absolute", right: 0, top: "108%", zIndex: 31, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 180, overflow: "hidden", padding: "4px 0" }}>
                <MI onClick={fullReport}>Full report</MI>
                <MI onClick={() => { setMenu(false); setCustom(true); }}>Custom report</MI>
                <MI onClick={attendeeReport}>Attendee report</MI>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ marginTop: 20, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", background: "#fff", padding: has && log.length ? 0 : "48px 24px" }}>
        {!has ? (
          <div style={{ textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-body)" }}>
            <i className="fa-solid fa-chart-simple" style={{ fontSize: 34, color: "var(--border-default)" }} />
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-800)", margin: "16px 0 6px" }}>No registrations yet for this event.</p>
            <p style={{ margin: 0, fontSize: 14 }}>You&apos;ll be able to generate reports once there&apos;s at least one registration.</p>
          </div>
        ) : log.length === 0 ? (
          <div style={{ textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-body)", fontSize: 14 }}>
            No reports generated yet. Use Export to create one.
          </div>
        ) : (
          <div>
            {log.map((l, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", borderTop: i ? "1px solid var(--border-subtle)" : "none" }}>
                <i className="fa-solid fa-file-csv" style={{ color: "var(--t360-teal)", fontSize: 18 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-900)" }}>{l.type}</div>
                  <div style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)" }}>{l.filename} · {new Date(l.at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · expires in {Math.max(0, Math.ceil((l.at + NINETY_DAYS - (now || l.at)) / 86400000))} days</div>
                </div>
                <button type="button" onClick={() => { if (l.type === "Attendee report") attendeeReport(); else if (l.type === "Custom report") setCustom(true); else fullReport(); }} style={{ appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)", color: "var(--t360-blue)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, padding: "7px 14px", borderRadius: "var(--radius-pill)" }}>
                  <i className="fa-solid fa-download" style={{ marginRight: 6, fontSize: 11 }} />Download again
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {custom && (
        <Modal title="Custom report" onClose={() => setCustom(false)} width={460} footer={<><BtnGhost onClick={() => setCustom(false)}>Cancel</BtnGhost><BtnPrimary onClick={runCustom} disabled={!Object.values(picked).some(Boolean)}>Download</BtnPrimary></>}>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: 0 }}>Choose the columns to include.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px" }}>
            {CUSTOM_COLS.map((c) => (
              <CheckRow key={c.key} checked={!!picked[c.key]} onChange={(v) => setPicked((p) => ({ ...p, [c.key]: v }))} label={c.label} />
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

function MI({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} style={{ width: "100%", display: "block", padding: "10px 16px", border: "none", background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-800)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--gray-50)")} onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}>{children}</button>
  );
}
