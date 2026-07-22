"use client";

import React from "react";
import {
  eventDateRange, priceRangeLabel,
  type EventRecord, type Ticket, type LandingPageBlock,
} from "@/lib/events";

type Align = "left" | "center" | "right";
const s = (b: LandingPageBlock, k: string, d?: unknown) => (b.settings?.[k] ?? d);

function fmtStart(dateStr: string, style: string): string {
  if (!dateStr) return "";
  const [y, m, day] = dateStr.split("-").map(Number);
  if (!y || !m || !day) return "";
  const dt = new Date(y, m - 1, day);
  return style === "long"
    ? dt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : dt.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
}

function toEmbed(url: string): string {
  if (!url) return "";
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return url;
}

/* Renders one landing-page block. Synced blocks read live Event data; standard
   blocks read their own settings/content. Shared by the admin canvas and the
   public page so the preview matches the live page exactly. */
export function BlockView({ block: b, event, tickets }: { block: LandingPageBlock; event: EventRecord; tickets: Ticket[] }) {
  const align = (s(b, "align", "left") as Align);
  const color = (s(b, "color") as string) || "var(--gray-900)";

  switch (b.type) {
    case "title":
      return <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: (s(b, "fontSize", 38) as number), lineHeight: 1.15, color, textAlign: align, margin: "0 0 4px" }}>{event.title || "Untitled Event"}</h1>;

    case "description":
      return event.description ? <p style={{ fontFamily: "var(--font-body)", fontSize: (s(b, "fontSize", 16) as number), lineHeight: 1.7, color: color === "var(--gray-900)" ? "var(--text-body)" : color, textAlign: align, whiteSpace: "pre-wrap", margin: 0 }}>{event.description}</p> : null;

    case "image":
      return event.imageUrl ? (
        <div style={{ textAlign: align }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={event.imageUrl} alt={event.title} style={{ width: "100%", maxWidth: (s(b, "maxWidth", 800) as number), borderRadius: 10, display: "inline-block" }} />
        </div>
      ) : <Placeholder label="Event image" />;

    case "location": {
      const showMap = s(b, "showMap", true) as boolean;
      const physical = event.locationType === "Physical" || event.locationType === "Both";
      const mapQ = encodeURIComponent([event.locationName, event.locationAddress].filter(Boolean).join(" "));
      return (
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start", textAlign: align, justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start" }}>
          <i className="fa-solid fa-location-dot" style={{ fontSize: 15, color: "var(--t360-teal)", marginTop: 3 }} />
          <span style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--gray-800)" }}>
            {physical ? <>{event.locationName || "Venue"}{event.locationAddress ? `, ${event.locationAddress}` : ""}{showMap && mapQ ? <> · <a href={`https://maps.google.com/?q=${mapQ}`} target="_blank" rel="noreferrer" style={{ color: "var(--t360-blue)", fontWeight: 600 }}>View on Map</a></> : null}</> : null}
            {event.locationType === "Virtual" ? "Online event" : null}
            {event.locationType === "ToBeAnnounced" ? "Location to be announced" : null}
          </span>
        </div>
      );
    }

    case "start_date":
      return <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: (s(b, "fontSize", 18) as number), color, textAlign: align, margin: 0 }}>{fmtStart(event.startDate, s(b, "dateFormat", "short") as string) || "Date to be set"}</p>;

    case "date_time":
      return (
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start", textAlign: align, justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start" }}>
          <i className="fa-regular fa-clock" style={{ fontSize: 15, color: "var(--t360-teal)", marginTop: 3 }} />
          <span style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--gray-800)" }}>{eventDateRange(event)}{event.displayTimezone && event.timezone ? ` (${event.timezone.replace("America/", "").replace("_", " ")})` : ""}</span>
        </div>
      );

    case "price": {
      const range = priceRangeLabel(tickets);
      const startingOnly = s(b, "startingOnly", false) as boolean;
      const label = !range ? "" : startingOnly && range.includes(" to ") ? `From ${range.split(" to ")[0]}` : range;
      return label ? <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: (s(b, "fontSize", 20) as number), color, textAlign: align, margin: 0 }}>{label}</p> : null;
    }

    case "event_link": {
      const size = s(b, "size", "md") as string;
      const pad = size === "lg" ? "16px 40px" : size === "sm" ? "9px 20px" : "13px 32px";
      return (
        <div style={{ textAlign: align }}>
          <a href={`/events/${event.slug}/register`} style={{ display: "inline-flex", alignItems: "center", gap: 9, background: (s(b, "color", "var(--t360-orange)") as string), color: "#fff", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, padding: pad, borderRadius: "var(--radius-pill)", textDecoration: "none" }}>
            {(b.settings?.label as string) || "Register"}
          </a>
        </div>
      );
    }

    case "text":
      return <div className="t360-article" style={{ fontFamily: "var(--font-body)", fontSize: 15.5, lineHeight: 1.7, color: "var(--text-body)" }} dangerouslySetInnerHTML={{ __html: b.content || "<p>Add your text here.</p>" }} />;

    case "standard_image": {
      const src = s(b, "src") as string;
      const img = src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={(s(b, "alt", "") as string)} style={{ width: "100%", maxWidth: (s(b, "maxWidth", 800) as number), borderRadius: 10, display: "inline-block" }} />
      ) : <Placeholder label="Upload an image" />;
      const url = s(b, "url") as string;
      return <div style={{ textAlign: align }}>{url ? <a href={url} target="_blank" rel="noreferrer">{img}</a> : img}</div>;
    }

    case "divider":
      return <hr style={{ border: "none", borderTop: `${(s(b, "thickness", 1) as number)}px ${(s(b, "style", "solid") as string)} ${(s(b, "color", "var(--border-default)") as string)}`, margin: 0 }} />;

    case "spacer":
      return <div style={{ height: (s(b, "height", 24) as number) }} />;

    case "button": {
      const size = s(b, "size", "md") as string;
      const pad = size === "lg" ? "15px 38px" : size === "sm" ? "8px 18px" : "12px 28px";
      return (
        <div style={{ textAlign: align }}>
          <a href={(s(b, "url", "#") as string)} target="_blank" rel="noreferrer" style={{ display: "inline-block", background: (s(b, "color", "var(--t360-blue)") as string), color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, padding: pad, borderRadius: "var(--radius-pill)", textDecoration: "none" }}>
            {b.content || "Button"}
          </a>
        </div>
      );
    }

    case "video": {
      const embed = toEmbed(s(b, "url", "") as string);
      return embed ? (
        <div style={{ position: "relative", paddingTop: "56.25%", borderRadius: 10, overflow: "hidden", background: "#000" }}>
          <iframe src={embed} title="Video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }} />
        </div>
      ) : <Placeholder label="Add a video URL" />;
    }

    default:
      return null;
  }
}

function Placeholder({ label }: { label: string }) {
  return (
    <div style={{ width: "100%", aspectRatio: "2 / 1", background: "var(--blue-50)", borderRadius: 10, display: "grid", placeItems: "center", color: "var(--blue-100)", fontFamily: "var(--font-body)", fontSize: 13 }}>
      <span><i className="fa-solid fa-image" style={{ marginRight: 8 }} />{label}</span>
    </div>
  );
}

/* Renders an ordered list of blocks (used by the public landing page). */
export function LandingBlocks({ blocks, event, tickets, gap = 20 }: { blocks: LandingPageBlock[]; event: EventRecord; tickets: Ticket[]; gap?: number }) {
  const ordered = [...blocks].sort((a, b) => a.order - b.order);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap }}>
      {ordered.map((b) => <BlockView key={b.id} block={b} event={event} tickets={tickets} />)}
    </div>
  );
}
