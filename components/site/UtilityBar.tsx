"use client";

import React from "react";
import { CONTACT } from "@/lib/site-data";

/* Top utility bar (blue), contact details + search/social/login.
   Every item is a real link/button with a hover state. Social and login
   targets are placeholders, swap in the real profile/auth URLs. */

const TEL_HREF = `tel:${CONTACT.phoneIntl.replace(/[^+\d]/g, "")}`;
const MAIL_HREF = `mailto:${CONTACT.email}`;

const SOCIALS: { icon: string; label: string; href: string }[] = [
  { icon: "fa-brands fa-instagram", label: "Instagram", href: "https://instagram.com" },
  { icon: "fa-brands fa-linkedin-in", label: "LinkedIn", href: "https://linkedin.com" },
  { icon: "fa-brands fa-facebook-f", label: "Facebook", href: "https://facebook.com" },
];

export function UtilityBar() {
  const [searchOpen, setSearchOpen] = React.useState(false);

  return (
    <div style={{ background: "var(--t360-blue)", color: "#fff" }}>
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "10px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        {/* Contact details */}
        <div style={{ display: "flex", alignItems: "center", gap: 26, flexWrap: "wrap" }}>
          <TextLink icon="fa-solid fa-phone" href={TEL_HREF} label="Call us">
            {CONTACT.phone}
          </TextLink>
          <TextLink icon="fa-solid fa-envelope" href={MAIL_HREF} label="Email us">
            {CONTACT.email}
          </TextLink>
          <span style={{ ...itemStyle, opacity: 0.95 }}>
            <i className="fa-regular fa-clock" /> {CONTACT.hours}
          </span>
        </div>

        {/* Search + social + login */}
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {searchOpen && (
            <form
              onSubmit={(e) => e.preventDefault()}
              style={{ display: "flex", alignItems: "center" }}
            >
              <input
                autoFocus
                type="search"
                placeholder="Search…"
                aria-label="Search the site"
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: 13.5,
                  color: "var(--gray-900)",
                  padding: "5px 12px",
                  borderRadius: "var(--radius-pill)",
                  border: "none",
                  outline: "none",
                  width: 180,
                }}
              />
            </form>
          )}
          <IconLink
            icon="fa-solid fa-magnifying-glass"
            label={searchOpen ? "Close search" : "Search"}
            onClick={() => setSearchOpen((o) => !o)}
            expanded={searchOpen}
          />
          {SOCIALS.map((s) => (
            <IconLink key={s.label} icon={s.icon} label={s.label} href={s.href} />
          ))}
          <TextLink icon="fa-regular fa-user" href="/login" label="Login or Register" gap={6}>
            Login / Register
          </TextLink>
        </div>
      </div>
    </div>
  );
}

/* ── helpers ─────────────────────────────────────────────────── */

const itemStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  color: "#fff",
  fontSize: 14,
  fontFamily: "var(--font-body)",
};

function TextLink({
  icon,
  href,
  label,
  gap = 8,
  children,
}: {
  icon: string;
  href: string;
  label: string;
  gap?: number;
  children: React.ReactNode;
}) {
  const [hover, setHover] = React.useState(false);
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      aria-label={label}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...itemStyle,
        gap,
        color: hover ? "var(--t360-orange)" : "#fff",
        textDecoration: hover ? "underline" : "none",
        textUnderlineOffset: 3,
        transition: "color var(--dur-fast) var(--ease-out)",
      }}
    >
      <i className={icon} aria-hidden />
      {children}
    </a>
  );
}

function IconLink({
  icon,
  label,
  href,
  onClick,
  expanded,
}: {
  icon: string;
  label: string;
  href?: string;
  onClick?: () => void;
  expanded?: boolean;
}) {
  const [hover, setHover] = React.useState(false);
  const style: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: "transparent",
    border: "none",
    padding: 0,
    cursor: "pointer",
    fontSize: 15,
    color: hover ? "var(--t360-orange)" : "#fff",
    transform: hover ? "translateY(-1px)" : "none",
    transition: "color var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out)",
  };

  if (href) {
    const external = href.startsWith("http");
    return (
      <a
        href={href}
        aria-label={label}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={style}
      >
        <i className={icon} aria-hidden />
      </a>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={style}
    >
      <i className={icon} aria-hidden />
    </button>
  );
}
