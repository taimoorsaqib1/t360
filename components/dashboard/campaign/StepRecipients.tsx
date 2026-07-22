"use client";

import React from "react";
import { listContactLists, recipientsFor, type Campaign, type ContactList } from "@/lib/campaigns";

/* Step 2 — Recipients: pick one or more lists derived from the Distribution
   List. Reports the de-duplicated recipient count back up. */

export function StepRecipients({ c, set, onCount }: { c: Campaign; set: (d: Partial<Campaign>) => void; onCount: (n: number) => void }) {
  const [lists, setLists] = React.useState<ContactList[] | null>(null);

  React.useEffect(() => {
    listContactLists().then(setLists).catch(() => setLists([]));
  }, []);

  React.useEffect(() => {
    if (!lists) return;
    onCount(recipientsFor(lists, c.targetLists).length);
  }, [lists, c.targetLists, onCount]);

  function toggle(id: string) {
    const next = c.targetLists.includes(id) ? c.targetLists.filter((x) => x !== id) : [...c.targetLists, id];
    set({ targetLists: next });
  }

  const total = lists ? recipientsFor(lists, c.targetLists).length : 0;

  return (
    <div style={{ maxWidth: 720 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--gray-900)", margin: "0 0 6px" }}>Choose your lists</h2>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "0 0 18px" }}>
        Lists come from Contacts. Selecting more than one merges them and removes duplicate emails. Unsubscribed contacts are never included.
      </p>

      {lists === null ? (
        <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading lists…</p>
      ) : lists.length === 0 || lists[0].contactCount === 0 ? (
        <div style={{ background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: "var(--radius-lg)", padding: "18px 20px", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--t360-blue)" }}>
          You have no contacts yet. Add contacts in the Contacts section, then come back to choose recipients.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {lists.map((l) => {
            const on = c.targetLists.includes(l.id);
            return (
              <button key={l.id} type="button" onClick={() => toggle(l.id)} style={{
                display: "flex", alignItems: "center", gap: 14, cursor: "pointer", textAlign: "left",
                background: on ? "var(--blue-50)" : "#fff", border: `1.5px solid ${on ? "var(--t360-blue)" : "var(--border-subtle)"}`,
                borderRadius: "var(--radius-lg)", padding: "14px 16px",
              }}>
                <span style={{ display: "grid", placeItems: "center", width: 22, height: 22, borderRadius: 6, border: `1.5px solid ${on ? "var(--t360-blue)" : "var(--border-default)"}`, background: on ? "var(--t360-blue)" : "#fff", color: "#fff", flex: "none" }}>
                  {on && <i className="fa-solid fa-check" style={{ fontSize: 11 }} />}
                </span>
                <span style={{ flex: 1, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, color: "var(--gray-900)" }}>{l.name}</span>
                <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>{l.contactCount} Contacts</span>
              </button>
            );
          })}
        </div>
      )}

      {total > 0 && (
        <div style={{ marginTop: 18, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--t360-teal)" }}>
          <i className="fa-solid fa-users" style={{ marginRight: 8 }} />
          {total} unique recipient{total > 1 ? "s" : ""} selected
        </div>
      )}
    </div>
  );
}
