"use client";

import React from "react";
import { listContactLists, type ContactList } from "@/lib/campaigns";
import { Modal, Field, SelectInput, BtnPrimary, BtnGhost } from "./ui";

/* Sends event invitations (Register + Decline links) to every subscribed
   contact in a chosen list. Delegates the actual send to /api/events/invite,
   which no-ops until SMTP is configured. */
export function InviteModal({ eventId, eventTitle, onClose }: { eventId: string; eventTitle: string; onClose: () => void }) {
  const [lists, setLists] = React.useState<ContactList[]>([]);
  const [listId, setListId] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<{ tone: "ok" | "warn" | "err"; msg: string } | null>(null);

  React.useEffect(() => { listContactLists().then(setLists).catch(() => setLists([])); }, []);

  const chosen = lists.find((l) => l.id === listId);
  const count = chosen?.contacts.length ?? 0;

  async function send() {
    if (!chosen) { setResult({ tone: "err", msg: "Pick a list first." }); return; }
    const recipients = chosen.contacts.map((c) => ({ firstName: c.firstName, lastName: c.lastName, email: c.email }));
    if (recipients.length === 0) { setResult({ tone: "warn", msg: "That list has no contacts." }); return; }
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/events/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, baseUrl: window.location.origin, recipients }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) { setResult({ tone: "err", msg: data.error || "Could not send invitations." }); }
      else if (!data.configured) { setResult({ tone: "warn", msg: "Email isn't set up yet, so nothing was sent. Once SMTP is configured, invitations will go out." }); }
      else { setResult({ tone: "ok", msg: `Sent ${data.sent} invitation${data.sent === 1 ? "" : "s"}.` }); }
    } catch {
      setResult({ tone: "err", msg: "Network error. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={`Invite people to ${eventTitle}`}
      onClose={onClose}
      width={480}
      footer={<><BtnGhost onClick={onClose}>Close</BtnGhost><BtnPrimary onClick={send} disabled={busy || !listId}>{busy ? "Sending..." : "Send invitations"}</BtnPrimary></>}
    >
      <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>
        Each person gets an email with a Register link and a Decline link. Declines show up in the Declined tab.
      </p>
      <Field label="Send to contact list">
        <SelectInput value={listId} onChange={setListId} placeholder="Choose a list" options={lists.map((l) => ({ value: l.id, label: `${l.name} (${l.contacts.length})` }))} />
      </Field>
      {chosen && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: 0 }}>{count} contact{count === 1 ? "" : "s"} will be invited.</p>}
      {result && (
        <div style={{ padding: "10px 13px", borderRadius: 10, fontFamily: "var(--font-body)", fontSize: 13, ...(result.tone === "ok" ? { background: "#e6f6ef", color: "#1a7f52" } : result.tone === "warn" ? { background: "#fff7ed", color: "#9a3412" } : { background: "#fdecea", color: "#b3261e" }) }}>
          {result.msg}
        </div>
      )}
    </Modal>
  );
}
