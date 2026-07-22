"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  listCampaignsAll,
  trashCampaign,
  restoreCampaign,
  deleteCampaign,
  createCampaign,
  updateCampaign,
  type Campaign,
  type CampaignInput,
} from "@/lib/campaigns";
import { trashDaysLeft, listContactListRecords } from "@/lib/db";

const MAROON = "#8a1f2b";

export default function CampaignsPage() {
  const router = useRouter();
  const [items, setItems] = React.useState<Campaign[] | null>(null);
  const [listNames, setListNames] = React.useState<Record<string, string>>({ all: "All Contacts" });
  const [tab, setTab] = React.useState<"active" | "trash">("active");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  const load = React.useCallback(() => {
    listCampaignsAll()
      .then(setItems)
      .catch(() => setItems([]));
    listContactListRecords()
      .then((recs) => setListNames({ all: "All Contacts", ...Object.fromEntries(recs.map((r) => [r.id, r.name])) }))
      .catch(() => {});
  }, []);
  React.useEffect(load, [load]);

  const all = items ?? [];
  const q = query.trim().toLowerCase();
  const visible = all
    .filter((c) => (tab === "trash" ? c.deleted : !c.deleted))
    .filter((c) => !q || [c.name, c.subject].filter(Boolean).join(" ").toLowerCase().includes(q));

  const sentPct = (() => {
    const active = all.filter((c) => !c.deleted);
    if (!active.length) return 0;
    return Math.round((active.filter((c) => c.status === "sent").length / active.length) * 100);
  })();

  async function onTrash(id: string) {
    await trashCampaign(id);
    load();
  }
  async function onRestore(id: string) {
    await restoreCampaign(id);
    load();
  }
  async function onDeleteForever(id: string) {
    if (!confirm("Delete this campaign forever? This cannot be undone.")) return;
    await deleteCampaign(id);
    load();
  }
  async function onRename(c: Campaign) {
    const name = prompt("Rename campaign", c.name);
    if (!name || name.trim() === c.name) return;
    await updateCampaign(c.id, { name: name.trim() });
    load();
  }
  async function onMarkSent(c: Campaign) {
    // Test helper: flip a draft/scheduled campaign to "sent" with sample stats
    // so the sent row + analytics can be previewed without real SMTP sending.
    const total = c.stats?.totalContacts || 500;
    await updateCampaign(c.id, {
      status: "sent",
      sentAt: new Date().toISOString(),
      stats: { totalContacts: total, sent: total, openRate: 0.1746, clickRate: 0.002 },
    });
    load();
  }
  async function onCopy(c: Campaign) {
    const src = { ...c } as Record<string, unknown>;
    ["id", "deleted", "deletedAt", "createdAt", "updatedAt", "sentAt"].forEach((k) => delete src[k]);
    src.name = `${c.name} (Copy)`;
    src.status = "draft";
    src.scheduledAt = "";
    src.stats = { totalContacts: 0, sent: 0, openRate: 0, clickRate: 0 };
    await createCampaign(src as CampaignInput);
    load();
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--gray-900)", margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
            Campaigns
            <i className="fa-solid fa-circle-info" style={{ fontSize: 15, color: "var(--text-muted)" }} title="Create, design, and send email campaigns to your Distribution List." />
          </h1>
          <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 220, height: 7, background: "var(--gray-100)", borderRadius: 999, overflow: "hidden" }}>
              <div style={{ width: `${sentPct}%`, height: "100%", background: "var(--t360-teal)", transition: "width var(--dur-base)" }} />
            </div>
            <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>{sentPct}% sent</span>
          </div>
        </div>

        <CreateButton href="/dashboard/campaigns/new" icon="fa-solid fa-plus">Create Campaign</CreateButton>
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "22px 0 16px", flexWrap: "wrap" }}>
        <Pill active={tab === "active"} onClick={() => setTab("active")} icon="fa-solid fa-list">
          List
        </Pill>
        <Pill active={tab === "trash"} onClick={() => setTab("trash")} icon="fa-solid fa-trash-can">
          Trash
        </Pill>
        <div style={{ flex: 1 }} />
        <div style={{ position: "relative" }}>
          <i className="fa-solid fa-magnifying-glass" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 13 }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search campaigns"
            style={{ fontFamily: "var(--font-body)", fontSize: 14, padding: "10px 14px 10px 36px", borderRadius: "var(--radius-pill)", border: "1.5px solid var(--border-default)", outline: "none", minWidth: 240 }}
          />
        </div>
      </div>

      {/* Table */}
      {items === null ? (
        <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>
      ) : visible.length === 0 ? (
        <EmptyState tab={tab} onCreate={() => router.push("/dashboard/campaigns/new")} />
      ) : (
        <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}>
          <CampaignHeader />
          {visible.map((c, i) => (
            <CampaignRow
              key={c.id}
              c={c}
              first={i === 0}
              last={i === visible.length - 1}
              listNames={listNames}
              trashMode={tab === "trash"}
              checked={selected.has(c.id)}
              onCheck={(v) => setSelected((p) => { const n = new Set(p); v ? n.add(c.id) : n.delete(c.id); return n; })}
              onTrash={() => onTrash(c.id)}
              onRestore={() => onRestore(c.id)}
              onDeleteForever={() => onDeleteForever(c.id)}
              onRename={() => onRename(c)}
              onCopy={() => onCopy(c)}
              onMarkSent={() => onMarkSent(c)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const ROW_GRID = "24px minmax(230px, 2.2fr) minmax(110px, 1fr) 76px minmax(160px, 1.4fr) 128px";

function fmtStamp(d: Date): string {
  const date = d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }).replace(":", ".");
  return `${date} ${time}`;
}
function fmtDT(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : fmtStamp(d);
}
function fmtTs(ts?: { toDate?: () => Date } | null): string {
  const d = ts?.toDate?.();
  return d ? fmtStamp(d) : "";
}

function CampaignHeader() {
  const h: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--text-muted)" };
  return (
    <div style={{ display: "grid", gridTemplateColumns: ROW_GRID, gap: 14, alignItems: "center", padding: "12px 18px", borderBottom: "1px solid var(--border-subtle)", background: "var(--gray-50)", borderRadius: "var(--radius-lg) var(--radius-lg) 0 0" }}>
      <span />
      <span style={{ ...h, display: "inline-flex", alignItems: "center", gap: 7 }}>Campaign <i className="fa-solid fa-sort" style={{ fontSize: 11, opacity: 0.6 }} /></span>
      <span style={h}>Subject</span>
      <span style={h}>Target</span>
      <span style={h}>Details</span>
      <span style={{ ...h, textAlign: "right" }}>Actions</span>
    </div>
  );
}

/* Dark hover popover with the sender details for a campaign. */
function DetailsLink({ c, editHref }: { c: Campaign; editHref: string }) {
  const [show, setShow] = React.useState(false);
  return (
    <span style={{ position: "relative", display: "inline-block" }} onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      <span style={{ fontFamily: "var(--font-body)", fontSize: 13, fontStyle: "italic", color: "var(--text-muted)" }}>
        Campaign Details <Link href={editHref} style={{ color: "var(--t360-blue)", textDecoration: "none" }}>here</Link>
      </span>
      {show && (
        <div style={{ position: "absolute", bottom: "130%", left: 0, zIndex: 20, minWidth: 220, background: "#26324a", color: "#fff", borderRadius: 10, boxShadow: "var(--shadow-lg)", padding: "14px 16px", display: "grid", gap: 12 }}>
          <DetailLine label="From Email" value={c.fromEmail} />
          <DetailLine label="Reply To" value={c.replyTo} />
          <DetailLine label="From Name" value={c.fromName} />
        </div>
      )}
    </span>
  );
}
function DetailLine({ label, value }: { label: string; value?: string }) {
  return (
    <div style={{ fontFamily: "var(--font-body)", fontSize: 12.5, fontStyle: "normal" }}>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>{label}</span>
      <span style={{ marginLeft: 8, color: value ? "#dfe6f2" : "#8a97ad" }}>{value || "—"}</span>
    </div>
  );
}

function CampaignRow({ c, first, last, listNames, trashMode, checked, onCheck, onTrash, onRestore, onDeleteForever, onRename, onCopy, onMarkSent }: {
  c: Campaign; first: boolean; last: boolean; listNames: Record<string, string>; trashMode: boolean; checked: boolean;
  onCheck: (v: boolean) => void; onTrash: () => void; onRestore: () => void; onDeleteForever: () => void;
  onRename: () => void; onCopy: () => void; onMarkSent: () => void;
}) {
  const [hover, setHover] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  const contacts = c.stats?.totalContacts ?? 0;
  const openRate = c.stats?.openRate ?? 0;
  const clickRate = c.stats?.clickRate ?? 0;
  const isSent = c.status === "sent";
  const editHref = `/dashboard/campaigns/new?id=${c.id}`;
  const analyticsHref = `${editHref}&view=analytics`;
  const typeLabel = c.type === "ab" ? "A/B test" : "Regular";

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "grid",
        gridTemplateColumns: ROW_GRID,
        gap: 14,
        alignItems: "center",
        padding: "16px 18px",
        borderTop: first ? "none" : "1px solid var(--border-subtle)",
        borderRadius: last ? "0 0 var(--radius-lg) var(--radius-lg)" : undefined,
        background: hover ? "var(--gray-50)" : "#fff",
        transition: "background var(--dur-fast)",
      }}
    >
      <input type="checkbox" checked={checked} onChange={(e) => onCheck(e.target.checked)} style={{ width: 16, height: 16 }} />

      {/* Name + badges + timing */}
      <div style={{ minWidth: 0 }}>
        {trashMode ? (
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--gray-900)" }}>{c.name || "Untitled campaign"}</span>
        ) : (
          <Link href={editHref} style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--t360-blue)", textDecoration: "none", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {c.name || "Untitled campaign"}
          </Link>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 6, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, color: "var(--gray-800)" }}>{typeLabel}</span>
          <Badge kind={c.status} />
          {c.process === "predictive" && <Badge kind="predictive" />}
          {c.process === "chunk" && <Badge kind="chunk" />}
        </div>
        <div style={{ marginTop: 6, fontFamily: "var(--font-body)", fontSize: 12, fontStyle: "italic", color: "var(--text-muted)", lineHeight: 1.5 }}>
          {isSent ? (
            <>
              {c.scheduledAt && <div>Start sending on {fmtDT(c.scheduledAt)}</div>}
              {c.sentAt ? <div>Sending completed on {fmtDT(c.sentAt)}</div> : <div>Sent</div>}
            </>
          ) : c.status === "scheduled" && c.scheduledAt ? (
            <div>To be sent on {fmtDT(c.scheduledAt)}</div>
          ) : (
            <div>{c.createdAt ? `Created on ${fmtTs(c.createdAt)}` : "Draft, not scheduled yet"}</div>
          )}
        </div>
      </div>

      {/* Subject preview */}
      <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-body)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={c.subject || ""}>
        {c.subject || "No subject yet"}
      </div>

      {/* Target lists */}
      <ListsPopover ids={c.targetLists ?? []} listNames={listNames} />


      {/* Analytics (sent) or details link */}
      <div style={{ minWidth: 0 }}>
        {isSent ? (
          <div style={{ display: "grid", gap: 4 }}>
            <div style={{ textAlign: "right", fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--text-muted)" }}>{contacts.toLocaleString()} Contacts</div>
            <MiniStat icon="fa-solid fa-envelope-open" pct={openRate} />
            <MiniStat icon="fa-solid fa-link" pct={clickRate} />
          </div>
        ) : (
          <DetailsLink c={c} editHref={editHref} />
        )}
      </div>

      {/* Actions */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        {trashMode ? (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <SmallBtn onClick={onRestore} icon="fa-solid fa-rotate-left">Restore</SmallBtn>
            <SmallBtn onClick={onDeleteForever} icon="fa-solid fa-trash" danger />
            {c.deletedAt && <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{trashDaysLeft(c.deletedAt)}d</span>}
          </div>
        ) : (
          <div style={{ position: "relative", display: "inline-flex" }}>
            <Link href={isSent ? analyticsHref : editHref} style={{ ...splitLeft }}>{isSent ? "Analytics" : "Edit"}</Link>
            <button type="button" onClick={() => setMenu((o) => !o)} aria-label="More actions" style={splitRight}><i className="fa-solid fa-chevron-down" style={{ fontSize: 11 }} /></button>
            {menu && (
              <RowMenu
                editHref={editHref}
                isSent={isSent}
                onClose={() => setMenu(false)}
                onRename={onRename}
                onCopy={onCopy}
                onMarkSent={onMarkSent}
                onDelete={onTrash}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function RowMenu({ editHref, isSent, onClose, onRename, onCopy, onMarkSent, onDelete }: { editHref: string; isSent: boolean; onClose: () => void; onRename: () => void; onCopy: () => void; onMarkSent: () => void; onDelete: () => void }) {
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 40 }} />
      <div style={{ position: "absolute", right: 0, top: "112%", zIndex: 41, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 200, overflow: "hidden", padding: "4px 0" }}>
        <button type="button" onClick={() => { onClose(); window.open(editHref, "_blank", "noopener,noreferrer"); }} style={menuItem}>Public Preview</button>
        <Div />
        <button type="button" onClick={() => { onClose(); onRename(); }} style={menuItem}>Rename</button>
        <button type="button" onClick={() => { onClose(); onCopy(); }} style={menuItem}>Copy</button>
        {!isSent && <button type="button" onClick={() => { onClose(); onMarkSent(); }} style={{ ...menuItem, color: "var(--t360-teal)" }}>Mark as sent (test)</button>}
        <Div />
        <button type="button" onClick={() => { onClose(); onDelete(); }} style={{ ...menuItem, color: "#b3261e" }}>Delete</button>
      </div>
    </>
  );
}
function Div() { return <div style={{ borderTop: "1px solid var(--border-subtle)", margin: "4px 0" }} />; }

/* Hover popover showing the campaign's selected recipient lists by name. */
function ListsPopover({ ids, listNames }: { ids: string[]; listNames: Record<string, string> }) {
  const [show, setShow] = React.useState(false);
  // Only lists this campaign targets that still exist (drops ids of deleted
  // lists), de-duplicated.
  const valid = React.useMemo(() => [...new Set(ids)].filter((id) => listNames[id]), [ids, listNames]);
  const count = valid.length;
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 6, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-body)" }} onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {count ? `${count} list${count > 1 ? "s" : ""}` : "No list"}
      {count > 0 && <i className="fa-solid fa-circle-info" style={{ fontSize: 11.5, color: "var(--text-muted)" }} />}
      {show && count > 0 && (
        <div style={{ position: "absolute", bottom: "130%", left: 0, zIndex: 20, minWidth: 200, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: 8, boxShadow: "var(--shadow-lg)", overflow: "hidden" }}>
          <div style={{ padding: "9px 14px", background: "var(--gray-100)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--gray-800)" }}>Lists</div>
          {valid.map((id) => (
            <div key={id} style={{ padding: "9px 14px", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--gray-900)", borderTop: "1px solid var(--border-subtle)", whiteSpace: "nowrap" }}>{listNames[id]}</div>
          ))}
        </div>
      )}
    </span>
  );
}

function MiniStat({ icon, pct }: { icon: string; pct: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
      <i className={icon} style={{ fontSize: 11, color: "var(--t360-blue)", width: 14 }} />
      <span style={{ fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--text-body)", width: 44 }}>{(pct * 100).toFixed(2)}%</span>
      <span style={{ flex: 1, height: 5, background: "var(--gray-100)", borderRadius: 999, overflow: "hidden", minWidth: 40 }}>
        <span style={{ display: "block", width: `${Math.min(100, pct * 100)}%`, height: "100%", background: "var(--t360-teal)" }} />
      </span>
    </div>
  );
}

const menuItem: React.CSSProperties = { display: "block", width: "100%", textAlign: "left", padding: "9px 16px", border: "none", background: "#fff", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-800)" };
const splitLeft: React.CSSProperties = { display: "inline-flex", alignItems: "center", background: "var(--gray-50)", border: "1.5px solid var(--border-default)", borderRight: "none", borderRadius: "var(--radius-md) 0 0 var(--radius-md)", color: "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "8px 16px", textDecoration: "none" };
const splitRight: React.CSSProperties = { display: "inline-flex", alignItems: "center", background: "var(--gray-50)", border: "1.5px solid var(--border-default)", borderRadius: "0 var(--radius-md) var(--radius-md) 0", color: "var(--gray-800)", cursor: "pointer", padding: "8px 11px" };

const BADGES: Record<string, { label: string; bg: string; color: string }> = {
  draft: { label: "Draft", bg: "var(--gray-100)", color: "var(--gray-800)" },
  sent: { label: "Sent", bg: "#e6f6ef", color: "#1a7f52" },
  scheduled: { label: "Scheduled", bg: "var(--blue-50)", color: "var(--t360-blue)" },
  sending: { label: "Sending", bg: "#fff2e6", color: "#b25a17" },
  ab: { label: "A/B", bg: "#efeaff", color: "#5b3ec2" },
  predictive: { label: "Predictive Sending", bg: "#fff2e6", color: "#c25717" },
  chunk: { label: "Chunk Sending", bg: "#e9f6f5", color: "#0f8b7d" },
};
function Badge({ kind }: { kind: string }) {
  const b = BADGES[kind];
  if (!b) return null;
  return (
    <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10.5, letterSpacing: ".03em", textTransform: "uppercase", background: b.bg, color: b.color, borderRadius: 999, padding: "3px 9px" }}>
      {b.label}
    </span>
  );
}

function Pill({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: string; children: React.ReactNode }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{
      display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer",
      fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "9px 16px", borderRadius: "var(--radius-pill)",
      border: `1.5px solid ${active || hover ? "var(--t360-blue)" : "var(--border-default)"}`,
      background: active ? "var(--t360-blue)" : hover ? "var(--blue-50)" : "#fff", color: active ? "#fff" : "var(--t360-blue)",
      transform: hover && !active ? "translateY(-1px)" : "none",
      transition: "background var(--dur-fast), color var(--dur-fast), border-color var(--dur-fast), transform var(--dur-fast) var(--ease-out)",
    }}>
      <i className={icon} style={{ fontSize: 12 }} /> {children}
    </button>
  );
}

