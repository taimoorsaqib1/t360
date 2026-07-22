import React from "react";

export type BadgeTone = "blue" | "orange" | "teal" | "gray" | "success";

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  subtle?: boolean;
}

/**
 * Small status / category label. Soft tinted background by tone, or solid
 * brand fill when `subtle={false}`.
 */
export function Badge({
  tone = "blue",
  subtle = true,
  children,
  style = {},
  ...rest
}: BadgeProps) {
  const solid: Record<BadgeTone, { bg: string; fg: string }> = {
    blue: { bg: "var(--t360-blue)", fg: "#fff" },
    orange: { bg: "var(--t360-orange)", fg: "#fff" },
    teal: { bg: "var(--t360-teal)", fg: "#fff" },
    gray: { bg: "var(--gray-600)", fg: "#fff" },
    success: { bg: "var(--success)", fg: "#fff" },
  };
  const tints: Record<BadgeTone, { bg: string; fg: string }> = {
    blue: { bg: "var(--blue-100)", fg: "var(--blue-800)" },
    orange: { bg: "var(--orange-100)", fg: "var(--orange-700)" },
    teal: { bg: "var(--teal-100)", fg: "var(--teal-700)" },
    gray: { bg: "var(--gray-100)", fg: "var(--gray-700)" },
    success: { bg: "#E2F4EA", fg: "#157A43" },
  };
  const c = (subtle ? tints : solid)[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: 12,
        letterSpacing: ".03em",
        padding: "5px 11px",
        borderRadius: "var(--radius-pill)",
        background: c.bg,
        color: c.fg,
        lineHeight: 1,
        ...style,
      }}
      {...rest}
    >
      {children}
    </span>
  );
}
