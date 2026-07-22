import React from "react";

export type StatTone = "blue" | "navy" | "teal" | "orange";

export interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  value: React.ReactNode;
  label: React.ReactNode;
  tone?: StatTone;
}

/**
 * Stat callout — big number on a solid brand surface (the "5,934 Students
 * Taught" block on the site). Defaults to blue; `tone` switches surface.
 */
export function StatCard({
  value,
  label,
  tone = "blue",
  style = {},
  ...rest
}: StatCardProps) {
  const bg: Record<StatTone, string> = {
    blue: "var(--t360-blue)",
    navy: "var(--blue-900)",
    teal: "var(--t360-teal)",
    orange: "var(--t360-orange)",
  };
  return (
    <div
      style={{
        background: bg[tone],
        color: "#fff",
        borderRadius: "var(--radius-xl)",
        padding: "var(--space-6) var(--space-8)",
        boxShadow: "var(--shadow-md)",
        ...style,
      }}
      {...rest}
    >
      <div
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontSize: 52,
          lineHeight: 1,
          letterSpacing: "-.02em",
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontFamily: "var(--font-body)",
          fontWeight: 600,
          fontSize: 18,
          marginTop: 8,
          opacity: 0.92,
        }}
      >
        {label}
      </div>
    </div>
  );
}
