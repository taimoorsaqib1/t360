"use client";

import React from "react";
import { Toggle, TextInput } from "./ui";
import {
  renderEmailDocument, renderPlainText, spamCheck, type Campaign,
} from "@/lib/campaigns";

/* Step 4 — Summary: schedule, review, validation, UTM, advanced settings,
   spam check, and a test send. */

export function StepSummary({ c, set, recipientCount, onEditStep, onSendTest }: {
  c: Campaign;
  set: (d: Partial<Campaign>) => void;
  recipientCount: number;
  onEditStep: (step: number) => void;
  onSendTest: (email: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const previewHtml = renderEmailDocument({ subject: c.subject, preheader: c.preheader, rows: c.rows ?? [], theme: c.themeColor || "#2554A5", background: c.background, direction: c.direction, width: c.emailWidth, headingFont: c.headingFont, bodyFont: c.bodyFont });
  const spamHits = spamCheck(`${c.subject} ${c.preheader} ${renderPlainText(c.rows ?? [])}`);

  const [testEmail, setTestEmail] = React.useState(c.fromEmail || "");
  const [testState, setTestState] = React.useState<{ busy: boolean; msg?: string; ok?: boolean }>({ busy: false });

  const problems = validate(c, recipientCount);

  async function sendTest() {
    if (!testEmail.includes("@")) { setTestState({ busy: false, ok: false, msg: "Enter a valid email." }); return; }
    setTestState({ busy: true });
    const r = await onSendTest(testEmail);
    setTestState({ busy: false, ok: r.ok, msg: r.ok ? "Test sent." : r.error || "Failed to send." });
  }

  return (
    <div style={{ maxWidth: 900 }}>
      {problems.length > 0 && (
        <div style={{ background: "#fdeceb", border: "1px solid #f5c2c0", borderRadius: "var(--radius-lg)", padding: "14px 16px", marginBottom: 22 }}>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, color: "#b3261e", margin: "0 0 6px" }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 8 }} />
            {problems.length} item{problems.length > 1 ? "s" : ""} need attention before sending
          </p>
          <ul style={{ margin: "4px 0 0", paddingLeft: 20, fontFamily: "var(--font-body)", fontSize: 13, color: "#8a1f2b" }}>
            {problems.map((p) => <li key={p.msg}>{p.msg} <button onClick={() => onEditStep(p.step)} style={linkBtn}>Fix</button></li>)}
          </ul>
        </div>
      )}

      {/* When to send */}
      <Card title="When To Send This Campaign">
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div>
            <span style={rowLabel}>Send on</span>
            <input
              type="datetime-local"
              value={toLocalInput(c.scheduledAt)}
              onChange={(e) => set({ scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : "" })}
              style={{ ...inputBase }}
            />
          </div>
          <div>
            <span style={rowLabel}>Timezone</span>
            <select value={c.timezone || "America/Denver"} onChange={(e) => set({ timezone: e.target.value })} style={{ ...inputBase, width: 260 }}>
              {TIMEZONES.map((g) => (
                <optgroup key={g.region} label={g.region}>
                  {g.zones.map((z) => <option key={z.value} value={z.value}>{z.label}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: "0 0 6px" }}>
            Leave the date empty to send immediately.
          </p>
        </div>
      </Card>

      {/* Campaign details */}
      <Card title="Campaign Details" onEdit={() => onEditStep(0)}>
        <DetailRow label="Subject" value={c.subject} missing="Subject Not Inserted" />
        <DetailRow label="Preheader" value={c.preheader} missing="Preheader Not Inserted" />
        <DetailRow label="From Name" value={c.fromName} missing="Name Not Inserted" />
        <DetailRow label="From Email" value={c.fromEmail} missing="Email Not Inserted" />
        <DetailRow label="Reply To" value={c.replyTo} missing="Email Not Inserted" />
        <DetailRow label="BCC Addresses" value={(c.bccAddresses || []).join(", ")} missing="None" muteMissing />
      </Card>

      {/* UTM */}
      <Card title="UTM Tracking">
        <ToggleRow on={!!c.utmTracking} onChange={(v) => set({ utmTracking: v })} label="Activate UTM Tracking" help="Appends utm_source/medium/campaign to links so opens and clicks show in your analytics tools." />
      </Card>

      {/* Advanced */}
      <Card title="Advanced Sending Settings">
        <CheckRow on={!!c.customSMTP} onChange={(v) => set({ customSMTP: v })} label="Use a custom SMTP server for this campaign" />
        <CheckRow on={!!c.smartRouting} onChange={(v) => set({ smartRouting: v })} label="Enable Smart Email Routing" help="Routes based on recipient domains and SMTP preferences." />
      </Card>

      {/* Recipients */}
      <Card title="Recipients" onEdit={() => onEditStep(1)}>
        {recipientCount > 0 ? (
          <p style={{ margin: 0, fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-900)" }}>
            <strong>{recipientCount}</strong> recipients across {c.targetLists.length} list{c.targetLists.length > 1 ? "s" : ""}.
          </p>
        ) : (
          <p style={{ margin: 0, fontFamily: "var(--font-body)", fontSize: 14, color: "#b3261e" }}>No lists selected</p>
        )}
      </Card>

      {/* Design: preview + spam check + test */}
      <Card title="Design" onEdit={() => onEditStep(2)}>
        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 20, alignItems: "start" }}>
          <div style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, overflow: "hidden", background: "#f2f4f8" }}>
            <iframe title="Summary preview" srcDoc={previewHtml} style={{ width: "100%", height: 300, border: "none", display: "block" }} />
          </div>
          <div style={{ display: "grid", gap: 18 }}>
            <div>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-900)", margin: "0 0 8px" }}>Spam check</p>
              {spamHits.length === 0 ? (
                <p style={{ margin: 0, fontFamily: "var(--font-body)", fontSize: 13, color: "#1a7f52" }}>
                  <i className="fa-solid fa-circle-check" style={{ marginRight: 6 }} /> No common spam keywords found.
                </p>
              ) : (
                <p style={{ margin: 0, fontFamily: "var(--font-body)", fontSize: 13, color: "#b25a17" }}>
                  <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 6 }} /> Found: {spamHits.join(", ")}
                </p>
              )}
            </div>
            <div>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-900)", margin: "0 0 8px" }}>Send a test email</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <TextInput value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="you@example.com" style={{ maxWidth: 240 }} />
                <button type="button" onClick={sendTest} disabled={testState.busy} style={{ ...blueBtn, opacity: testState.busy ? 0.6 : 1 }}>
                  {testState.busy ? "Sending…" : "Send Test"}
                </button>
              </div>
              {testState.msg && <p style={{ margin: "8px 0 0", fontFamily: "var(--font-body)", fontSize: 12.5, color: testState.ok ? "#1a7f52" : "#b3261e" }}>{testState.msg}</p>}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function validate(c: Campaign, recipientCount: number): { step: number; msg: string }[] {
  const out: { step: number; msg: string }[] = [];
  if (!c.name.trim()) out.push({ step: 0, msg: "Campaign title not inserted" });
  if (!c.subject.trim()) out.push({ step: 0, msg: "Subject not inserted" });
  if (!c.fromEmail.trim()) out.push({ step: 0, msg: "From email not inserted" });
  if (!(c.rows ?? []).length) out.push({ step: 2, msg: "Email design is empty" });
  if (recipientCount === 0) out.push({ step: 1, msg: "No recipients selected" });
  return out;
}

