"use client";

import React from "react";

export interface ValueCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: string;
  align?: React.CSSProperties["textAlign"];
}

/**
 * Value / feature card — the outline cards from the About page (Integrity,
 * Quality, Collaboration…). Centered title + supporting copy, blue ring on
 * hover.
 */
export function ValueCard({
  title,
  children,
  align = "center",
  style = {},
  ...rest
}: ValueCardProps) {
  const [hover, setHover] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "var(--white)",
        border: `1.5px solid ${hover ? "var(--blue-300)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-8) var(--space-6)",
        textAlign: align,
        boxShadow: hover ? "var(--shadow-md)" : "none",
        transition: "border-color var(--dur-base), box-shadow var(--dur-base)",
        ...style,
      }}
      {...rest}
    >
      <h3
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 22,
          color: "var(--gray-900)",
          margin: "0 0 10px",
        }}
      >
        {title}
      </h3>
      <p
        style={{
          fontFamily: "var(--font-body)",
          fontSize: 15.5,
          lineHeight: 1.6,
          color: "var(--text-body)",
          margin: 0,
        }}
      >
        {children}
      </p>
    </div>
  );
}
