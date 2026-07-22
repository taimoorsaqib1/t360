"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  listEventsAll, listAllRegistrations, listTickets, duplicateEvent, updateEvent, trashEvent, restoreEvent, deleteEvent,
  type EventRecord, type Registration, type Ticket,
} from "@/lib/events";

const TRASH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/* Start-date line like "Aug 18, 2026 at 5.30pm MDT" (colon-free time). */
function startLine(e: EventRecord): string {
  if (!e.startDate) return "Date to be set";
  const [y, m, d] = e.startDate.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  let time = "";
  if (e.startTime) {
    const [h, min] = e.startTime.split(":").map(Number);
    const ap = h >= 12 ? "pm" : "am";
    time = ` at ${((h + 11) % 12) + 1}.${String(min ?? 0).padStart(2, "0")}${ap}`;
  }
  let tz = "";
  try {
    tz = new Intl.DateTimeFormat("en-US", { timeZone: e.timezone || "America/Denver", timeZoneName: "short" })
      .formatToParts(new Date(`${e.startDate}T12:00:00`)).find((p) => p.type === "timeZoneName")?.value || "";
  } catch { /* ignore */ }
  return `Start date ${date}${time}${tz ? ` ${tz}` : ""}`;
}
function daysUntil(e: EventRecord): number | null {
  if (!e.startDate) return null;
  const [y, m, d] = e.startDate.split("-").map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1).getTime();
  return Math.ceil((start - Date.now()) / (24 * 60 * 60 * 1000));
}

const STATUS_STYLE: Record<string, React.CSSProperties> = {
  active: { background: "#e6f6ef", color: "#1a7f52" },
  draft: { background: "var(--gray-100)", color: "var(--gray-800)" },
  cancelled: { background: "#fdecea", color: "#b3261e" },
};

