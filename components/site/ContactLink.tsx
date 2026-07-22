"use client";

import React from "react";

/* Footer "Get in touch" row, a clickable contact link with an orange hover
   on both the icon and the text. */
export function ContactLink({
  icon,
  href,
  external,
  baseStyle,
  children,
}: {
  icon: string;
  href: string;
  external?: boolean;
  baseStyle: React.CSSProperties;
  children: React.ReactNode;
}) {
  const [hover, setHover] = React.useState(false);
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...baseStyle,
        color: hover ? "var(--t360-orange)" : baseStyle.color,
        transition: "color var(--dur-fast) var(--ease-out)",
      }}
    >
      <i
        className={icon}
        style={{
          color: hover ? "var(--t360-orange)" : "var(--t360-blue)",
          transition: "color var(--dur-fast) var(--ease-out)",
        }}
      />{" "}
      {children}
    </a>
  );
}
