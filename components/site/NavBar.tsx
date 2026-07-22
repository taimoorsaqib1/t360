"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  NAV_ITEMS,
  LOGO_SRC,
  type NavItem,
  type NavSubItem,
} from "@/lib/site-data";

/* Main nav (white) — sticky logo + uppercase nav. Active item turns orange,
   resolved from the current pathname. */
export function NavBar() {
  const pathname = usePathname();

  return (
    <nav
      style={{
        background: "#fff",
        boxShadow: "var(--shadow-sm)",
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "12px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Link href="/" aria-label="T360nBeyond home" style={{ display: "inline-flex" }}>
          <Image src={LOGO_SRC} alt="T360nBeyond" width={60} height={60} priority />
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.label} item={item} pathname={pathname} />
          ))}
        </div>
      </div>
    </nav>
  );
}

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const [open, setOpen] = React.useState(false);
  const [hover, setHover] = React.useState(false);
  const isActive = item.href
    ? item.href === "/"
      ? pathname === "/"
      : pathname.startsWith(item.href)
    : false;

  const hasMenu = !!item.submenu?.length;
  // Orange when active, hovered, or (for dropdown items) the menu is open.
  const highlight = isActive || hover || (hasMenu && open);

  const content = (
    <span
      style={{
        fontFamily: "var(--font-display)",
        fontWeight: 600,
        fontSize: 15,
        textTransform: "uppercase",
        letterSpacing: ".02em",
        cursor: item.href ? "pointer" : "default",
        color: highlight ? "var(--t360-orange)" : "var(--t360-blue)",
        display: "flex",
        alignItems: "center",
        gap: 6,
        transition: "color var(--dur-fast) var(--ease-out)",
      }}
    >
      {item.label}
      {item.caret && (
        <i
          className="fa-solid fa-caret-down"
          style={{
            fontSize: 12,
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform var(--dur-fast) var(--ease-out)",
          }}
        />
      )}
    </span>
  );

  const trigger = !item.href ? (
    // Present in the design, not yet built — render inert.
    <span aria-disabled>{content}</span>
  ) : (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      aria-haspopup={hasMenu ? "menu" : undefined}
      aria-expanded={hasMenu ? open : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {content}
    </Link>
  );

  if (!hasMenu) return trigger;

  return (
    <div
      style={{ position: "relative" }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {trigger}
      {open && (
        // paddingTop keeps a hover "bridge" so the menu doesn't close in the gap
        <div
          role="menu"
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            paddingTop: 14,
            zIndex: 60,
          }}
        >
          <div
            style={{
              minWidth: 200,
              background: "#fff",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md)",
              boxShadow: "var(--shadow-lg)",
              padding: 8,
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {item.submenu!.map((sub) => (
              <SubLink key={sub.label} sub={sub} pathname={pathname} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SubLink({ sub, pathname }: { sub: NavSubItem; pathname: string }) {
  const [hover, setHover] = React.useState(false);
  // Active when the current route matches this item (ignore any query string).
  const isActive = pathname === sub.href.split("?")[0];
  const highlight = hover || isActive;
  return (
    <Link
      href={sub.href}
      role="menuitem"
      aria-current={isActive ? "page" : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "10px 14px",
        borderRadius: "var(--radius-sm)",
        fontFamily: "var(--font-display)",
        fontWeight: isActive ? 700 : 600,
        fontSize: 14,
        color: highlight ? "var(--t360-orange)" : "var(--t360-blue)",
        background: highlight ? "var(--blue-50)" : "transparent",
        transition: "background var(--dur-fast), color var(--dur-fast)",
        whiteSpace: "nowrap",
      }}
    >
      {sub.label}
      {isActive && <i className="fa-solid fa-check" style={{ fontSize: 12 }} aria-hidden />}
    </Link>
  );
}
