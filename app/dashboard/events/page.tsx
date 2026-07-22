"use client";

import Link from "next/link";
import { EventsList } from "@/components/dashboard/events/EventsList";

export default function EventsPage() {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 6 }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 28, color: "var(--gray-900)", margin: 0 }}>Events</h1>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--text-muted)", margin: "6px 0 0" }}>
            Create registration pages and manage sign ups for your classes and events.
          </p>
        </div>
        <Link
          href="/dashboard/events/new"
          style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "var(--t360-blue)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "11px 20px", borderRadius: "var(--radius-pill)", textDecoration: "none" }}
        >
          <i className="fa-solid fa-plus" /> Create an event
        </Link>
      </div>

      <div style={{ marginTop: 22 }}>
        <EventsList />
      </div>
    </div>
  );
}
