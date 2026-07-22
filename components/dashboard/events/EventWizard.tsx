"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  emptyEvent, eventReady, getEvent, createEvent, updateEvent, deleteEvent,
  type EventInput, type EventStatus,
} from "@/lib/events";
import { createCourse, listCoursesAll } from "@/lib/db";
import { EventBasicsForm } from "./EventBasicsForm";
import { EventPreview } from "./EventPreview";
import { TicketsTab } from "./TicketsTab";
import { FormSetupTab } from "./FormSetupTab";
import { PaymentsTab } from "./PaymentsTab";
import { Toast, TwoCol } from "./ui";

type TabKey = "basics" | "tickets" | "form" | "payments";

const TABS = [
  { key: "basics", label: "Event basics", icon: "fa-solid fa-circle-info" },
  { key: "tickets", label: "Tickets, add ons and codes", icon: "fa-solid fa-ticket" },
  { key: "form", label: "Form setup", icon: "fa-solid fa-list-check" },
  { key: "payments", label: "Payments", icon: "fa-solid fa-credit-card" },
];

function newTitle(): string {
  return `Untitled Event, created on ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`;
}

/* Course card "detail line" from an event's start date. */
function courseMeta(startDate: string): string {
  if (!startDate) return "";
  const [y, m, d] = startDate.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric" });
}