export function EventsList() {
  const router = useRouter();
  const [events, setEvents] = React.useState<EventRecord[] | null>(null);
  const [regs, setRegs] = React.useState<Registration[]>([]);
  const [kindByTicket, setKindByTicket] = React.useState<Record<string, string>>({});
  const [status, setStatus] = React.useState("all");
  const [sort, setSort] = React.useState("modified");
  const [query, setQuery] = React.useState("");
  const [menuId, setMenuId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [now, setNow] = React.useState(0);

  const load = React.useCallback(() => {
    (async () => {
      const all = await listEventsAll();
      // Auto-purge events sitting in Trash longer than 30 days.
      const expired = all.filter((e) => e.deleted && e.deletedAt?.toDate && (Date.now() - e.deletedAt.toDate().getTime() > TRASH_TTL_MS));
      if (expired.length) await Promise.allSettled(expired.map((e) => deleteEvent(e.id)));
      const gone = new Set(expired.map((e) => e.id));
      const evs = all.filter((e) => !gone.has(e.id));
      const rs = await listAllRegistrations().catch(() => []);
      const tkLists = await Promise.all(evs.filter((e) => !e.deleted).map((e) => listTickets(e.id).catch(() => [] as Ticket[])));
      const kb: Record<string, string> = {};
      tkLists.flat().forEach((t) => { kb[t.id] = t.kind; });
      setNow(Date.now());
      setKindByTicket(kb); setRegs(rs); setEvents(evs);
    })().catch(() => setEvents([]));
  }, []);
  React.useEffect(() => { load(); }, [load]);

  const stats = (id: string) => {
    const forEvent = regs.filter((r) => r.eventId === id);
    const tickets = forEvent.filter((r) => kindByTicket[r.ticketId] !== "addon").length;
    const addons = forEvent.filter((r) => kindByTicket[r.ticketId] === "addon").length;
    return { registrations: forEvent.length, tickets, addons };
  };

  const q = query.trim().toLowerCase();
  const inTrash = status === "deleted";
  const trashedCount = (events ?? []).filter((e) => e.deleted).length;
  const filtered = (events ?? [])
    .filter((e) => (inTrash ? !!e.deleted : !e.deleted && (status === "all" || e.status === status)) && (!q || (e.title || "").toLowerCase().includes(q)))
    .sort((a, b) => {
      if (sort === "created") return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
      if (sort === "start") return (a.startDate || "").localeCompare(b.startDate || "");
      if (sort === "title") return (a.title || "").localeCompare(b.title || "");
      return (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0); // last modified
    });

  // ── Menu actions ──
  async function duplicate(e: EventRecord) {
    setMenuId(null); setBusy(true); setNotice(null);
    try { await duplicateEvent(e.id); setNotice(`Duplicated "${e.title}" to a new draft.`); load(); }
    catch (err) { setNotice(err instanceof Error ? err.message : "Could not duplicate the event."); }
    finally { setBusy(false); }
  }
  async function trash(e: EventRecord) {
    setMenuId(null);
    if (!window.confirm(`Delete "${e.title}"? It moves to Trash and is permanently removed after 30 days.`)) return;
    await trashEvent(e.id); setNotice(`Moved "${e.title}" to Trash.`); load();
  }
  async function restore(e: EventRecord) { await restoreEvent(e.id); setNotice(`Restored "${e.title}".`); load(); }
  async function deleteForever(e: EventRecord) {
    if (!window.confirm(`Permanently delete "${e.title}"? This cannot be undone.`)) return;
    await deleteEvent(e.id); setNotice(`Permanently deleted "${e.title}".`); load();
  }
  async function rename(e: EventRecord) {
    setMenuId(null);
    const name = prompt("Rename event", e.title);
    if (!name || name.trim() === e.title) return;
    await updateEvent(e.id, { title: name.trim() });
    load();
  }
  async function cancel(e: EventRecord) {
    setMenuId(null);
    if (!window.confirm(`Cancel "${e.title}"? Its registration page will stop accepting sign ups.`)) return;
    await updateEvent(e.id, { status: "cancelled" });
    load();
  }
  function share(e: EventRecord) {
    setMenuId(null);
    const url = `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/events/${e.slug}`;
    navigator.clipboard?.writeText(url).then(() => setNotice("Landing page link copied.")).catch(() => setNotice(url));
  }

  return (
    <div>
      {/* Filters */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 18 }}>
        {!inTrash && (
          <>
            <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ ...ctrl, cursor: "pointer" }}>
              <option value="all">Status</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ ...ctrl, cursor: "pointer" }}>
              <option value="modified">Last modified</option>
              <option value="created">Date created</option>
              <option value="start">Start date</option>
              <option value="title">Title</option>
            </select>
          </>
        )}
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={inTrash ? "Search trash" : "Search events"} style={{ ...ctrl, flex: 1, minWidth: 220 }} />
        <button
          type="button"
          onClick={() => { setStatus(inTrash ? "all" : "deleted"); setQuery(""); }}
          style={{ ...ctrl, cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 8, ...(inTrash ? { background: "var(--t360-blue)", color: "#fff", border: "1.5px solid var(--t360-blue)" } : { color: "var(--gray-800)" }) }}
        >
          <i className={`fa-solid ${inTrash ? "fa-arrow-left" : "fa-trash"}`} style={{ fontSize: 12 }} />
          {inTrash ? "Back to events" : `Trash${trashedCount ? ` (${trashedCount})` : ""}`}
        </button>
      </div>

      {notice && (
        <div style={{ margin: "0 0 14px", padding: "10px 14px", borderRadius: 10, background: "#e6f6ef", color: "#1a7f52", fontFamily: "var(--font-body)", fontSize: 13.5 }}>
          {notice} <button onClick={() => setNotice(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", textDecoration: "underline", marginLeft: 8 }}>dismiss</button>
        </div>
      )}

      {events === null ? (
        <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading...</p>
      ) : filtered.length === 0 ? (
        <div style={{ border: "1.5px dashed var(--border-default)", borderRadius: "var(--radius-lg)", padding: "48px 24px", textAlign: "center", background: "var(--gray-50)" }}>
          <i className={`fa-${inTrash ? "solid fa-trash" : "regular fa-calendar-plus"}`} style={{ fontSize: 30, color: "var(--text-muted)" }} />
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17, color: "var(--gray-900)", margin: "14px 0 4px" }}>{inTrash ? "Trash is empty" : `No events${status !== "all" ? ` with status ${status}` : " yet"}`}</p>
          {inTrash ? (
            <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: 0 }}>Deleted events appear here for 30 days, then are permanently removed.</p>
          ) : (
            <Link href="/dashboard/events/new" style={{ color: "var(--t360-blue)", fontFamily: "var(--font-display)", fontWeight: 700 }}>Create an event</Link>
          )}
        </div>
      ) : (
        <div style={{ border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", overflow: "visible", background: "#fff" }}>
          {filtered.map((e, i) => {
            const s = stats(e.id);
            const dleft = daysUntil(e);
            const report = `/dashboard/events/${e.id}?tab=reporting`;
            return (
              <div key={e.id} style={{ display: "flex", gap: 16, alignItems: "flex-start", padding: "18px 20px", borderTop: i ? "1px solid var(--border-subtle)" : "none" }}>
                {/* Thumbnail */}
                <div style={{ flex: "none", width: 88, height: 66, borderRadius: 8, overflow: "hidden", background: "var(--blue-50)", display: "grid", placeItems: "center" }}>
                  {e.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : <i className="fa-solid fa-image" style={{ color: "var(--blue-100)" }} />}
                </div>

                {/* Main */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link href={`/dashboard/events/${e.id}`} style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--gray-900)", textDecoration: "none", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.title || "Untitled Event"}</Link>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "8px 0" }}>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, padding: "3px 11px", borderRadius: "var(--radius-pill)", textTransform: "capitalize", ...(STATUS_STYLE[e.status] ?? STATUS_STYLE.draft) }}>{e.status}</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-pill)", padding: "3px 11px", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 11.5, color: "var(--gray-800)" }}><i className="fa-regular fa-calendar-check" style={{ fontSize: 11 }} />Event</span>
                    <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>{startLine(e)}</span>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>
                    {inTrash ? (
                      (() => { const dl = Math.max(0, 30 - Math.floor(((now || (e.deletedAt?.toDate?.().getTime() ?? 0)) - (e.deletedAt?.toDate?.().getTime() ?? 0)) / 86400000)); return <span style={{ color: dl <= 5 ? "#b3261e" : "var(--text-muted)" }}>In Trash · {dl} day{dl === 1 ? "" : "s"} left before permanent deletion</span>; })()
                    ) : (
                      <>
                        <Link href={report} style={statLink}>{s.registrations} registrations</Link><Dot />
                        <Link href={report} style={statLink}>{s.tickets} tickets</Link><Dot />
                        <Link href={report} style={statLink}>{s.addons} add ons</Link><Dot />
                        <span>{dleft == null ? "Date to be set" : dleft > 0 ? `${dleft} day${dleft === 1 ? "" : "s"} until event` : "Event has passed"}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ flex: "none", display: "flex", gap: 8, position: "relative" }}>
                  {inTrash ? (
                    <>
                      <button type="button" onClick={() => restore(e)} style={manageBtn}><i className="fa-solid fa-rotate-left" style={{ marginRight: 7, fontSize: 12 }} />Restore</button>
                      <button type="button" onClick={() => deleteForever(e)} style={{ ...manageBtn, color: "#b3261e", borderColor: "#f5c2c0" }}>Delete forever</button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => router.push(`/dashboard/events/${e.id}`)} style={manageBtn}>Manage</button>
                      <button type="button" onClick={() => setMenuId(menuId === e.id ? null : e.id)} aria-label="More" style={dotsBtn}><i className="fa-solid fa-ellipsis" /></button>
                      {menuId === e.id && (
                        <>
                          <div onClick={() => setMenuId(null)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
                          <div style={{ position: "absolute", right: 0, top: "108%", zIndex: 31, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 190, overflow: "hidden", padding: "4px 0" }}>
                            <MI icon="fa-pen" onClick={() => { setMenuId(null); router.push(`/dashboard/events/${e.id}/edit`); }}>Edit</MI>
                            <MI icon="fa-table-cells-large" onClick={() => { setMenuId(null); router.push(`/dashboard/events/${e.id}/landing-page`); }}>Landing page</MI>
                            <MI icon="fa-clone" onClick={() => duplicate(e)}>Duplicate</MI>
                            <MI icon="fa-chart-simple" onClick={() => { setMenuId(null); router.push(report); }}>Reporting</MI>
                            <Sep />
                            <MI icon="fa-share-nodes" onClick={() => share(e)}>Share</MI>
                            <MI icon="fa-i-cursor" onClick={() => rename(e)}>Rename</MI>
                            <MI icon="fa-user-plus" onClick={() => { setMenuId(null); window.open(`/events/${e.slug}/register`, "_blank", "noopener,noreferrer"); }}>Register someone</MI>
                            <Sep />
                            <MI icon="fa-ban" onClick={() => cancel(e)}>Cancel</MI>
                            <MI icon="fa-trash" danger onClick={() => trash(e)}>Delete</MI>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {busy && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", marginTop: 12 }}>Working...</p>}
    </div>
  );
}

function Dot() { return <span style={{ color: "var(--border-default)" }}>·</span>; }
function Sep() { return <div style={{ borderTop: "1px solid var(--border-subtle)", margin: "4px 0" }} />; }
function MI({ icon, children, onClick, danger }: { icon: string; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} style={{ width: "100%", display: "flex", alignItems: "center", gap: 11, padding: "9px 16px", border: "none", background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)", fontSize: 14, color: danger ? "#b3261e" : "var(--gray-800)" }}
      onMouseEnter={(ev) => (ev.currentTarget.style.background = "var(--gray-50)")}
      onMouseLeave={(ev) => (ev.currentTarget.style.background = "#fff")}
    >
      <i className={`fa-solid ${icon}`} style={{ width: 15, fontSize: 12, color: danger ? "#b3261e" : "var(--text-muted)" }} />{children}
    </button>
  );
}

const ctrl: React.CSSProperties = { fontFamily: "var(--font-body)", fontSize: 14, padding: "9px 13px", borderRadius: "var(--radius-md)", border: "1.5px solid var(--border-default)", outline: "none", background: "#fff", color: "var(--gray-800)" };
const statLink: React.CSSProperties = { color: "var(--t360-blue)", textDecoration: "none", fontWeight: 600 };
const manageBtn: React.CSSProperties = { appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--t360-blue)", color: "var(--t360-blue)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "9px 20px", borderRadius: "var(--radius-md)" };
const dotsBtn: React.CSSProperties = { appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)", color: "var(--gray-800)", width: 40, borderRadius: "var(--radius-md)", fontSize: 15 };