/* ── small presentational helpers ── */
function Card({ title, onEdit, children }: { title: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", padding: "18px 20px", marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--gray-900)", margin: 0 }}>{title}</h3>
        {onEdit && <button onClick={onEdit} style={linkBtn}>Edit</button>}
      </div>
      {children}
    </div>
  );
}
function DetailRow({ label, value, missing, muteMissing }: { label: string; value: string; missing: string; muteMissing?: boolean }) {
  const empty = !value?.trim();
  return (
    <div style={{ display: "flex", gap: 12, padding: "7px 0", borderTop: "1px solid var(--border-subtle)" }}>
      <span style={{ width: 130, flex: "none", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--text-muted)" }}>{label}</span>
      <span style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: empty ? (muteMissing ? "var(--text-muted)" : "#b3261e") : "var(--gray-900)" }}>
        {empty ? missing : value}
      </span>
    </div>
  );
}
function ToggleRow({ on, onChange, label, help }: { on: boolean; onChange: (v: boolean) => void; label: string; help?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Toggle on={on} onChange={onChange} />
      <div>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-900)" }}>{label}</span>
        {help && <p style={{ margin: "2px 0 0", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)" }}>{help}</p>}
      </div>
    </div>
  );
}
function CheckRow({ on, onChange, label, help }: { on: boolean; onChange: (v: boolean) => void; label: string; help?: string }) {
  return (
    <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer", padding: "6px 0" }}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} style={{ width: 16, height: 16, marginTop: 2 }} />
      <div>
        <span style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--gray-900)" }}>{label}</span>
        {help && <p style={{ margin: "2px 0 0", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)" }}>{help}</p>}
      </div>
    </label>
  );
}

/* Grouped IANA timezones for the send-time picker. */
const TIMEZONES: { region: string; zones: { value: string; label: string }[] }[] = [
  { region: "North America", zones: [
    { value: "America/New_York", label: "Eastern Time (New York)" },
    { value: "America/Chicago", label: "Central Time (Chicago)" },
    { value: "America/Denver", label: "Mountain Time (Denver)" },
    { value: "America/Phoenix", label: "Mountain, no DST (Phoenix)" },
    { value: "America/Los_Angeles", label: "Pacific Time (Los Angeles)" },
    { value: "America/Anchorage", label: "Alaska Time (Anchorage)" },
    { value: "Pacific/Honolulu", label: "Hawaii Time (Honolulu)" },
    { value: "America/Toronto", label: "Eastern (Toronto)" },
    { value: "America/Mexico_City", label: "Central (Mexico City)" },
  ] },
  { region: "South America", zones: [
    { value: "America/Sao_Paulo", label: "Brasilia (Sao Paulo)" },
    { value: "America/Argentina/Buenos_Aires", label: "Argentina (Buenos Aires)" },
    { value: "America/Bogota", label: "Colombia (Bogota)" },
    { value: "America/Santiago", label: "Chile (Santiago)" },
    { value: "America/Lima", label: "Peru (Lima)" },
  ] },
  { region: "Europe & Africa", zones: [
    { value: "Europe/London", label: "UK (London)" },
    { value: "Europe/Dublin", label: "Ireland (Dublin)" },
    { value: "Europe/Lisbon", label: "Portugal (Lisbon)" },
    { value: "Europe/Madrid", label: "Spain (Madrid)" },
    { value: "Europe/Paris", label: "Central Europe (Paris)" },
    { value: "Europe/Berlin", label: "Central Europe (Berlin)" },
    { value: "Europe/Rome", label: "Central Europe (Rome)" },
    { value: "Europe/Athens", label: "Eastern Europe (Athens)" },
    { value: "Europe/Istanbul", label: "Turkey (Istanbul)" },
    { value: "Europe/Moscow", label: "Russia (Moscow)" },
    { value: "Africa/Cairo", label: "Egypt (Cairo)" },
    { value: "Africa/Johannesburg", label: "South Africa (Johannesburg)" },
    { value: "Africa/Lagos", label: "West Africa (Lagos)" },
    { value: "Africa/Nairobi", label: "East Africa (Nairobi)" },
  ] },
  { region: "Asia & Middle East", zones: [
    { value: "Asia/Dubai", label: "Gulf (Dubai)" },
    { value: "Asia/Riyadh", label: "Arabia (Riyadh)" },
    { value: "Asia/Jerusalem", label: "Israel (Jerusalem)" },
    { value: "Asia/Karachi", label: "Pakistan (Karachi)" },
    { value: "Asia/Kolkata", label: "India (Kolkata)" },
    { value: "Asia/Dhaka", label: "Bangladesh (Dhaka)" },
    { value: "Asia/Bangkok", label: "Indochina (Bangkok)" },
    { value: "Asia/Singapore", label: "Singapore" },
    { value: "Asia/Hong_Kong", label: "Hong Kong" },
    { value: "Asia/Shanghai", label: "China (Shanghai)" },
    { value: "Asia/Tokyo", label: "Japan (Tokyo)" },
    { value: "Asia/Seoul", label: "Korea (Seoul)" },
  ] },
  { region: "Oceania", zones: [
    { value: "Australia/Perth", label: "Western Australia (Perth)" },
    { value: "Australia/Adelaide", label: "Central Australia (Adelaide)" },
    { value: "Australia/Sydney", label: "Eastern Australia (Sydney)" },
    { value: "Pacific/Auckland", label: "New Zealand (Auckland)" },
  ] },
  { region: "Other", zones: [
    { value: "UTC", label: "UTC" },
  ] },
];

function toLocalInput(iso?: string): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const rowLabel: React.CSSProperties = { display: "block", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, color: "var(--gray-800)", marginBottom: 5 };
const inputBase: React.CSSProperties = { fontFamily: "var(--font-body)", fontSize: 14, padding: "10px 12px", borderRadius: 8, border: "1.5px solid var(--border-default)", outline: "none" };
const linkBtn: React.CSSProperties = { background: "none", border: "none", cursor: "pointer", color: "var(--t360-blue)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, padding: 0, textDecoration: "underline" };
const blueBtn: React.CSSProperties = { background: "var(--t360-blue)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "11px 20px", borderRadius: "var(--radius-pill)" };
