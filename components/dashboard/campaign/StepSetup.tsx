"use client";

import React from "react";
import { Field, TextInput, SelectorCard, SectionTitle } from "./ui";
import { PERSONALIZATION_TOKENS, type Campaign } from "@/lib/campaigns";

/* Step 1 — Setup: name, type, process, and the sender/subject fields. */

export function StepSetup({ c, set }: { c: Campaign; set: (d: Partial<Campaign>) => void }) {
  const emailInvalid = c.fromEmail.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.fromEmail.trim());

  return (
    <div style={{ maxWidth: 760 }}>
      <Field label="Campaign Name" help="For your reference only. Contacts will not see this.">
        <TextInput value={c.name} onChange={(e) => set({ name: e.target.value })} placeholder="April newsletter" />
      </Field>

      <SectionTitle>Type</SectionTitle>
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <SelectorCard active={c.type === "regular"} onClick={() => set({ type: "regular" })} icon="fa-solid fa-envelope" title="Regular Campaign" desc="Send a mass campaign to one or more target lists." />
        <SelectorCard active={c.type === "ab"} onClick={() => set({ type: "ab" })} icon="fa-solid fa-code-branch" title="A/B Campaign" desc="Split a list into subsets, test variations, and send the winner. Setup only for now." badge="Beta" />
      </div>

      <SectionTitle>Process</SectionTitle>
      <div style={{ display: "flex", gap: 12, marginBottom: 26, flexWrap: "wrap" }}>
        <SelectorCard active={c.process === "normal"} onClick={() => set({ process: "normal" })} icon="fa-solid fa-play" title="Normal Sending" desc="Execute the campaign to the whole list at once." />
        <SelectorCard active={c.process === "chunk"} onClick={() => set({ process: "chunk" })} icon="fa-solid fa-layer-group" title="Chunk Sending" desc="Send in smaller batches for deliverability and domain warmup." />
        <SelectorCard active={c.process === "predictive"} onClick={() => set({ process: "predictive" })} icon="fa-solid fa-bolt" title="Predictive Sending" desc="Send when each recipient is most likely to open." badge={c.process === "predictive" ? "Active" : undefined} />
      </div>

      <SectionTitle>Message</SectionTitle>
      <Field label="Subject Line">
        <FieldWithTokens value={c.subject} onChange={(v) => set({ subject: v })} placeholder="What is this email about?" />
      </Field>
      <Field label="Preheader" help="The preview text shown after the subject in most inboxes.">
        <FieldWithTokens value={c.preheader} onChange={(v) => set({ preheader: v })} placeholder="A short teaser line" />
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="From Name">
          <TextInput value={c.fromName} onChange={(e) => set({ fromName: e.target.value })} placeholder="T360nBeyond" />
        </Field>
        <Field label="From Email" error={emailInvalid ? "Please enter a valid email" : undefined}>
          <TextInput value={c.fromEmail} onChange={(e) => set({ fromEmail: e.target.value })} placeholder="info@t360nbeyond.com" />
        </Field>
        <Field label="Reply To">
          <TextInput value={c.replyTo} onChange={(e) => set({ replyTo: e.target.value })} placeholder="Where replies should go" />
        </Field>
        <Field label="BCC Addresses" help="Comma separated. Note that BCC doubles the sending volume per recipient.">
          <TextInput value={(c.bccAddresses || []).join(", ")} onChange={(e) => set({ bccAddresses: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="records@t360nbeyond.com" />
        </Field>
      </div>
    </div>
  );
}

/* Input with a token inserter (variable icon) that appends personalization
   tokens at the end of the value. */
function FieldWithTokens({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [openTokens, setOpenTokens] = React.useState(false);
  return (
    <div style={{ position: "relative" }}>
      <TextInput value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={{ paddingRight: 44 }} />
      <button type="button" onClick={() => setOpenTokens((v) => !v)} title="Insert variable" style={{
        position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", width: 30, height: 30, borderRadius: 7,
        border: "1.5px solid var(--border-default)", background: "#fff", cursor: "pointer", color: "var(--t360-blue)",
      }}>
        <i className="fa-solid fa-hashtag" style={{ fontSize: 12 }} />
      </button>
      {openTokens && (
        <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 5, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: 10, boxShadow: "var(--shadow-md)", padding: 6, minWidth: 180 }}>
          {PERSONALIZATION_TOKENS.map((t) => (
            <button key={t.token} type="button" onClick={() => { onChange(`${value}${t.token}`); setOpenTokens(false); }} style={{
              display: "block", width: "100%", textAlign: "left", padding: "8px 10px", borderRadius: 7, border: "none", background: "transparent",
              cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)",
            }}>
              {t.label} <span style={{ color: "var(--text-muted)", fontSize: 11.5 }}>{t.token}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
