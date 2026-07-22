"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  getEvent, listRegistrations, listTickets, listPromoCodes, duplicateEvent, updateEvent, trashEvent,
  getLandingPage, saveLandingPage, deleteLandingPage,
  type EventRecord, type Registration, type Ticket, type PromoCode, type LandingPage,
} from "@/lib/events";
import { QrModal } from "./QrModal";
import { EventReports } from "./EventReports";
import { EventRegistrations } from "./EventRegistrations";
import { EventExports } from "./EventExports";

const money = (n: number) => `$${(n ?? 0).toFixed(2)}`;

function startLine(e: EventRecord): string {
  if (!e.startDate) return "Date to be set";
  const [y, m, d] = e.startDate.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  let time = "";
  if (e.startTime) { const [h, min] = e.startTime.split(":").map(Number); time = ` at ${((h + 11) % 12) + 1}.${String(min ?? 0).padStart(2, "0")}${h >= 12 ? "pm" : "am"}`; }
  let tz = "";
  try { tz = new Intl.DateTimeFormat("en-US", { timeZone: e.timezone || "America/Denver", timeZoneName: "short" }).formatToParts(new Date(`${e.startDate}T12:00:00`)).find((p) => p.type === "timeZoneName")?.value || ""; } catch { /* ignore */ }
  return `${date}${time}${tz ? ` ${tz}` : ""}`;
}
function daysUntil(e: EventRecord): number | null {
  if (!e.startDate) return null;
  const [y, m, d] = e.startDate.split("-").map(Number);
  return Math.ceil((new Date(y, (m || 1) - 1, d || 1).getTime() - Date.now()) / 86400000);
}

type TabKey = "overview" | "reporting" | "exports";

