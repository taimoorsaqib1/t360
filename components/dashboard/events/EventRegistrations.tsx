"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  listAllRegistrations, listAllDeclines, listEvents, listTickets, listFormFields,
  type Registration, type EventDecline, type EventRecord,
} from "@/lib/events";
import { listContactListRecordsAll, createContactList, listSubscribers, createSubscriber, setListMembership } from "@/lib/db";
import { createCampaign, emptyCampaign } from "@/lib/campaigns";
import { InviteModal } from "./InviteModal";

const money = (n: number) => `$${(n ?? 0).toFixed(2)}`;

function fmtWhen(ts?: { toDate?: () => Date } | null): string {
  const d = ts?.toDate?.();
  if (!d) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + ", " + d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
}
function chip(kind: string): React.CSSProperties {
  if (kind === "paid" || kind === "registered") return { background: "#e6f6ef", color: "#1a7f52" };
  if (kind === "refunded" || kind === "cancelled") return { background: "#fdecea", color: "#b3261e" };
  if (kind === "pending") return { background: "#fff7ed", color: "#9a3412" };
  return { background: "var(--gray-100)", color: "var(--gray-800)" }; // free
}

export function EventRegistrations({ initialEvent, lockedEvent }: { initialEvent?: string; lockedEvent?: string }) {
  const locked = !!lockedEvent;
  const router = useRouter();
  const [drafting, setDrafting] = React.useState(false);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [regs, setRegs] = React.useState<Registration[] | null>(null);
  const [declines, setDeclines] = React.useState<EventDecline[]>([]);
  const [events, setEvents] = React.useState<EventRecord[]>([]);
  const [ticketName, setTicketName] = React.useState<Record<string, string>>({});
  const [fieldLabel, setFieldLabel] = React.useState<Record<string, string>>({});
  const [tab, setTab] = React.useState<"registered" | "declined">("registered");
  const [query, setQuery] = React.useState("");
  const [eventFilter, setEventFilter] = React.useState(lockedEvent || initialEvent || "all");
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);
  const [regStatus, setRegStatus] = React.useState("all");
  const [payStatus, setPayStatus] = React.useState("all");
  const [expanded, setExpanded] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    (async () => {
      const rs = await listAllRegistrations();
      const evs = await listEvents().catch(() => [] as EventRecord[]);
      const ids = [...new Set(rs.map((r) => r.eventId))];
      const [tkLists, flLists] = await Promise.all([
        Promise.all(ids.map((id) => listTickets(id).catch(() => []))),
        Promise.all(ids.map((id) => listFormFields(id).catch(() => []))),
      ]);
      const tn: Record<string, string> = {};
      tkLists.flat().forEach((t) => { tn[t.id] = t.name; });
      const fl: Record<string, string> = {};
      flLists.flat().forEach((f) => { fl[f.id] = f.label; });
      const dcs = await listAllDeclines().catch(() => []);
      setTicketName(tn); setFieldLabel(fl); setEvents(evs); setDeclines(dcs); setRegs(rs);
    })().catch(() => setRegs([]));
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const eventTitle = (id: string) => events.find((e) => e.id === id)?.title || "Untitled Event";
  const withRegs = React.useMemo(() => {
    const ids = new Set([...(regs ?? []).map((r) => r.eventId), ...declines.map((d) => d.eventId)]);
    return events.filter((e) => ids.has(e.id));
  }, [events, regs, declines]);

  const q = query.trim().toLowerCase();
  const registered = (regs ?? []).filter((r) => {
    if (eventFilter !== "all" && r.eventId !== eventFilter) return false;
    if (regStatus !== "all" && (r.registrationStatus ?? "registered") !== regStatus) return false;
    if (payStatus !== "all" && (r.paymentStatus ?? "free") !== payStatus) return false;
    if (q && ![r.firstName, r.lastName, r.email].filter(Boolean).join(" ").toLowerCase().includes(q)) return false;
    return true;
  });
  const filteredDeclines = declines.filter((d) => {
    if (eventFilter !== "all" && d.eventId !== eventFilter) return false;
    if (q && ![d.firstName, d.lastName, d.email].filter(Boolean).join(" ").toLowerCase().includes(q)) return false;
    return true;
  });

  // Pagination (applies to whichever tab is active).
  const activeRows = tab === "registered" ? registered.length : filteredDeclines.length;
  const totalPages = Math.max(1, Math.ceil(activeRows / pageSize));
  const curPage = Math.min(page, totalPages - 1);
  const pageReg = registered.slice(curPage * pageSize, curPage * pageSize + pageSize);
  const pageDec = filteredDeclines.slice(curPage * pageSize, curPage * pageSize + pageSize);
  const resetPage = () => setPage(0);

  // Build (or reuse) a "Registrants, <event>" list, file the registrants into
  // it, create a draft campaign targeting it, and open the campaign wizard.
  async function draftCampaign() {
    if (eventFilter === "all") return;
    const title = eventTitle(eventFilter);
    const seen = new Set<string>();
    const recips = registered.filter((r) => { const k = (r.email || "").toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; });
    if (recips.length === 0) { setNotice("No registrants to add."); return; }
    setDrafting(true);
    setNotice(null);
    try {
      const listName = `Registrants, ${title}`.slice(0, 90);
      const allLists = await listContactListRecordsAll();
      const existing = allLists.find((l) => !l.deleted && l.name.trim().toLowerCase() === listName.toLowerCase());
      const listId = existing ? existing.id : await createContactList({ name: listName });
      const subs = await listSubscribers();
      const byEmail = new Map(subs.map((s) => [(s.email || "").toLowerCase(), s]));
      await Promise.allSettled(recips.map(async (r) => {
        const ex = byEmail.get(r.email.toLowerCase());
        if (ex) return setListMembership(ex.id, listId, true);
        return createSubscriber({ firstName: r.firstName, lastName: r.lastName, name: `${r.firstName} ${r.lastName}`.trim(), email: r.email, languageCombination: "", source: "Event", status: "subscribed", lists: [listId] });
      }));
      const campaignId = await createCampaign({ ...emptyCampaign(), name: listName, subject: `News about ${title}`, targetLists: [listId], status: "draft" });
      router.push(`/dashboard/campaigns/new?id=${campaignId}`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not create the campaign.");
      setDrafting(false);
    }
  }

  function exportCsv() {
    const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    let header: string[]; let rows: string[][]; let file: string;
    if (tab === "declined") {
      header = ["First name", "Last name", "Email", "Event", "Decline reason", "Comments", "Decline date"];
      rows = filteredDeclines.map((d) => [d.firstName, d.lastName, d.email, eventTitle(d.eventId), d.reason, d.comments ?? "", fmtWhen(d.createdAt)]);
      file = "declined.csv";
    } else {
      header = ["First name", "Last name", "Email", "Registration date", "Registration status", "Payment status", "Event", "Tickets", "Total", "Promo", "Answers"];
      rows = registered.map((r) => {
        const answers = Object.entries(r.customAnswers || {}).map(([k, v]) => `${fieldLabel[k] || k} = ${Array.isArray(v) ? v.join(" / ") : v}`).join(" | ");
        return [r.firstName, r.lastName, r.email, fmtWhen(r.createdAt), r.registrationStatus ?? "registered", r.paymentStatus ?? "free", eventTitle(r.eventId), ticketName[r.ticketId] || "", (r.paymentStatus ?? "free") === "free" ? "Free" : money(r.amountPaid || 0), r.promoCodeUsed ?? "", answers];
      });
      file = "registrants.csv";
    }
    const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = file; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: "0 0 14px" }}>{tab === "registered" ? "Registrants" : "Declined invitations"}</h2>

      {/* Registered / Declined sub-toggle */}
      <div style={{ display: "inline-flex", gap: 4, padding: 4, background: "var(--gray-100)", borderRadius: "var(--radius-pill)", marginBottom: 16 }}>
        {(["registered", "declined"] as const).map((t) => {
          const on = tab === t;
          return <button key={t} onClick={() => { setTab(t); resetPage(); }} style={{ appearance: "none", border: "none", cursor: on ? "default" : "pointer", background: on ? "#fff" : "transparent", color: on ? "var(--t360-blue)" : "var(--text-muted)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, padding: "7px 18px", borderRadius: "var(--radius-pill)", boxShadow: on ? "var(--shadow-sm)" : "none" }}>{t === "registered" ? "Registered" : "Declined"}</button>;
        })}
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", marginRight: 4 }}>
          {tab === "registered" ? `${registered.length} registrant${registered.length === 1 ? "" : "s"}` : `${filteredDeclines.length} decline${filteredDeclines.length === 1 ? "" : "s"}`}
        </span>
        {tab === "registered" && (
          <>
            <select value={regStatus} onChange={(e) => { setRegStatus(e.target.value); resetPage(); }} style={{ ...ctrl, cursor: "pointer" }}>
              <option value="all">Registration status</option>
              <option value="registered">Registered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select value={payStatus} onChange={(e) => { setPayStatus(e.target.value); resetPage(); }} style={{ ...ctrl, cursor: "pointer" }}>
              <option value="all">Payment status</option>
              <option value="paid">Paid</option>
              <option value="free">Free</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
            </select>
          </>
        )}
        {!locked && (
          <select value={eventFilter} onChange={(e) => { setEventFilter(e.target.value); resetPage(); }} style={{ ...ctrl, cursor: "pointer" }}>
            <option value="all">All events</option>
            {withRegs.map((e) => <option key={e.id} value={e.id}>{e.title || "Untitled Event"}</option>)}
          </select>
        )}
        <button type="button" onClick={exportCsv} disabled={tab === "registered" ? registered.length === 0 : filteredDeclines.length === 0} style={{ ...ctrl, cursor: (tab === "registered" ? registered.length : filteredDeclines.length) ? "pointer" : "default", opacity: (tab === "registered" ? registered.length : filteredDeclines.length) ? 1 : 0.5, fontFamily: "var(--font-display)", fontWeight: 700 }}>
          <i className="fa-solid fa-arrow-up-from-bracket" style={{ marginRight: 7, fontSize: 12 }} />Export
        </button>
        <button type="button" onClick={() => { setRegs(null); load(); }} style={{ ...ctrl, cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700 }}>
          <i className="fa-solid fa-arrows-rotate" style={{ marginRight: 7, fontSize: 12 }} />Refresh
        </button>
        {!locked && eventFilter !== "all" && (
          <button type="button" onClick={() => setInviteOpen(true)} style={{ ...ctrl, cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--t360-blue)" }}>
            <i className="fa-solid fa-user-plus" style={{ marginRight: 7, fontSize: 12 }} />Invite
          </button>
        )}
        {!locked && tab === "registered" && eventFilter !== "all" && (
          <button type="button" onClick={draftCampaign} disabled={drafting || registered.length === 0} style={{ ...ctrl, cursor: drafting || !registered.length ? "default" : "pointer", opacity: drafting || !registered.length ? 0.5 : 1, background: "var(--t360-blue)", color: "#fff", border: "1.5px solid var(--t360-blue)", fontFamily: "var(--font-display)", fontWeight: 700 }}>
            <i className="fa-solid fa-paper-plane" style={{ marginRight: 7, fontSize: 12 }} />{drafting ? "Preparing..." : "Draft campaign to these registrants"}
          </button>
        )}
        <input value={query} onChange={(e) => { setQuery(e.target.value); resetPage(); }} placeholder="Search by name or email" style={{ ...ctrl, flex: 1, minWidth: 200 }} />
      </div>

      {notice && (
        <div style={{ margin: "0 0 14px", padding: "10px 14px", borderRadius: 10, background: "#fdecea", color: "#b3261e", fontFamily: "var(--font-body)", fontSize: 13.5 }}>
          {notice} <button onClick={() => setNotice(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", textDecoration: "underline", marginLeft: 8 }}>dismiss</button>
        </div>
      )}

      {/* Table */}
      {tab === "declined" ? (
        <Table
          headers={["First Name", "Last Name", "Email address", "Event", "Decline reason", "Comments", "Decline date"]}
          empty="No declined invitations to show."
          rows={pageDec.map((d) => (
            <tr key={d.id} style={{ borderTop: "1px solid var(--border-subtle)" }}>
              <td style={td}>{d.firstName || "—"}</td>
              <td style={td}>{d.lastName || "—"}</td>
              <td style={{ ...td, color: "var(--text-muted)" }}>{d.email}</td>
              <td style={{ ...td, maxWidth: 180 }}><span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600 }} title={eventTitle(d.eventId)}>{eventTitle(d.eventId)}</span></td>
              <td style={td}>{d.reason}</td>
              <td style={{ ...td, color: "var(--text-muted)", maxWidth: 220 }}>{d.comments || "—"}</td>
              <td style={{ ...td, whiteSpace: "nowrap", color: "var(--text-muted)" }}>{fmtWhen(d.createdAt)}</td>
            </tr>
          ))}
        />
      ) : regs === null ? (
        <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading...</p>
      ) : registered.length === 0 ? (
        <Table headers={REG_HEADERS} empty="No registrants to be shown." rows={[]} />
      ) : (
        <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={tableStyle}>
              <thead><tr style={{ background: "var(--gray-50)", textAlign: "left" }}>{[...REG_HEADERS, ""].map((h) => <th key={h} style={thStyle}>{h}</th>)}</tr></thead>
              <tbody>
                {pageReg.map((r) => {
                  const open = expanded === r.id;
                  const rStat = r.registrationStatus ?? "registered";
                  const pStat = r.paymentStatus ?? "free";
                  return (
                    <React.Fragment key={r.id}>
                      <tr style={{ borderTop: "1px solid var(--border-subtle)", cursor: "pointer" }} onClick={() => setExpanded(open ? null : r.id)}>
                        <td style={td}>{r.firstName || "—"}</td>
                        <td style={td}>{r.lastName || "—"}</td>
                        <td style={{ ...td, color: "var(--text-muted)" }}>{r.email}</td>
                        <td style={{ ...td, maxWidth: 200 }}><span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600 }} title={eventTitle(r.eventId)}>{eventTitle(r.eventId)}</span></td>
                        <td style={{ ...td, whiteSpace: "nowrap", color: "var(--text-muted)" }}>{fmtWhen(r.createdAt)}</td>
                        <td style={td}><Badge label={rStat} styleObj={chip(rStat)} /></td>
                        <td style={td}><Badge label={pStat} styleObj={chip(pStat)} /></td>
                        <td style={td}>{ticketName[r.ticketId] || "—"}</td>
                        <td style={{ ...td, fontWeight: 700 }}>{pStat === "free" ? "Free" : money(r.amountPaid || 0)}</td>
                        <td style={td}><i className={`fa-solid fa-chevron-${open ? "up" : "down"}`} style={{ fontSize: 11, color: "var(--text-muted)" }} /></td>
                      </tr>
                      {open && (
                        <tr style={{ background: "var(--gray-50)" }}>
                          <td colSpan={REG_HEADERS.length + 1} style={{ padding: "14px 18px" }}>
                            <Detail r={r} fieldLabel={fieldLabel} eventTitle={eventTitle} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pager */}
      {activeRows > 0 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 14 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>
            Show
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); resetPage(); }} style={{ ...ctrl, padding: "7px 10px", cursor: "pointer" }}>
              {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>
            <span>Page {curPage + 1} of {totalPages}</span>
            <button type="button" onClick={() => setPage(Math.max(0, curPage - 1))} disabled={curPage <= 0} style={{ ...ctrl, width: 40, cursor: curPage <= 0 ? "default" : "pointer", opacity: curPage <= 0 ? 0.4 : 1 }} aria-label="Previous"><i className="fa-solid fa-arrow-left" /></button>
            <button type="button" onClick={() => setPage(Math.min(totalPages - 1, curPage + 1))} disabled={curPage >= totalPages - 1} style={{ ...ctrl, width: 40, cursor: curPage >= totalPages - 1 ? "default" : "pointer", opacity: curPage >= totalPages - 1 ? 0.4 : 1 }} aria-label="Next"><i className="fa-solid fa-arrow-right" /></button>
          </div>
        </div>
      )}

      {inviteOpen && eventFilter !== "all" && (
        <InviteModal eventId={eventFilter} eventTitle={eventTitle(eventFilter)} onClose={() => setInviteOpen(false)} />
      )}
    </div>
  );
}

const REG_HEADERS = ["First name", "Last name", "Email", "Event", "Registration date", "Registration status", "Payment status", "Tickets", "Total"];

function Table({ headers, rows, empty }: { headers: string[]; rows: React.ReactNode[]; empty: string }) {
  return (
    <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={tableStyle}>
          <thead><tr style={{ background: "var(--gray-50)", textAlign: "left" }}>{headers.map((h) => <th key={h} style={thStyle}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={headers.length} style={{ padding: "36px 14px", textAlign: "center", fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>{empty}</td></tr>
            ) : rows}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function Badge({ label, styleObj }: { label: string; styleObj: React.CSSProperties }) {
  return <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, padding: "3px 10px", borderRadius: "var(--radius-pill)", textTransform: "capitalize", ...styleObj }}>{label}</span>;
}
function Detail({ r, fieldLabel, eventTitle }: { r: Registration; fieldLabel: Record<string, string>; eventTitle: (id: string) => string }) {
  const answers = Object.entries(r.customAnswers || {}).filter(([, v]) => v !== "" && !(Array.isArray(v) && v.length === 0));
  const bundles = Object.entries(r.linkedEventSelections || {});
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px 26px", fontFamily: "var(--font-body)", fontSize: 13 }}>
      <Line label="Phone" value={r.phone || "—"} />
      {r.promoCodeUsed && <Line label="Promo code" value={r.promoCodeUsed} />}
      {r.paymentMethod && <Line label="Payment method" value={r.paymentMethod === "mock" ? "Card (sandbox)" : r.paymentMethod} />}
      {bundles.map(([tid, eid]) => <Line key={tid} label="Bundle course" value={eventTitle(eid)} />)}
      {answers.map(([k, v]) => <Line key={k} label={fieldLabel[k] || k} value={Array.isArray(v) ? v.join(", ") : String(v)} />)}
    </div>
  );
}
function Line({ label, value }: { label: string; value: string }) {
  return <div><div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, letterSpacing: ".03em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</div><div style={{ color: "var(--gray-900)" }}>{value}</div></div>;
}

const ctrl: React.CSSProperties = { fontFamily: "var(--font-body)", fontSize: 14, padding: "9px 13px", borderRadius: "var(--radius-md)", border: "1.5px solid var(--border-default)", outline: "none", background: "#fff", color: "var(--gray-800)" };
const tableStyle: React.CSSProperties = { width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-body)", fontSize: 13.5 };
const thStyle: React.CSSProperties = { padding: "11px 14px", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, letterSpacing: ".02em", textTransform: "uppercase", color: "var(--text-muted)", whiteSpace: "nowrap" };
const td: React.CSSProperties = { padding: "12px 14px", verticalAlign: "top", color: "var(--gray-900)" };
