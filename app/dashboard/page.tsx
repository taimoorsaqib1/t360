"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { listCourses, listPosts, listAssociations, listMessages, listSubscribers, listConferences } from "@/lib/db";
import { listCampaigns } from "@/lib/campaigns";
import { listEvents } from "@/lib/events";

const CARDS = [
  { href: "/dashboard/courses", label: "Courses", icon: "fa-solid fa-graduation-cap", blurb: "Add and edit the courses shown on the site.", load: listCourses },
  { href: "/dashboard/blog", label: "Blog", icon: "fa-solid fa-pen-nib", blurb: "Write and publish posts for the public blog.", load: listPosts },
  { href: "/dashboard/associations", label: "Associations", icon: "fa-solid fa-sitemap", blurb: "Manage the T&I association links.", load: listAssociations },
  { href: "/dashboard/conferences", label: "Conferences", icon: "fa-solid fa-calendar-days", blurb: "Manage the conference schedule by year and month.", load: listConferences },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: "fa-solid fa-paper-plane", blurb: "Design and send email campaigns to your list.", load: listCampaigns },
  { href: "/dashboard/events", label: "Events", icon: "fa-solid fa-calendar-check", blurb: "Create registration pages and manage sign ups.", load: listEvents },
  { href: "/dashboard/contacts", label: "Contacts", icon: "fa-solid fa-address-book", blurb: "Manage contacts, lists, and blog subscribers.", load: listSubscribers },
  { href: "/dashboard/messages", label: "Messages", icon: "fa-solid fa-envelope", blurb: "Read messages sent from the Contact form.", load: listMessages },
];

export default function DashboardHome() {
  const { user } = useAuth();
  const [counts, setCounts] = React.useState<Record<string, number | null>>({});

  React.useEffect(() => {
    CARDS.forEach(async (c) => {
      try {
        const items = (await c.load()) as Array<{ deleted?: boolean }>;
        // Messages/subscribers carry a soft-delete flag; don't count trashed ones.
        const count = items.filter((i) => !i.deleted).length;
        setCounts((p) => ({ ...p, [c.href]: count }));
      } catch {
        setCounts((p) => ({ ...p, [c.href]: null }));
      }
    });
  }, []);

  return (
    <div>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--gray-900)", margin: 0 }}>
        Welcome back
      </h1>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--text-muted)", margin: "6px 0 28px" }}>
        Signed in as {user?.email}. Manage your site content below.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }}>
        {CARDS.map((c) => (
          <OverviewCard key={c.href} card={c} count={counts[c.href]} />
        ))}
      </div>
    </div>
  );
}

function OverviewCard({ card: c, count }: { card: (typeof CARDS)[number]; count: number | null | undefined }) {
  const [hover, setHover] = React.useState(false);
  return (
    <Link
      href={c.href}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "#fff",
        border: `1px solid ${hover ? "var(--t360-blue)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-lg)",
        boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
        padding: "24px 22px",
        display: "block",
        transform: hover ? "translateY(-4px)" : "none",
        transition:
          "box-shadow var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out), border-color var(--dur-base)",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 48,
          height: 48,
          borderRadius: "50%",
          background: hover ? "var(--t360-orange)" : "var(--t360-blue)",
          color: "#fff",
          fontSize: 20,
          marginBottom: 16,
          transition: "background var(--dur-base) var(--ease-out)",
        }}
      >
        <i className={c.icon} />
      </span>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, color: "var(--gray-900)", margin: "0 0 6px" }}>
        {c.label}
        <span style={{ color: "var(--t360-orange)", marginLeft: 8, fontSize: 16 }}>
          {count === undefined || count === null ? "" : count}
        </span>
      </h2>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--text-body)", margin: 0 }}>
        {c.blurb}
      </p>
    </Link>
  );
}