export function EventOverview({ eventId }: { eventId: string }) {
  const router = useRouter();
  const paramTab = useSearchParams().get("tab");
  const initialTab: TabKey = paramTab === "reporting" || paramTab === "exports" ? paramTab : "overview";
  const [event, setEvent] = React.useState<EventRecord | null | undefined>(undefined);
  const [regs, setRegs] = React.useState<Registration[]>([]);
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [promos, setPromos] = React.useState<PromoCode[]>([]);
  const [lp, setLp] = React.useState<LandingPage | null>(null);
  const [tab, setTab] = React.useState<TabKey>(initialTab);
  const [menu, setMenu] = React.useState(false);
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [origin, setOrigin] = React.useState("");
  const [copied, setCopied] = React.useState<string | null>(null);
  const [qr, setQr] = React.useState<{ url: string; label: string } | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    getEvent(eventId).then(setEvent).catch(() => setEvent(null));
    listRegistrations(eventId).then(setRegs).catch(() => setRegs([]));
    listTickets(eventId).then(setTickets).catch(() => setTickets([]));
    listPromoCodes(eventId).then(setPromos).catch(() => setPromos([]));
    getLandingPage(eventId).then(setLp).catch(() => setLp(null));
  }, [eventId]);
  React.useEffect(() => { load(); }, [load]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => { setOrigin(process.env.NEXT_PUBLIC_APP_URL || window.location.origin); }, []);

  if (event === undefined) return <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)", padding: 20 }}>Loading...</p>;
  if (!event) return <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)", padding: 20 }}>Event not found.</p>;

  const landing = `${origin}/events/${event.slug}`;
  const register = `${origin}/events/${event.slug}/register`;
  const revenue = regs.filter((r) => r.paymentStatus === "paid").reduce((s, r) => s + (r.amountPaid || 0), 0);
  const ticketsSold = regs.filter((r) => tickets.find((t) => t.id === r.ticketId)?.kind !== "addon").length;
  const dleft = daysUntil(event);

  function copy(url: string, key: string) {
    navigator.clipboard?.writeText(url).then(() => { setCopied(key); setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500); }).catch(() => {});
  }
  async function setField(patch: Partial<EventRecord>) { setEvent((e) => (e ? { ...e, ...patch } : e)); await updateEvent(eventId, patch).catch(() => {}); }
  async function copyEvent() { setMenu(false); try { await duplicateEvent(eventId); setNotice("Duplicated to a new draft."); } catch { setNotice("Could not duplicate."); } }
  async function deleteEventNow() { setMenu(false); if (window.confirm("Delete this event? It moves to Trash and is permanently removed after 30 days.")) { await trashEvent(eventId); router.push("/dashboard/events"); } }
  async function rename() { setMenu(false); const n = prompt("Rename event", event!.title); if (n && n.trim() !== event!.title) await setField({ title: n.trim() }); }
  async function cancelEvent() { setMenu(false); if (window.confirm("Cancel this event? It will stop accepting sign ups.")) await setField({ status: "cancelled" }); }

  return (
    <div>
      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", paddingBottom: 16 }}>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, padding: "4px 12px", borderRadius: "var(--radius-pill)", textTransform: "capitalize", ...(event.status === "active" ? { background: "#e6f6ef", color: "#1a7f52" } : event.status === "cancelled" ? { background: "#fdecea", color: "#b3261e" } : { background: "var(--gray-100)", color: "var(--gray-800)" }) }}>{event.status}</span>
        <h1 style={{ flex: 1, minWidth: 200, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{event.title || "Untitled Event"}</h1>
        <button type="button" onClick={() => setDetailsOpen(true)} style={outlineBtn}>View details</button>
        <button type="button" onClick={() => router.push(`/dashboard/events/${eventId}/edit`)} style={outlineBtn}>Edit</button>
        <a href={`/events/${event.slug}/register`} target="_blank" rel="noreferrer" style={filledBtn}>Register someone</a>
        <div style={{ position: "relative" }}>
          <button type="button" onClick={() => setMenu((o) => !o)} aria-label="More" style={{ ...outlineBtn, width: 40, padding: "9px 0" }}><i className="fa-solid fa-ellipsis" /></button>
          {menu && (
            <>
              <div onClick={() => setMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
              <div style={{ position: "absolute", right: 0, top: "108%", zIndex: 31, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 180, overflow: "hidden", padding: "4px 0" }}>
                <MI icon="fa-table-cells-large" onClick={() => { setMenu(false); router.push(`/dashboard/events/${eventId}/landing-page`); }}>Landing page</MI>
                <MI icon="fa-clone" onClick={copyEvent}>Duplicate</MI>
                <MI icon="fa-i-cursor" onClick={rename}>Rename</MI>
                <MI icon="fa-ban" danger onClick={cancelEvent}>Cancel</MI>
                <MI icon="fa-trash" danger onClick={deleteEventNow}>Delete</MI>
              </div>
            </>
          )}
        </div>
      </div>

      {notice && <div style={{ margin: "0 0 14px", padding: "10px 14px", borderRadius: 10, background: "#e6f6ef", color: "#1a7f52", fontFamily: "var(--font-body)", fontSize: 13.5 }}>{notice} <button onClick={() => setNotice(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", textDecoration: "underline", marginLeft: 8 }}>dismiss</button></div>}

      {/* Links + toggles panel */}
      <div style={{ background: "var(--blue-50)", borderRadius: "var(--radius-lg)", padding: "18px 20px", marginBottom: 24 }}>
        <UrlRow label="Landing Page URL" url={landing} copied={copied === "l"} onCopy={() => copy(landing, "l")} onQr={() => setQr({ url: landing, label: "Landing page" })} />
        <UrlRow label="Registration URL" url={register} copied={copied === "r"} onCopy={() => copy(register, "r")} onQr={() => setQr({ url: register, label: "Registration" })} />
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <Toggle checked={event.acceptingRegistrations !== false} onChange={(v) => setField({ acceptingRegistrations: v })} label="Accepting new registrations" />
          <Toggle checked={!!event.calendarWidget} onChange={(v) => setField({ calendarWidget: v })} label="Add this event to my calendar & widget" />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 26, borderBottom: "1px solid var(--border-subtle)", marginBottom: 22 }}>
        {(["overview", "reporting", "exports"] as const).map((t) => {
          const on = tab === t;
          const label = t === "overview" ? "Overview" : t === "reporting" ? "Reporting" : "Exports";
          return <button key={t} onClick={() => setTab(t)} style={{ appearance: "none", border: "none", background: "none", cursor: "pointer", padding: "10px 0", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: on ? "var(--t360-blue)" : "var(--text-muted)", borderBottom: `2.5px solid ${on ? "var(--t360-blue)" : "transparent"}`, marginBottom: -1 }}>{label}</button>;
        })}
      </div>

      {tab === "overview" ? (
        <div>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)", margin: "0 0 4px" }}>Event overview</h2>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: "0 0 18px" }}>A quick overview of how your event is doing.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <StatCard label="Days until event" highlight>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--gray-900)" }}>{dleft == null ? "—" : dleft > 0 ? dleft : 0}</div>
              <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>Start date {startLine(event)}</div>
            </StatCard>
            <StatCard label="Total revenue"><Big>{money(revenue)}</Big></StatCard>
            <StatCard label="Orders"><Big>{regs.length}</Big></StatCard>
            <StatCard label="Tickets"><Big>{ticketsSold}</Big></StatCard>
            <StatCard label="Promo codes">
              <Big>{promos.length}</Big>
              {promos.length > 0 && (
                <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", marginTop: 6 }}>
                  {promos.slice(0, 4).map((p) => `${p.code} ${p.quantityUsed}/${p.unlimited || p.quantity == null ? "Unlimited" : p.quantity}`).join("  ·  ")}
                </div>
              )}
            </StatCard>
          </div>

          {/* Event landing page */}
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: "34px 0 14px" }}>Event landing page</h2>
          <LandingCard event={event} lp={lp} landing={landing}
            onEdit={() => router.push(`/dashboard/events/${eventId}/landing-page`)}
            onCopyUrl={() => { navigator.clipboard?.writeText(landing).then(() => setNotice("Landing page URL copied.")).catch(() => {}); }}
            onQr={() => setQr({ url: landing, label: "Landing page" })}
            onToggleActive={async (active) => { await saveLandingPage(eventId, { status: active ? "active" : "draft" }); setLp((p) => (p ? { ...p, status: active ? "active" : "draft" } : p)); }}
            onRename={async () => { const n = prompt("Rename landing page", lp?.title || `Default Landing Page for Event created at ${fmtCreated(event)}`); if (n && n.trim()) { await saveLandingPage(eventId, { title: n.trim() }); setLp((p) => (p ? { ...p, title: n.trim() } : p)); } }}
            onDelete={async () => { if (window.confirm("Delete this landing page? The public page will fall back to the default template.")) { await deleteLandingPage(eventId); setLp(null); setNotice("Landing page deleted."); } }}
          />
        </div>
      ) : tab === "reporting" ? (
        <div>
          <EventReports eventId={eventId} />
          <div style={{ marginTop: 34 }}>
            <EventRegistrations lockedEvent={eventId} />
          </div>
        </div>
      ) : (
        <EventExports eventId={eventId} />
      )}

      {qr && <QrModal url={qr.url} label={qr.label} onClose={() => setQr(null)} />}
      {detailsOpen && <EventDetailsPanel event={event} onClose={() => setDetailsOpen(false)} />}
    </div>
  );
}