export function EventWizard({ eventId }: { eventId?: string }) {
  const router = useRouter();
  const [id, setId] = React.useState<string | undefined>(eventId);
  // New events start with a default title; existing ones load in the effect.
  // (Formatting to the calendar day keeps server/client render identical.)
  const [form, setForm] = React.useState<EventInput>(() => (eventId ? emptyEvent() : { ...emptyEvent(), title: newTitle() }));
  const [loaded, setLoaded] = React.useState(!eventId);
  const [busy, setBusy] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [tab, setTab] = React.useState<TabKey>("basics");
  const [toast, setToast] = React.useState<{ tone: "success" | "error"; msg: string } | null>(null);

  const set = React.useCallback((patch: Partial<EventInput>) => setForm((f) => ({ ...f, ...patch })), []);

  // Load an existing event (edit). New events are seeded in the initializer.
  React.useEffect(() => {
    if (!eventId) return;
    let active = true;
    getEvent(eventId)
      .then((rec) => {
        if (!active) return;
        if (rec) {
          // Strip the fields that aren't part of the editable input.
          const rest: Record<string, unknown> = { ...rec };
          for (const k of ["id", "slug", "registrationSlug", "createdAt", "updatedAt"]) delete rest[k];
          setForm({ ...emptyEvent(), ...(rest as Partial<EventInput>) });
        }
        setLoaded(true);
      })
      .catch(() => active && setLoaded(true));
    return () => { active = false; };
  }, [eventId]);

  const ready = eventReady(form);

  // Returns the event id on success (existing or newly created), else undefined.
  async function persist(nextStatus: EventStatus, successMsg: string): Promise<string | undefined> {
    setBusy(true);
    const wasActive = form.status === "active";
    try {
      const payload = { ...form, status: nextStatus };
      let eid = id;
      if (eid) {
        await updateEvent(eid, payload);
      } else {
        eid = await createEvent(payload);
        setId(eid);
        // Move to the edit URL so further saves update instead of duplicating.
        router.replace(`/dashboard/events/${eid}/edit`);
      }
      setForm((f) => ({ ...f, status: nextStatus }));
      setToast({ tone: "success", msg: successMsg });
      return eid;
    } catch (e) {
      setToast({ tone: "error", msg: e instanceof Error ? e.message : "Could not save the event." });
      return undefined;
    } finally {
      setBusy(false);
      // On first activation, offer to auto-create a Live course card.
      if (nextStatus === "active" && !wasActive) offerCourseCard();
    }
  }

  // Ask (once per event) whether to spawn a hidden Live course card pre-filled
  // from this event, ready to review and publish on the Courses page.
  async function offerCourseCard() {
    const eid = id;
    if (!eid) return;
    try {
      const existing = (await listCoursesAll()).find((c) => c.fromEventId === eid && !c.deleted);
      if (existing) return; // one-time only
      if (!window.confirm("Add this event as a Live course card to review on the Courses page?")) return;
      const ev = await getEvent(eid);
      if (!ev) return;
      await createCourse({
        title: ev.title, name: ev.title, format: "live", tag: "",
        meta: courseMeta(ev.startDate), badge: "", instructor: ev.organization || "",
        image: ev.imageUrl || "", link: "", eventSlug: ev.slug,
        highlight: false, hidden: true, fromEventId: eid, order: 0,
      });
      setToast({ tone: "success", msg: "Live course card created (hidden). Review and publish it in Courses." });
    } catch { /* ignore */ }
  }

  // Move to a tab that needs an event id, saving a draft first if necessary.
  async function gotoTab(target: TabKey) {
    let eid = id;
    if (!eid) eid = await persist("draft", "Draft saved.");
    if (eid) setTab(target);
  }

  async function remove() {
    if (!id) return;
    if (!window.confirm("Delete this event? This cannot be undone.")) return;
    try {
      await deleteEvent(id);
      router.push("/dashboard/events");
    } catch {
      setToast({ tone: "error", msg: "Could not delete the event." });
    }
  }

  if (!loaded) {
    return <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)", padding: 40 }}>Loading...</p>;
  }

  return (
    <div style={{ margin: "-8px 0" }}>
      {/* ── Top bar ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", paddingBottom: 16, borderBottom: "1px solid var(--border-subtle)" }}>
        <input
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          maxLength={100}
          aria-label="Event title"
          style={{
            flex: 1, minWidth: 220, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22,
            color: "var(--gray-900)", border: "1.5px solid transparent", borderRadius: 8, padding: "6px 10px",
            background: "transparent", outline: "none",
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--border-default)")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "transparent")}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {form.status === "active" && (
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "#1a7f52", background: "#e6f6ef", padding: "5px 11px", borderRadius: "var(--radius-pill)" }}>
              Active
            </span>
          )}
          <button type="button" onClick={() => router.push("/dashboard/events")} style={outlineBtn}>Go to dashboard</button>
          <button
            type="button"
            disabled={!ready || busy}
            onClick={() => persist("active", "Event activated.")}
            style={{ ...filledBtn, opacity: !ready || busy ? 0.5 : 1, cursor: !ready || busy ? "not-allowed" : "pointer" }}
            title={ready ? "" : "Fill the required fields first"}
          >
            Activate event
          </button>

          <div style={{ position: "relative" }}>
            <button type="button" onClick={() => setMenuOpen((o) => !o)} style={iconBtn} aria-label="More">
              <i className="fa-solid fa-ellipsis" />
            </button>
            {menuOpen && (
              <>
                <div onClick={() => setMenuOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
                <div style={{ position: "absolute", right: 0, top: "110%", zIndex: 21, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 180, overflow: "hidden" }}>
                  <MenuItem icon="fa-solid fa-floppy-disk" onClick={() => { setMenuOpen(false); persist(form.status, "Draft saved."); }}>Save draft</MenuItem>
                  {id && <MenuItem icon="fa-solid fa-trash" danger onClick={() => { setMenuOpen(false); remove(); }}>Delete event</MenuItem>}
                </div>
              </>
            )}
          </div>

          <button type="button" onClick={() => router.push("/dashboard/events")} style={iconBtn} aria-label="Close">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      </div>

      {/* ── Tab nav ── */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "14px 0 20px", borderBottom: "1px solid var(--border-subtle)" }}>
        {TABS.map((t) => {
          const enabled = true; // All four tabs are live in Part 4.
          const active = tab === t.key;
          return (
            <div
              key={t.key}
              onClick={() => { if (!enabled) return; if (t.key === "basics") setTab("basics"); else gotoTab(t.key as TabKey); }}
              title={enabled ? "" : "Available in a later step"}
              style={{
                display: "flex", alignItems: "center", gap: 9, padding: "9px 16px", borderRadius: "var(--radius-pill)",
                fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5,
                background: active ? "var(--blue-50)" : "transparent",
                color: active ? "var(--t360-blue)" : "var(--text-muted)",
                border: `1.5px solid ${active ? "var(--blue-100)" : "transparent"}`,
                cursor: enabled ? "pointer" : "not-allowed", opacity: enabled ? 1 : 0.55,
              }}
            >
              <i className={t.icon} style={{ fontSize: 13 }} />
              {t.label}
              {!enabled && <i className="fa-solid fa-lock" style={{ fontSize: 10, marginLeft: 2 }} />}
            </div>
          );
        })}
      </div>

      {/* ── Body (per active tab) ── */}
      {tab === "basics" && (
        <TwoCol
          left={
            <>
              <EventBasicsForm form={form} set={set} />
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => gotoTab("tickets")}
                  style={{ ...filledBtn, padding: "12px 34px", fontSize: 15, opacity: busy ? 0.6 : 1, cursor: busy ? "default" : "pointer" }}
                >
                  {busy ? "Saving..." : "Continue"}
                </button>
              </div>
            </>
          }
          right={<EventPreview form={form} />}
        />
      )}

      {tab === "tickets" && id && (
        <TicketsTab
          eventId={id}
          capacity={form.capacity ?? null}
          restrictOneType={form.restrictOneType ?? true}
          setEventField={set}
          onBack={() => setTab("basics")}
          onContinue={() => gotoTab("form")}
        />
      )}

      {tab === "form" && id && (
        <FormSetupTab
          eventId={id}
          limitOnePerEmail={form.limitOnePerEmail ?? true}
          marketingOptIn={form.marketingOptIn ?? true}
          optInListId={form.optInListId ?? ""}
          optInLabel={form.optInLabel ?? ""}
          setEventField={set}
          onBack={() => setTab("tickets")}
          onContinue={() => gotoTab("payments")}
        />
      )}

      {tab === "payments" && id && (
        <PaymentsTab
          eventId={id}
          form={form}
          isActive={form.status === "active"}
          ready={ready}
          setEventField={set}
          activating={busy}
          onBack={() => setTab("form")}
          onActivate={() => persist("active", "Event activated. Your registration page is live.")}
        />
      )}

      {toast && <Toast tone={toast.tone} onClose={() => setToast(null)}>{toast.msg}</Toast>}
    </div>
  );
}

function MenuItem({ icon, children, onClick, danger }: { icon: string; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", border: "none",
        cursor: "pointer", background: hover ? "var(--gray-50)" : "#fff", textAlign: "left",
        fontFamily: "var(--font-body)", fontSize: 13.5, color: danger ? "#b3261e" : "var(--gray-800)",
      }}
    >
      <i className={icon} style={{ fontSize: 12, width: 14 }} />
      {children}
    </button>
  );
}

const outlineBtn: React.CSSProperties = {
  appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)",
  color: "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5,
  padding: "9px 16px", borderRadius: "var(--radius-pill)",
};
const filledBtn: React.CSSProperties = {
  appearance: "none", border: "none", background: "var(--t360-blue)", color: "#fff",
  fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "10px 18px",
  borderRadius: "var(--radius-pill)",
};
const iconBtn: React.CSSProperties = {
  appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)",
  color: "var(--gray-800)", width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 15,
};
