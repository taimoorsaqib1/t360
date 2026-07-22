"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { eyebrow, h2, lead, wrap } from "@/lib/section-styles";
import { listConferences } from "@/lib/db";
import {
  CONFERENCES_SCHEDULE,
  CONFERENCES_INTRO,
  CONFERENCE_YEAR,
} from "./resourceData";

const MONTH_ORDER = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/* Unified shape for both live (Firestore) and static fallback conferences. */
interface Conf {
  year: string;
  month: string;
  title: string;
  association: string;
  dateFrom: string;
  dayOfWeek: string;
  duration: string;
  location: string;
  stateCountry: string;
  image?: string;
  link?: string;
}

// Static fallback carries the single CONFERENCE_YEAR.
const STATIC: Conf[] = CONFERENCES_SCHEDULE.map((c) => ({ ...c, year: CONFERENCE_YEAR }));

export function ConferencesView() {
  const router = useRouter();
  const [data, setData] = React.useState<Conf[]>(STATIC);
  const [year, setYear] = React.useState<string>("");
  const [month, setMonth] = React.useState<string>("");

  React.useEffect(() => {
    listConferences()
      .then((items) => {
        if (items.length) setData(items.map((c) => ({ ...c })));
      })
      .catch(() => {});
  }, []);

  // Years present, ascending; default to the first.
  const years = Array.from(new Set(data.map((c) => c.year))).sort((a, b) => a.localeCompare(b));
  const activeYear = year && years.includes(year) ? year : years[0] ?? "";

  // Months that have conferences for the active year, in calendar order.
  const months = MONTH_ORDER.filter((m) => data.some((c) => c.year === activeYear && c.month === m));
  const activeMonth = month && months.includes(month) ? month : months[0] ?? "";

  const shown = data.filter((c) => c.year === activeYear && c.month === activeMonth);

  return (
    <div>
      {/* ── Title + intro ────────────────────────────────────── */}
      <section style={{ background: "var(--wash-gradient)", padding: "64px 0 48px", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 900 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>Conferences</p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 40,
              lineHeight: 1.14,
              color: "var(--t360-blue)",
              letterSpacing: "-.02em",
              margin: "0 0 22px",
            }}
          >
            Upcoming Conferences, Connect, Learn, and Lead
          </h1>
          {CONFERENCES_INTRO.map((p) => (
            <p key={p.slice(0, 24)} style={{ ...lead, fontSize: 16.5, margin: "0 auto 14px", maxWidth: 820 }}>
              {p}
            </p>
          ))}
        </div>
      </section>

      {/* ── Year + month filter + cards ──────────────────────── */}
      <section style={{ background: "#fff", padding: "16px 0 72px" }}>
        {/* Wider than the standard wrap so cards use the side space and titles fit on one line. */}
        <div style={{ ...wrap, maxWidth: 1360 }}>
          {/* Year tabs (only when more than one year exists) */}
          {years.length > 1 ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
              {years.map((y) => (
                <MonthTab key={y} label={y} active={y === activeYear} onClick={() => { setYear(y); setMonth(""); }} />
              ))}
            </div>
          ) : (
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 24,
                color: "var(--gray-900)",
                margin: "0 0 18px",
              }}
            >
              {activeYear}
            </h2>
          )}

          {/* Month tabs */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              borderBottom: "1px solid var(--border-subtle)",
              paddingBottom: 16,
              marginBottom: 28,
            }}
          >
            {months.map((m) => (
              <MonthTab key={m} label={m} active={m === activeMonth} onClick={() => setMonth(m)} />
            ))}
          </div>

          {/* Conference cards */}
          {shown.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 22, alignItems: "start" }}>
              {shown.map((c) => (
                <ConferenceCard key={c.title} conference={c} onReadMore={() => (c.link ? window.open(c.link, "_blank", "noopener,noreferrer") : router.push("/contact"))} />
              ))}
            </div>
          ) : (
            <p style={{ ...lead, textAlign: "center" }}>
              Conference dates for {activeMonth || activeYear} will be announced soon.
            </p>
          )}
        </div>
      </section>

      {/* ── Closing CTA ──────────────────────────────────────── */}
      <section style={{ background: "var(--t360-blue)", padding: "72px 0", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 760 }}>
          <h2 style={{ ...h2, fontSize: 34, marginBottom: 16, color: "#fff" }}>
            Journey With Us Towards Excellence
          </h2>
          <p style={{ ...lead, margin: "0 auto 30px", maxWidth: 640, color: "rgba(255,255,255,.92)" }}>
            The journey to excellence isn&apos;t a sprint; it&apos;s a marathon. At
            T360nBeyond, we are ready to run that marathon with you, providing the
            training, support, and motivation you need to reach the finish line.
            Ready to take the first step?
          </p>
          <Button
            variant="accent"
            size="lg"
            onClick={() => router.push("/contact")}
            iconRight={<i className="fa-solid fa-arrow-right" />}
          >
            Contact Us
          </Button>
        </div>
      </section>
    </div>
  );
}