function UrlRow({ label, url, copied, onCopy, onQr }: { label: string; url: string; copied: boolean; onCopy: () => void; onQr: () => void }) {
  const iconBtn: React.CSSProperties = { flex: "none", position: "relative", background: "#fff", border: "1.5px solid var(--border-default)", borderRadius: 7, width: 30, height: 30, cursor: "pointer", color: "var(--gray-800)", fontSize: 12 };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0" }}>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--gray-800)", flex: "none" }}>{label},</span>
      <a href={url} target="_blank" rel="noreferrer" style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--t360-blue)", textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1, minWidth: 0 }}>{url}</a>
      <button type="button" onClick={onCopy} title="Copy link" style={{ ...iconBtn, color: copied ? "#1a7f52" : "var(--gray-800)" }}>
        <i className={`fa-solid ${copied ? "fa-check" : "fa-copy"}`} />
        {copied && <span style={{ position: "absolute", bottom: "115%", right: 0, background: "var(--gray-900)", color: "#fff", fontFamily: "var(--font-body)", fontSize: 10.5, padding: "3px 7px", borderRadius: 5, whiteSpace: "nowrap" }}>Copied!</span>}
      </button>
      <button type="button" onClick={onQr} title="QR code" style={iconBtn}><i className="fa-solid fa-qrcode" /></button>
    </div>
  );
}
function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} style={{ display: "inline-flex", alignItems: "center", gap: 12, background: "none", border: "none", cursor: "pointer", padding: 0, fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--gray-900)" }}>
      <span style={{ width: 40, height: 22, borderRadius: 999, background: checked ? "var(--t360-blue)" : "var(--border-default)", position: "relative", transition: "background var(--dur-fast)", flex: "none" }}>
        <span style={{ position: "absolute", top: 2, left: checked ? 20 : 2, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left var(--dur-fast)", boxShadow: "var(--shadow-sm)" }} />
      </span>
      {label}
    </button>
  );
}
function StatCard({ label, children, highlight }: { label: string; children: React.ReactNode; highlight?: boolean }) {
  return (
    <div style={{ background: highlight ? "var(--blue-50)" : "#fff", border: `1.5px solid ${highlight ? "var(--blue-100)" : "var(--border-subtle)"}`, borderRadius: "var(--radius-lg)", padding: "18px 22px" }}>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14.5, color: "var(--gray-800)", marginBottom: 4 }}>{label}</div>
      {children}
    </div>
  );
}
function Big({ children }: { children: React.ReactNode }) {
  return <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--gray-900)" }}>{children}</div>;
}
function MI({ icon, children, onClick, danger }: { icon: string; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} style={{ width: "100%", display: "flex", alignItems: "center", gap: 11, padding: "9px 16px", border: "none", background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)", fontSize: 14, color: danger ? "#b3261e" : "var(--gray-800)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--gray-50)")} onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}>
      <i className={`fa-solid ${icon}`} style={{ width: 15, fontSize: 12, color: danger ? "#b3261e" : "var(--text-muted)" }} />{children}
    </button>
  );
}

