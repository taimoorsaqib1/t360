"use client";

import React from "react";
import Link from "next/link";

/* Footer Quick Link with an orange hover. Placeholder items (no href)
   render as plain, non-interactive text. */
export function QuickLink({
  label,
  href,
  baseStyle,
}: {
  label: string;
  href?: string;
  baseStyle: React.CSSProperties;
}) {
  const [hover, setHover] = React.useState(false);

  if (!href) {
    return <p style={baseStyle}>• {label}</p>;
  }
  return (
    <Link
      href={href}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...baseStyle,
        color: hover ? "var(--t360-orange)" : baseStyle.color,
        transition: "color var(--dur-fast) var(--ease-out)",
      }}
    >
      • {label}
    </Link>
  );
}
