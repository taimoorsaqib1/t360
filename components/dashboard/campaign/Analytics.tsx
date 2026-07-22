"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { listCampaignEvents, listCampaignsAll, updateCampaign, fmtDateTime, type Campaign } from "@/lib/campaigns";

/* Post-send analytics matching the campaign report layout: campaign stats pie,
   URL-click bars, and a metrics grid. Opens/clicks come from the tracking
   events; metrics we don't track (bounces, complaints, unsubscribes, shares,
   conversions) show as zero. */

const money = (n: number) => `$${n.toFixed(2)}`;
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

export function Analytics({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const [counts, setCounts] = React.useState<{ opened: number; allClicks: number; uniqueClicks: number } | null>(null);
  const [sentCampaigns, setSentCampaigns] = React.useState<Campaign[]>([]);
  const [pickOpen, setPickOpen] = React.useState(false);
  const [expOpen, setExpOpen] = React.useState(false);
  const [pubOpen, setPubOpen] = React.useState(false);

  const sent = campaign.stats?.sent ?? 0;

  React.useEffect(() => {
    listCampaignEvents(campaign.id).then((events) => {
      const opens = new Set<string>(); const clickers = new Set<string>(); let allClicks = 0;
      for (const e of events) {
        if (e.type === "open") opens.add(e.recipient);
        else if (e.type === "click") { allClicks++; clickers.add(e.recipient); }
      }
      const c = { opened: opens.size, allClicks, uniqueClicks: clickers.size };
      // No tracking events yet (e.g. a test-marked-sent campaign)? Fall back to
      // the stored open/click rates so the report still shows numbers.
      if (c.opened === 0 && c.allClicks === 0 && (campaign.stats?.openRate || campaign.stats?.clickRate)) {
        c.opened = Math.round((campaign.stats?.openRate ?? 0) * sent);
        c.uniqueClicks = Math.round((campaign.stats?.clickRate ?? 0) * sent);
        c.allClicks = c.uniqueClicks;
      }
      setCounts(c);
      const openRate = sent ? c.opened / sent : 0;
      const clickRate = sent ? c.uniqueClicks / sent : 0;
      updateCampaign(campaign.id, { stats: { ...(campaign.stats || { totalContacts: 0, sent: 0, openRate: 0, clickRate: 0 }), openRate, clickRate } }).catch(() => {});
    }).catch(() => setCounts({ opened: Math.round((campaign.stats?.openRate ?? 0) * sent), allClicks: 0, uniqueClicks: Math.round((campaign.stats?.clickRate ?? 0) * sent) }));
  }, [campaign.id, sent, campaign.stats]);

  React.useEffect(() => {
    listCampaignsAll().then((all) => setSentCampaigns(all.filter((c) => c.status === "sent" && !c.deleted))).catch(() => {});
  }, []);

  const opened = counts?.opened ?? 0;
  const allClicks = counts?.allClicks ?? 0;
  const uniqueClicks = counts?.uniqueClicks ?? 0;
  const unopened = Math.max(0, sent - opened);
  const openRate = sent ? opened / sent : 0;
  const clickRate = sent ? uniqueClicks / sent : 0;
  const openClick = opened ? uniqueClicks / opened : 0;

  const pieSegs = [
    { label: "Opened", value: opened, color: "#c7e9e2" },
    { label: "Unopened", value: unopened, color: "#9ed9cf" },
    { label: "Bounced", value: 0, color: "#4bb6a8" },
    { label: "Complained", value: 0, color: "#2b8b80" },
  ];
  const pieTotal = pieSegs.reduce((s, x) => s + x.value, 0) || 1;
  let acc = 0;
  const stops = pieSegs.map((s) => { const a = (acc / pieTotal) * 360; acc += s.value; const b = (acc / pieTotal) * 360; return `${s.color} ${a}deg ${b}deg`; }).join(", ");

  function exportCsv() {
    setExpOpen(false);
    const rows: [string, string][] = [
      ["Campaign", campaign.name], ["Subject", campaign.subject], ["Sent", String(sent)],
      ["Opened", String(opened)], ["Open rate", pct(openRate)], ["Total clicks", String(allClicks)],
      ["Unique clicks", String(uniqueClicks)], ["Click rate", pct(clickRate)], ["Open/Click", pct(openClick)],
      ["Unsubscribed", "0"], ["Bounced", "0"], ["Complained", "0"], ["Shared", "0"], ["Goal conversions", "0"],
    ];
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [["Metric", "Value"], ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = "campaign-analytics.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      {/* Header row */}
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 26 }}>
        <div style={{ position: "relative", flex: 1, minWidth: 260 }}>
          <button type="button" onClick={() => setPickOpen((o) => !o)} style={{ ...selectorBox, width: "100%" }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{campaign.name}{campaign.subject ? ` - ${campaign.subject}` : ""}</span>
            <i className="fa-solid fa-chevron-down" style={{ fontSize: 11, marginLeft: 10, flex: "none" }} />
          </button>
          {pickOpen && (
            <>
              <div onClick={() => setPickOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
              <div style={{ position: "absolute", top: "108%", left: 0, right: 0, zIndex: 31, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", maxHeight: 280, overflowY: "auto", padding: "4px 0" }}>
                {sentCampaigns.map((c) => (
                  <button key={c.id} type="button" onClick={() => { setPickOpen(false); router.push(`/dashboard/campaigns/new?id=${c.id}&view=analytics`); }} style={{ width: "100%", textAlign: "left", padding: "9px 14px", border: "none", background: c.id === campaign.id ? "var(--blue-50)" : "#fff", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--gray-800)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</button>
                ))}
                {sentCampaigns.length === 0 && <p style={{ padding: "10px 14px", margin: 0, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>No sent campaigns.</p>}
              </div>
            </>
          )}
        </div>

        <Dropdown label="Export Report" open={expOpen} setOpen={setExpOpen} items={[
          { label: "Generate PDF Report", onClick: () => { setExpOpen(false); window.print(); } },
          { label: "Exported Campaign Analytics", onClick: exportCsv },
        ]} />
        <Dropdown label="Public Report" open={pubOpen} setOpen={setPubOpen} items={[
          { label: "Copy report link", onClick: () => { setPubOpen(false); navigator.clipboard?.writeText(window.location.href).catch(() => {}); } },
          { label: "Open email preview", onClick: () => { setPubOpen(false); window.open(`/dashboard/campaigns/new?id=${campaign.id}`, "_blank", "noopener,noreferrer"); } },
        ]} />
      </div>

      {/* Campaign Stats + URL Click */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(280px, 1fr) minmax(280px, 1.3fr)", gap: 40, marginBottom: 30 }}>
        <div>
          <h2 style={sectionH}>Campaign Stats</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 16 }}>
            <div style={{ width: 150, height: 150, borderRadius: "50%", background: `conic-gradient(${stops})`, flex: "none" }} />
            <div style={{ display: "grid", gap: 8 }}>
              {pieSegs.map((s) => (
                <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "var(--font-body)", fontSize: 13.5 }}>
                  <span style={{ width: 14, height: 14, borderRadius: 3, background: s.color, flex: "none" }} />
                  <span style={{ width: 110, color: "var(--gray-800)" }}>{s.label}</span>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--gray-900)" }}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h2 style={sectionH}>URL Click</h2>
          <div style={{ display: "grid", gap: 18, marginTop: 16 }}>
            <ClickBar label="All Clicks" value={String(allClicks)} frac={1} color="#4a90e2" />
            <ClickBar label="Unique Clicks" value={String(uniqueClicks)} frac={allClicks ? uniqueClicks / allClicks : 0} color="#e05a5a" />
            <ClickBar label="Open / Click" value={pct(openClick)} frac={openClick} color="#e8c34a" />
          </div>
        </div>
      </div>

      {/* Sent line + export */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", borderTop: "1px solid var(--border-subtle)", paddingTop: 18, marginBottom: 14 }}>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--gray-900)" }}>
          Sent on {campaign.sentAt ? fmtDateTime(campaign.sentAt) : "—"} · to {campaign.targetLists?.length ?? 0} list{(campaign.targetLists?.length ?? 0) === 1 ? "" : "s"}
        </span>
        <button type="button" onClick={exportCsv} style={{ ...ghostBtn }}><i className="fa-solid fa-arrow-up-from-bracket" style={{ marginRight: 8, fontSize: 12 }} />Export</button>
      </div>

      {/* Metrics grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 0, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
        <StatBox label="Sent"><Big>{sent.toLocaleString()}</Big></StatBox>
        <StatBox label="Opened"><Big>{opened}</Big><Bar>{pct(openRate)}</Bar></StatBox>
        <StatBox label="Total Clicks"><div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, color: "var(--gray-900)" }}>{allClicks} <span style={{ color: "var(--text-muted)", fontWeight: 700 }}>( {uniqueClicks} )</span> {pct(clickRate)}</div><div style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>unique</div></StatBox>
        <StatBox label="Conversion"><div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", background: "var(--gray-100)", borderRadius: 8, padding: "8px 14px" }}><span style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)" }}>Goal Conversions</span><span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)" }}>0 | ({money(0)})</span></div></StatBox>
        <StatBox label="Unsubscribed"><Big>0</Big><Bar>{pct(0)}</Bar></StatBox>
        <StatBox label="Bounced"><Big>0</Big><Bar>{pct(0)}</Bar></StatBox>
        <StatBox label="Complained"><Big>0</Big><Bar>{pct(0)}</Bar></StatBox>
        <StatBox label="Shared"><Big>0</Big><Bar>{pct(0)}</Bar></StatBox>
      </div>

      <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", marginTop: 16 }}>
        Opens and clicks update as recipients interact with the email (tracking needs a configured SMTP sender). Bounces, complaints, unsubscribes, shares, and conversions aren&apos;t tracked yet and show as zero.
      </p>
    </div>
  );
}

function ClickBar({ label, value, frac, color }: { label: string; value: string; frac: number; color: string }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-800)" }}>
        <span>{label}</span><span>{value}</span>
      </div>
      <div style={{ height: 22, background: "var(--gray-100)", borderRadius: 999, overflow: "hidden" }}>
        <div style={{ width: `${Math.max(2, Math.min(100, frac * 100))}%`, height: "100%", background: color, borderRadius: 999 }} />
      </div>
    </div>
  );
}
function StatBox({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ padding: "18px 20px", borderRight: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)", background: "#fff", minHeight: 110 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-800)" }}>{label}</span>
        <i className="fa-solid fa-circle-info" style={{ fontSize: 12, color: "var(--border-default)" }} />
      </div>
      {children}
    </div>
  );
}
function Big({ children }: { children: React.ReactNode }) {
  return <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--gray-900)" }}>{children}</span>;
}
function Bar({ children }: { children: React.ReactNode }) {
  return <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)", marginLeft: 8, borderLeft: "1px solid var(--border-default)", paddingLeft: 12 }}>{children}</span>;
}
function Dropdown({ label, open, setOpen, items }: { label: string; open: boolean; setOpen: (v: boolean) => void; items: { label: string; onClick: () => void }[] }) {
  return (
    <div style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen(!open)} style={ghostBtn}>{label} <i className="fa-solid fa-chevron-down" style={{ fontSize: 10, marginLeft: 7 }} /></button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
          <div style={{ position: "absolute", top: "108%", right: 0, zIndex: 31, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 230, overflow: "hidden", padding: "4px 0" }}>
            {items.map((it) => (
              <button key={it.label} type="button" onClick={it.onClick} style={{ width: "100%", textAlign: "left", padding: "10px 16px", border: "none", background: "#fff", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-800)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--gray-50)")} onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}>{it.label}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const sectionH: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: 0 };
const selectorBox: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--gray-100)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", padding: "12px 16px", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-900)" };
const ghostBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)", color: "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "10px 16px", borderRadius: "var(--radius-md)" };
