"use client";

import React from "react";
import type { EventInput } from "@/lib/events";

/* Live "Event landing page" preview shown in the sticky right column. Updates
   as the admin edits the form. Times use a period rather than a colon to keep
   copy colon-free per the house style. */

function parseDate(d: string): Date | null {
  if (!d) return null;
  const [y, m, day] = d.split("-").map(Number);
  if (!y || !m || !day) return null;
  return new Date(y, m - 1, day);
}
function badgeDate(d: string): string {
  const dt = parseDate(d);
  return dt ? dt.toLocaleDateString("en-US", { month: "short", day: "2-digit" }) : "";
}
function longDate(d: string): string {
  const dt = parseDate(d);
  return dt ? dt.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "";
}
function fmtTime(t: string): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  if (Number.isNaN(h)) return "";
  const ap = h >= 12 ? "PM" : "AM";
  const hh = ((h + 11) % 12) + 1;
  return `${hh}.${String(m ?? 0).padStart(2, "0")} ${ap}`;
}
function fmtRange(f: EventInput): string {
  const start = [longDate(f.startDate), fmtTime(f.startTime)].filter(Boolean).join(" ");
  const sameDay = f.startDate === f.endDate || !f.displayEndDate;
  const end = sameDay
    ? fmtTime(f.endTime)
    : [longDate(f.endDate), fmtTime(f.endTime)].filter(Boolean).join(" ");
  if (!start && !end) return "Date and time to be set";
  return [start, end].filter(Boolean).join(" to ");
}

export function EventPreview({ form }: { form: EventInput }) {
  const showPhysical = form.locationType === "Physical" || form.locationType === "Both";
  const mapQuery = encodeURIComponent([form.locationName, form.locationAddress].filter(Boolean).join(" "));

  return (
    <div>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 12px" }}>
        Previewing, Event landing page
      </p>

      <div style={{ background: "#f9fafb", borderRadius: "var(--radius-lg)", padding: 18 }}>
        <div style={{ background: "#fff", borderRadius: "var(--radius-md)", overflow: "hidden", boxShadow: "var(--shadow-sm)" }}>
          {/* Image / placeholder (2:1) */}
          <div style={{ position: "relative", width: "100%", aspectRatio: "2 / 1", background: "var(--blue-50)", display: "grid", placeItems: "center" }}>
            {form.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            ) : (
              <i className="fa-solid fa-image" style={{ fontSize: 34, color: "var(--blue-100)" }} />
            )}
            {badgeDate(form.startDate) && (
              <div style={{ position: "absolute", top: 12, left: 12, background: "#fff", borderRadius: 8, padding: "5px 10px", textAlign: "center", boxShadow: "var(--shadow-sm)", fontFamily: "var(--font-display)", lineHeight: 1.05 }}>
                <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase", color: "var(--t360-orange)" }}>{badgeDate(form.startDate).split(" ")[0]}</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: "var(--gray-900)" }}>{badgeDate(form.startDate).split(" ")[1]}</div>
              </div>
            )}
          </div>

          <div style={{ padding: "16px 18px 20px" }}>
            <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 19, color: "var(--gray-900)", margin: "0 0 8px", lineHeight: 1.25 }}>
              {form.title.trim() || "Untitled Event"}
            </h3>

            {(form.description ?? "").trim() && (
              <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-body)", margin: "0 0 14px", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                {(form.description ?? "").trim()}
              </p>
            )}

            {/* Location */}
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 10 }}>
              <i className="fa-solid fa-location-dot" style={{ fontSize: 14, color: "var(--t360-teal)", marginTop: 2, width: 16, textAlign: "center" }} />
              <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)", lineHeight: 1.4 }}>
                {form.locationType === "Virtual" && (form.virtualLink ? "Online event" : "Online event")}
                {form.locationType === "ToBeAnnounced" && "Location to be announced"}
                {showPhysical && (
                  <>
                    <div style={{ fontWeight: 600 }}>{form.locationName || "Venue name"}</div>
                    {form.locationAddress && <div style={{ color: "var(--text-muted)" }}>{form.locationAddress}</div>}
                    {mapQuery && (
                      <a href={`https://maps.google.com/?q=${mapQuery}`} target="_blank" rel="noreferrer" style={{ color: "var(--t360-blue)", fontWeight: 600, fontSize: 12.5 }}>
                        View on Map
                      </a>
                    )}
                  </>
                )}
                {!showPhysical && form.locationType === "Both" && form.virtualLink && <div style={{ color: "var(--text-muted)" }}>Online option available</div>}
              </div>
            </div>

            {/* Date / time */}
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 18 }}>
              <i className="fa-regular fa-clock" style={{ fontSize: 14, color: "var(--t360-teal)", marginTop: 2, width: 16, textAlign: "center" }} />
              <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)", lineHeight: 1.4 }}>
                {fmtRange(form)}
                {form.displayTimezone && form.timezone && <div style={{ color: "var(--text-muted)", fontSize: 12 }}>{form.timezone.replace("America/", "").replace("_", " ")}</div>}
              </div>
            </div>

            <button type="button" style={{ width: "100%", appearance: "none", border: "none", cursor: "default", background: "#111827", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, padding: "12px", borderRadius: "var(--radius-md)" }}>
              Register
            </button>
            <p style={{ textAlign: "center", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: "10px 0 0" }}>
              $XX to $XX
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
