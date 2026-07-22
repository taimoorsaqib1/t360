"use client";

import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getEventBySlug, createDecline, DECLINE_REASONS, eventDateRange, type EventRecord } from "@/lib/events";

const inputStyle: React.CSSProperties = {
  width: "100%", fontFamily: "var(--font-body)", fontSize: 15, color: "var(--gray-900)",
  padding: "11px 14px", borderRadius: "var(--radius-md)", border: "1.5px solid var(--border-default)", outline: "none", background: "#fff",
};
const labelStyle: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13.5, color: "var(--gray-800)", display: "block", marginBottom: 6 };

export function DeclineForm({ slug }: { slug: string }) {
  const params = useSearchParams();
  const [event, setEvent] = React.useState<EventRecord | null | undefined>(undefined);
  const [f, setF] = React.useState({
    firstName: params.get("first") || "",
    lastName: params.get("last") || "",
    email: params.get("email") || "",
    reason: DECLINE_REASONS[0],
    comments: "",
  });
  const [state, setState] = React.useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = React.useState("");
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  React.useEffect(() => { getEventBySlug(slug).then(setEvent).catch(() => setEvent(null)); }, [slug]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    if (!f.email.trim()) { setErr("Please enter your email."); return; }
    setState("sending");
    setErr("");
    try {
      await createDecline({ eventId: event.id, firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim(), reason: f.reason, comments: f.comments.trim() || undefined });
      setState("done");
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Something went wrong.");
      setState("error");
    }
  }

  if (event === undefined) return <Center>Loading...</Center>;
  if (!event) return <Center><strong style={{ fontSize: 22, display: "block", marginBottom: 8 }}>Event not found</strong>This link may have changed.</Center>;

  return (
    <div style={{ background: "var(--gray-50)", minHeight: "100vh", padding: "40px 20px 80px" }}>
      <div style={{ maxWidth: 620, margin: "0 auto" }}>
        <Link href={`/events/${event.slug}`} style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--t360-blue)", textDecoration: "none" }}>
          <i className="fa-solid fa-arrow-left" style={{ marginRight: 7, fontSize: 12 }} />Back to event
        </Link>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, color: "var(--gray-900)", margin: "12px 0 2px" }}>{event.title}</h1>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "0 0 20px" }}>{eventDateRange(event)}</p>

        <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)", padding: 24 }}>
          {state === "done" ? (
            <div style={{ textAlign: "center", padding: "16px 0" }}>
              <div style={{ width: 52, height: 52, borderRadius: "50%", background: "#fdecea", color: "#b3261e", display: "grid", placeItems: "center", margin: "0 auto 14px", fontSize: 22 }}><i className="fa-solid fa-circle-xmark" /></div>
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: "0 0 6px" }}>Thanks for letting us know</h2>
              <p style={{ fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--text-body)", margin: "0 0 18px" }}>We&apos;ve recorded that you won&apos;t be attending {event.title}.</p>
              <Link href={`/events/${event.slug}`} style={{ display: "inline-block", background: "var(--t360-blue)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, padding: "11px 26px", borderRadius: "var(--radius-pill)", textDecoration: "none" }}>Back to event</Link>
            </div>
          ) : (
            <>
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--gray-900)", margin: "0 0 4px" }}>Decline this invitation</h2>
              <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "0 0 18px" }}>Can&apos;t make it? Let the organizer know.</p>
              <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div><label style={labelStyle}>First name</label><input value={f.firstName} onChange={(e) => set("firstName", e.target.value)} style={inputStyle} /></div>
                  <div><label style={labelStyle}>Last name</label><input value={f.lastName} onChange={(e) => set("lastName", e.target.value)} style={inputStyle} /></div>
                </div>
                <div><label style={labelStyle}>Email *</label><input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} style={inputStyle} /></div>
                <div>
                  <label style={labelStyle}>Reason</label>
                  <select value={f.reason} onChange={(e) => set("reason", e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
                    {DECLINE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div><label style={labelStyle}>Comments (optional)</label><textarea value={f.comments} onChange={(e) => set("comments", e.target.value)} rows={3} style={{ ...inputStyle, resize: "vertical" }} /></div>
                {state === "error" && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "#b3261e", margin: 0 }}>{err}</p>}
                <button type="submit" disabled={state === "sending"} style={{ appearance: "none", border: "none", cursor: state === "sending" ? "default" : "pointer", background: "var(--gray-900)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, padding: "12px", borderRadius: "var(--radius-pill)", opacity: state === "sending" ? 0.6 : 1 }}>
                  {state === "sending" ? "Submitting..." : "Submit decline"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div style={{ minHeight: "60vh", display: "grid", placeItems: "center", textAlign: "center", padding: 40, fontFamily: "var(--font-body)", color: "var(--gray-800)" }}><div>{children}</div></div>;
}
