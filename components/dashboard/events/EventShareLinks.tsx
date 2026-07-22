"use client";

import React from "react";
import type { EventRecord } from "@/lib/events";

/* Landing + Registration URLs for an event, with copy-to-clipboard. The links
   are only live when the event is active AND accepting registrations. */
export function EventShareLinks({ event }: { event: EventRecord }) {
  const [origin, setOrigin] = React.useState("");
  const [copied, setCopied] = React.useState<string | null>(null);

  React.useEffect(() => {
    // Sync with the browser's real origin (not known during SSR).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(process.env.NEXT_PUBLIC_APP_URL || window.location.origin);
  }, []);

  const live = event.status === "active" && event.acceptingRegistrations !== false;
  const landing = `${origin}/events/${event.slug}`;
  const register = `${origin}/events/${event.slug}/register`;

  async function copy(url: string, key: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    } catch { /* clipboard blocked */ }
  }

  if (!live) {
    return (
      <div style={{ padding: "10px 4px 0", display: "flex", flexDirection: "column", gap: 6 }}>
        <Row label="Landing page URL" url={`/events/${event.slug}`} disabled />
        <Row label="Registration URL" url={`/events/${event.slug}/register`} disabled />
        <p style={{ fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--text-muted)", margin: "2px 0 0" }}>Activate the event to make these links live</p>
      </div>
    );
  }

  return (
    <div style={{ padding: "10px 4px 0", display: "flex", flexDirection: "column", gap: 6 }}>
      <Row label="Landing page URL" url={landing} copied={copied === "landing"} onCopy={() => copy(landing, "landing")} />
      <Row label="Registration URL" url={register} copied={copied === "register"} onCopy={() => copy(register, "register")} />
    </div>
  );
}

function Row({ label, url, disabled, copied, onCopy }: { label: string; url: string; disabled?: boolean; copied?: boolean; onCopy?: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10.5, letterSpacing: ".03em", textTransform: "uppercase", color: "var(--text-muted)", margin: 0 }}>{label}</p>
        {disabled ? (
          <span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--border-default)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{url}</span>
        ) : (
          <a href={url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--t360-blue)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: "none" }}>{url}</a>
        )}
      </div>
      {!disabled && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onCopy?.(); }}
          title="Copy link"
          style={{ flex: "none", position: "relative", background: "#fff", border: "1.5px solid var(--border-default)", borderRadius: 8, width: 30, height: 30, cursor: "pointer", color: copied ? "#1a7f52" : "var(--gray-800)", fontSize: 12 }}
        >
          <i className={`fa-solid ${copied ? "fa-check" : "fa-copy"}`} />
          {copied && <span style={{ position: "absolute", bottom: "115%", right: 0, background: "var(--gray-900)", color: "#fff", fontFamily: "var(--font-body)", fontSize: 10.5, padding: "3px 7px", borderRadius: 5, whiteSpace: "nowrap" }}>Copied!</span>}
        </button>
      )}
    </div>
  );
}
