"use client";

import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getEventBySlug, listTickets, getLandingPage, eventDateRange, type EventRecord, type Ticket, type LandingPageBlock } from "@/lib/events";
import { LandingBlocks } from "./BlockRenderer";

const money = (n: number) => `$${n.toFixed(2)}`;

export function EventLanding({ slug }: { slug: string }) {
  const params = useSearchParams();
  const preview = params.get("preview") === "true"; // admin preview of a draft
  const [event, setEvent] = React.useState<EventRecord | null | undefined>(undefined);
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [blocks, setBlocks] = React.useState<LandingPageBlock[] | null>(null);

  React.useEffect(() => {
    getEventBySlug(slug)
      .then(async (e) => {
        setEvent(e);
        if (e) {
          setTickets(await listTickets(e.id).catch(() => []));
          const lp = await getLandingPage(e.id).catch(() => null);
          // Use the built landing page when published, or in admin preview mode.
          setBlocks(lp && lp.blocks?.length && (lp.status === "active" || preview) ? lp.blocks : null);
        }
      })
      .catch(() => setEvent(null));
  }, [slug, preview]);

  if (event === undefined) {
    return <div style={{ padding: "80px 20px", textAlign: "center", fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading...</div>;
  }
  if (!event || (event.status !== "active" && !preview)) {
    return (
      <div style={{ padding: "90px 20px", textAlign: "center" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 28, color: "var(--gray-900)", margin: "0 0 10px" }}>Event not available</h1>
        <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>This event may not be published yet, or the link has changed.</p>
      </div>
    );
  }

  const previewBanner = preview ? (
    <div style={{ background: "var(--t360-orange)", color: "#fff", textAlign: "center", padding: "8px 12px", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13 }}>
      Draft preview, not visible to the public yet
    </div>
  ) : null;

  const regTickets = tickets.filter((t) => t.kind === "ticket" && t.status === "available");
  const prices = regTickets.map((t) => t.price);
  const priceLabel = prices.length === 0 ? null : Math.min(...prices) === Math.max(...prices)
    ? (Math.min(...prices) === 0 ? "Free" : money(Math.min(...prices)))
    : `${money(Math.min(...prices))} to ${money(Math.max(...prices))}`;
  const showPhysical = event.locationType === "Physical" || event.locationType === "Both";
  const mapQuery = encodeURIComponent([event.locationName, event.locationAddress].filter(Boolean).join(" "));

  // A published, built landing page takes over; synced blocks pull live data.
  if (blocks) {
    return (
      <div style={{ background: "#fff", minHeight: "100vh" }}>
        {previewBanner}
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "44px 24px 80px" }}>
          <LandingBlocks blocks={blocks} event={event} tickets={tickets} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: "#fff", minHeight: "100vh" }}>
      {previewBanner}
      {event.imageUrl && (
        <div style={{ width: "100%", maxHeight: 440, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={event.imageUrl} alt="" style={{ width: "100%", maxHeight: 440, objectFit: "cover", display: "block" }} />
        </div>
      )}

      <div style={{ maxWidth: 820, margin: "0 auto", padding: "40px 24px 80px" }}>
        {event.eventType && (
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--t360-teal)", margin: "0 0 10px" }}>{event.eventType}</p>
        )}
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 38, lineHeight: 1.15, color: "var(--gray-900)", margin: "0 0 18px" }}>{event.title}</h1>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 28 }}>
          <InfoLine icon="fa-regular fa-clock">{eventDateRange(event)}{event.displayTimezone && event.timezone ? ` (${event.timezone.replace("America/", "").replace("_", " ")})` : ""}</InfoLine>
          {showPhysical && (
            <InfoLine icon="fa-solid fa-location-dot">
              {event.locationName || "Venue"}{event.locationAddress ? `, ${event.locationAddress}` : ""}
              {mapQuery && <> · <a href={`https://maps.google.com/?q=${mapQuery}`} target="_blank" rel="noreferrer" style={{ color: "var(--t360-blue)", fontWeight: 600 }}>View on Map</a></>}
            </InfoLine>
          )}
          {event.locationType === "Virtual" && <InfoLine icon="fa-solid fa-video">Online event</InfoLine>}
          {event.locationType === "ToBeAnnounced" && <InfoLine icon="fa-solid fa-location-dot">Location to be announced</InfoLine>}
          {priceLabel && <InfoLine icon="fa-solid fa-ticket">{priceLabel}</InfoLine>}
        </div>

        {event.description && (
          <p style={{ fontFamily: "var(--font-body)", fontSize: 16, lineHeight: 1.7, color: "var(--text-body)", whiteSpace: "pre-wrap", margin: "0 0 32px" }}>{event.description}</p>
        )}

        <Link
          href={`/events/${event.slug}/register`}
          style={{ display: "inline-flex", alignItems: "center", gap: 10, background: "var(--t360-orange)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, padding: "14px 34px", borderRadius: "var(--radius-pill)", textDecoration: "none" }}
        >
          Register <i className="fa-solid fa-arrow-right" style={{ fontSize: 13 }} />
        </Link>

        {event.displayContactInfo && (event.organization || event.phoneNumber || event.replyToEmail) && (
          <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "26px 0 0" }}>
            Questions? {[event.organization, event.phoneNumber, event.replyToEmail].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}

function InfoLine({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", fontFamily: "var(--font-body)", fontSize: 15, color: "var(--gray-800)" }}>
      <i className={icon} style={{ fontSize: 15, color: "var(--t360-teal)", marginTop: 3, width: 18, textAlign: "center" }} />
      <span>{children}</span>
    </div>
  );
}
