"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { listMessages } from "@/lib/db";
import { LOGO_SRC } from "@/lib/site-data";
import { NotificationBell } from "@/components/dashboard/NotificationBell";

const NAV = [
  { label: "Overview", href: "/dashboard", icon: "fa-solid fa-gauge" },
  { label: "Courses", href: "/dashboard/courses", icon: "fa-solid fa-graduation-cap" },
  { label: "Blog", href: "/dashboard/blog", icon: "fa-solid fa-pen-nib" },
  { label: "Associations", href: "/dashboard/associations", icon: "fa-solid fa-sitemap" },
  { label: "Conferences", href: "/dashboard/conferences", icon: "fa-solid fa-calendar-days" },
  { label: "Campaigns", href: "/dashboard/campaigns", icon: "fa-solid fa-paper-plane" },
  { label: "Events", href: "/dashboard/events", icon: "fa-solid fa-calendar-check" },
  { label: "Contacts", href: "/dashboard/contacts", icon: "fa-solid fa-address-book" },
  { label: "Messages", href: "/dashboard/messages", icon: "fa-solid fa-envelope" },
];

const COLLAPSE_KEY = "t360_dash_collapsed";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [unread, setUnread] = React.useState<Record<string, number>>({});
  const [logoutHover, setLogoutHover] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);

  // Restore the collapsed preference so it persists globally across pages.
  React.useEffect(() => {
    try { if (localStorage.getItem(COLLAPSE_KEY) === "1") setCollapsed(true); } catch { /* ignore */ }
  }, []);
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  };

  React.useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // Keep the unread badges fresh: load on mount and whenever navigation lands
  // on a dashboard page (e.g. after opening an item marks it read).
  React.useEffect(() => {
    if (!user) return;
    let active = true;
    listMessages()
      .then((messages) => {
        if (!active) return;
        setUnread({
          "/dashboard/messages": messages.filter((x) => !x.read && !x.deleted).length,
        });
      })
      .catch(() => active && setUnread({}));
    return () => {
      active = false;
    };
  }, [user, pathname]);

  // The campaign builder and the event wizard need the full width for their
  // multi-column layouts (form + live preview).
  const wide = pathname.startsWith("/dashboard/campaigns/new")
    || pathname.startsWith("/dashboard/events/new")
    || /^\/dashboard\/events\/[^/]+\/(edit|landing-page)$/.test(pathname);

  if (loading || !user) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--gray-50)" }}>
        <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: `${collapsed ? 78 : 248}px 1fr`, background: "var(--gray-50)", transition: "grid-template-columns var(--dur-base) var(--ease-out)" }}>
      {/* Sidebar */}
      <aside
        style={{
          background: "var(--t360-blue)",
          color: "#fff",
          padding: collapsed ? "24px 12px" : "24px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 6,
          position: "sticky",
          top: 0,
          height: "100vh",
        }}
      >
        {/* Collapse / expand toggle — floats on the sidebar's right edge */}
        <button
          onClick={toggleCollapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          style={{
            position: "absolute", top: 30, right: -13, width: 26, height: 26, borderRadius: "50%",
            background: "#fff", color: "var(--t360-blue)", border: "1px solid var(--border-subtle)",
            boxShadow: "var(--shadow-sm)", cursor: "pointer", zIndex: 30, display: "grid", placeItems: "center",
          }}
        >
          <i className={`fa-solid fa-chevron-${collapsed ? "right" : "left"}`} style={{ fontSize: 11 }} />
        </button>

        <Link href="/" title="T360nBeyond" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 26, padding: collapsed ? 0 : "0 8px", justifyContent: collapsed ? "center" : "flex-start" }}>
          <Image src={LOGO_SRC} alt="T360nBeyond" width={40} height={40} />
          {!collapsed && <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>Dashboard</span>}
        </Link>

        {NAV.map((item) => {
          const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
          return <NavItem key={item.href} item={item} active={active} badge={unread[item.href] ?? 0} collapsed={collapsed} />;
        })}

        <div style={{ marginTop: "auto", borderTop: "1px solid rgba(255,255,255,.18)", paddingTop: 16 }}>
          {!collapsed && (
            <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "rgba(255,255,255,.7)", margin: "0 8px 10px", wordBreak: "break-all" }}>
              {user.email}
            </p>
          )}
          <button
            onClick={async () => {
              await logout();
              router.replace("/login");
            }}
            onMouseEnter={() => setLogoutHover(true)}
            onMouseLeave={() => setLogoutHover(false)}
            title="Log out"
            style={{
              width: "100%",
              appearance: "none",
              border: `1px solid ${logoutHover ? "var(--t360-orange)" : "rgba(255,255,255,.4)"}`,
              background: logoutHover ? "var(--t360-orange)" : "transparent",
              color: "#fff",
              cursor: "pointer",
              padding: collapsed ? "10px 0" : "10px 14px",
              borderRadius: "var(--radius-md)",
              fontFamily: "var(--font-display)",
              fontWeight: 600,
              fontSize: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              transform: logoutHover ? "translateY(-1px)" : "none",
              transition: "background var(--dur-fast), border-color var(--dur-fast), transform var(--dur-fast)",
            }}
          >
            <i className="fa-solid fa-arrow-right-from-bracket" />
            {!collapsed && "Log out"}
          </button>
        </div>
      </aside>

      {/* Content — widens when the sidebar is collapsed, and goes wide for the
          email builder so its 3-column design canvas has room to breathe. */}
      <main style={{ padding: "32px 40px", maxWidth: wide ? "100%" : collapsed ? 1500 : 1100, width: "100%" }}>
        {/* Top bar — global notification bell (new/lost subscribers, blog nudges). */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
          <NotificationBell collapsed={collapsed} />
        </div>
        {children}
      </main>
    </div>
  );
}

function NavItem({ item, active, badge, collapsed }: { item: { label: string; href: string; icon: string }; active: boolean; badge: number; collapsed: boolean }) {
  const [hover, setHover] = React.useState(false);
  return (
    <Link
      href={item.href}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={collapsed ? item.label : undefined}
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: collapsed ? "12px 0" : "11px 14px",
        justifyContent: collapsed ? "center" : "flex-start",
        borderRadius: "var(--radius-md)",
        fontFamily: "var(--font-display)",
        fontWeight: 600,
        fontSize: 14.5,
        color: "#fff",
        background: active ? "rgba(255,255,255,.16)" : hover ? "rgba(255,255,255,.09)" : "transparent",
        transform: hover && !active && !collapsed ? "translateX(3px)" : "none",
        transition: "background var(--dur-fast), transform var(--dur-fast)",
      }}
    >
      <i className={item.icon} style={{ width: 18, textAlign: "center", opacity: 0.9 }} />
      {!collapsed && item.label}
      {badge > 0 && !collapsed && (
        <span
          style={{
            marginLeft: "auto",
            minWidth: 20,
            height: 20,
            padding: "0 6px",
            borderRadius: "var(--radius-pill)",
            background: "var(--t360-orange)",
            color: "#fff",
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: 12,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {badge}
        </span>
      )}
      {badge > 0 && collapsed && (
        <span style={{ position: "absolute", top: 6, right: 12, width: 9, height: 9, borderRadius: "50%", background: "var(--t360-orange)", border: "1.5px solid var(--t360-blue)" }} />
      )}
    </Link>
  );
}