function fmtCreated(e: EventRecord): string {
  const d = e.createdAt?.toDate?.();
  return d ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "";
}

function dateStr(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, (m || 1) - 1, day || 1).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function timeStr(t: string): string {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}.${String(m ?? 0).padStart(2, "0")}${h >= 12 ? "pm" : "am"}`;
}
function fullRange(e: EventRecord): string {
  if (!e.startDate) return "Date to be set";
  const start = `${dateStr(e.startDate)}${e.startTime ? ` at ${timeStr(e.startTime)}` : ""}`;
  const endD = e.endDate && e.endDate !== e.startDate ? dateStr(e.endDate) : "";
  const endT = e.endTime ? timeStr(e.endTime) : "";
  const end = endD ? `${endD}${endT ? ` at ${endT}` : ""}` : endT;
  let tz = "";
  try { tz = new Intl.DateTimeFormat("en-US", { timeZone: e.timezone || "America/Denver", timeZoneName: "short" }).formatToParts(new Date(`${e.startDate}T12:00:00`)).find((p) => p.type === "timeZoneName")?.value || ""; } catch { /* ignore */ }
  return `${start}${end ? ` to ${end}` : ""}${tz ? ` ${tz}` : ""}`;
}
function locationStr(e: EventRecord): string {
  if (e.locationType === "Virtual") return "Online event";
  if (e.locationType === "ToBeAnnounced") return "To be announced";
  const parts = [e.locationName, e.locationAddress].filter(Boolean);
  return parts.length ? parts.join(", ") : "To be announced";
}

/* Right slide-over showing the event's key details. */
function EventDetailsPanel({ event, onClose }: { event: EventRecord; onClose: () => void }) {
  const [more, setMore] = React.useState(false);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const desc = event.description ?? "";
  const long = desc.length > 220;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", justifyContent: "flex-end" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(17,24,39,.35)" }} />
      <aside style={{ position: "relative", width: 420, maxWidth: "92vw", height: "100%", background: "#fff", boxShadow: "var(--shadow-lg)", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 22px", borderBottom: "1px solid var(--border-subtle)" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--gray-900)" }}>Event details</span>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "var(--text-muted)" }}><i className="fa-solid fa-xmark" /></button>
        </div>
        <div style={{ padding: 22, overflowY: "auto", display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ width: "100%", aspectRatio: "2 / 1", borderRadius: 10, overflow: "hidden", background: "var(--blue-50)", display: "grid", placeItems: "center" }}>
            {event.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={event.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : <i className="fa-solid fa-image" style={{ fontSize: 28, color: "var(--blue-100)" }} />}
          </div>
          <Detail label="Name">{event.title || "Untitled Event"}</Detail>
          <Detail label="Description">
            {desc ? (
              <>
                <span style={{ whiteSpace: "pre-wrap" }}>{more || !long ? desc : desc.slice(0, 220).trimEnd() + "…"}</span>
                {long && <button type="button" onClick={() => setMore((m) => !m)} style={{ display: "block", marginTop: 6, background: "none", border: "none", padding: 0, cursor: "pointer", color: "var(--t360-blue)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14 }}>{more ? "View less" : "View More"}</button>}
              </>
            ) : <span style={{ color: "var(--text-muted)" }}>No description</span>}
          </Detail>
          <Detail label="Location">{locationStr(event)}</Detail>
          <Detail label="Date and time">{fullRange(event)}</Detail>
        </div>
      </aside>
    </div>
  );
}
function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--gray-900)", marginBottom: 5 }}>{label}</div>
      <div style={{ fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--text-body)", lineHeight: 1.55 }}>{children}</div>
    </div>
  );
}

function LandingCard({ event, lp, landing, onEdit, onCopyUrl, onQr, onToggleActive, onRename, onDelete }: {
  event: EventRecord; lp: LandingPage | null; landing: string;
  onEdit: () => void; onCopyUrl: () => void; onQr: () => void;
  onToggleActive: (active: boolean) => void; onRename: () => void; onDelete: () => void;
}) {
  const [menu, setMenu] = React.useState(false);
  const active = lp?.status === "active";
  const title = lp?.title || `Default Landing Page for Event created at ${fmtCreated(event)}`;
  const activatedAt = lp?.updatedAt?.toDate?.();
  return (
    <div style={{ display: "flex", gap: 16, alignItems: "flex-start", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", background: "#fff", padding: "16px 18px" }}>
      <div style={{ flex: "none", width: 90, height: 66, borderRadius: 8, overflow: "hidden", background: "var(--blue-50)", display: "grid", placeItems: "center" }}>
        {event.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : <i className="fa-solid fa-image" style={{ color: "var(--blue-100)" }} />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--gray-900)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</p>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "7px 0" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, padding: "3px 10px", borderRadius: "var(--radius-pill)", ...(active ? { background: "#e6f6ef", color: "#1a7f52" } : { background: "var(--gray-100)", color: "var(--gray-800)" }) }}>{active ? "Active" : "Draft"}</span>
          <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>
            Event landing page {active && activatedAt ? `· Activated at ${activatedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : "· Draft"}
          </span>
        </div>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: 0, display: "flex", alignItems: "center", gap: 7 }}>
          <i className="fa-solid fa-circle-info" style={{ color: "var(--t360-blue)", fontSize: 12 }} />This landing page was created automatically when you created your event.
        </p>
      </div>
      <div style={{ flex: "none", display: "flex", gap: 8, position: "relative" }}>
        <button type="button" onClick={onEdit} style={outlineBtn}>Edit</button>
        <button type="button" onClick={() => setMenu((o) => !o)} aria-label="More" style={{ ...outlineBtn, width: 40, padding: "9px 0" }}><i className="fa-solid fa-ellipsis" /></button>
        {menu && (
          <>
            <div onClick={() => setMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
            <div style={{ position: "absolute", right: 0, top: "108%", zIndex: 31, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 190, overflow: "hidden", padding: "4px 0" }}>
              <MI icon="fa-link" onClick={() => { setMenu(false); onCopyUrl(); }}>Copy URL</MI>
              <MI icon="fa-qrcode" onClick={() => { setMenu(false); onQr(); }}>Share with QR code</MI>
              <MI icon={active ? "fa-toggle-off" : "fa-toggle-on"} onClick={() => { setMenu(false); onToggleActive(!active); }}>{active ? "Deactivate" : "Activate"}</MI>
              <MI icon="fa-i-cursor" onClick={() => { setMenu(false); onRename(); }}>Rename</MI>
              <MI icon="fa-trash" danger onClick={() => { setMenu(false); onDelete(); }}>Delete</MI>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const outlineBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", justifyContent: "center", appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)", color: "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "9px 18px", borderRadius: "var(--radius-md)", textDecoration: "none" };
const filledBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", appearance: "none", border: "none", cursor: "pointer", background: "var(--t360-blue)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "10px 20px", borderRadius: "var(--radius-md)", textDecoration: "none" };