/* Maroon primary button/link with a lift + darken on hover, matching the
   site's action buttons. Renders a Link when `href` is set, else a button. */
function CreateButton({ href, onClick, icon, children }: { href?: string; onClick?: () => void; icon: string; children: React.ReactNode }) {
  const [hover, setHover] = React.useState(false);
  const style: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 9, cursor: "pointer", border: "none",
    background: hover ? "#6f1822" : MAROON, color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5,
    padding: "12px 22px", borderRadius: "var(--radius-pill)", textDecoration: "none",
    boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-md)",
    transform: hover ? "translateY(-2px)" : "none",
    transition: "background var(--dur-base), box-shadow var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out)",
  };
  const inner = <><i className={icon} /> {children}</>;
  return href ? (
    <Link href={href} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={style}>{inner}</Link>
  ) : (
    <button onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={style}>{inner}</button>
  );
}

function SmallBtn({ onClick, icon, children, primary, danger }: { onClick?: () => void; icon: string; children?: React.ReactNode; primary?: boolean; danger?: boolean }) {
  const [hover, setHover] = React.useState(false);
  const color = danger ? "#b3261e" : primary ? "var(--t360-blue)" : "var(--gray-800)";
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "inline-flex", alignItems: "center", gap: 7, cursor: "pointer",
        fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, padding: children ? "8px 14px" : "8px 10px",
        borderRadius: "var(--radius-pill)", border: `1.5px solid ${hover ? color : "var(--border-default)"}`,
        background: hover ? (danger ? "#fdeceb" : "var(--blue-50)") : "#fff", color,
        transition: "all var(--dur-fast)",
      }}
    >
      <i className={icon} style={{ fontSize: 12 }} /> {children}
    </button>
  );
}

function EmptyState({ tab, onCreate }: { tab: "active" | "trash"; onCreate: () => void }) {
  return (
    <div style={{ background: "#fff", border: "1px dashed var(--border-default)", borderRadius: "var(--radius-lg)", padding: "56px 24px", textAlign: "center" }}>
      <i className={tab === "trash" ? "fa-solid fa-trash-can" : "fa-solid fa-paper-plane"} style={{ fontSize: 30, color: "var(--t360-blue)", opacity: 0.5 }} />
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17, color: "var(--gray-900)", margin: "16px 0 6px" }}>
        {tab === "trash" ? "Trash is empty" : "No campaigns yet"}
      </p>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: "0 0 18px" }}>
        {tab === "trash" ? "Deleted campaigns will appear here for 30 days." : "Create your first campaign to email the Distribution List."}
      </p>
      {tab === "active" && (
        <div style={{ display: "inline-flex" }}>
          <CreateButton onClick={onCreate} icon="fa-solid fa-plus">Create Campaign</CreateButton>
        </div>
      )}
    </div>
  );
}