/* ── Local presentational helpers ───────────────────────────── */

function MonthTab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        appearance: "none",
        cursor: "pointer",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: 14.5,
        padding: "9px 18px",
        borderRadius: "var(--radius-pill)",
        border: `1.5px solid ${active || hover ? "var(--t360-blue)" : "var(--border-default)"}`,
        background: active ? "var(--t360-blue)" : hover ? "var(--blue-50)" : "#fff",
        color: active ? "#fff" : "var(--t360-orange)",
        transform: hover && !active ? "translateY(-1px)" : "none",
        transition: "background var(--dur-fast), color var(--dur-fast), border-color var(--dur-fast), transform var(--dur-fast)",
      }}
    >
      {label}
    </button>
  );
}

function ConferenceCard({ conference: c, onReadMore }: { conference: Conf; onReadMore: () => void }) {
  const [hover, setHover] = React.useState(false);
  const place = [c.location, c.stateCountry].filter(Boolean).join(", ");
  const schedule = [c.dayOfWeek, c.duration].filter(Boolean).join("  ·  ");
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "#fff",
        border: `1.5px solid ${hover ? "var(--t360-blue)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-lg)",
        boxShadow: hover ? "var(--shadow-md)" : "var(--shadow-sm)",
        transition: "border-color var(--dur-base), box-shadow var(--dur-base)",
        padding: "18px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div>
        {c.association && (
          <span style={{ display: "inline-block", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--t360-blue)", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: "var(--radius-pill)", padding: "2px 10px", marginBottom: 8 }}>
            {c.association}
          </span>
        )}
        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--t360-orange)", margin: 0, lineHeight: 1.3 }}>
          {c.title}
        </h3>
      </div>

      <div style={{ display: "grid", gap: 7 }}>
        {c.dateFrom && <MetaRow icon="fa-regular fa-calendar" primary={c.dateFrom} secondary={schedule} />}
        {place && <MetaRow icon="fa-solid fa-location-dot" primary={place} />}
      </div>

      <div style={{ marginTop: 2 }}>
        <Button variant="navy" size="sm" onClick={onReadMore}>
          Read More »
        </Button>
      </div>
    </div>
  );
}

function MetaRow({ icon, primary, secondary }: { icon: string; primary: string; secondary?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
      <i className={icon} style={{ color: "var(--t360-blue)", fontSize: 14, marginTop: 3, width: 16, textAlign: "center", flex: "none" }} aria-hidden />
      <div style={{ minWidth: 0 }}>
        <span style={{ fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--gray-800)", lineHeight: 1.4 }}>{primary}</span>
        {secondary && (
          <span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", lineHeight: 1.4, marginTop: 1 }}>{secondary}</span>
        )}
      </div>
    </div>
  );
}
