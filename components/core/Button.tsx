"use client";

import React from "react";

export type ButtonVariant =
  | "primary"
  | "accent"
  | "navy"
  | "teal"
  | "secondary"
  | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const SIZES: Record<ButtonSize, React.CSSProperties> = {
  sm: { padding: "9px 18px", fontSize: 14 },
  md: { padding: "13px 26px", fontSize: 15 },
  lg: { padding: "17px 34px", fontSize: 17 },
};

const VARIANTS: Record<ButtonVariant, React.CSSProperties> = {
  primary: { background: "var(--action-primary)", color: "#fff", border: "2px solid transparent", boxShadow: "var(--shadow-brand)" },
  accent: { background: "var(--action-accent)", color: "#fff", border: "2px solid transparent", boxShadow: "var(--shadow-accent)" },
  navy: { background: "var(--blue-900)", color: "#fff", border: "2px solid transparent", boxShadow: "var(--shadow-md)" },
  teal: { background: "var(--action-teal)", color: "#fff", border: "2px solid transparent", boxShadow: "0 12px 26px rgba(28,186,169,.28)" },
  secondary: { background: "transparent", color: "var(--t360-blue)", border: "2px solid var(--t360-blue)", boxShadow: "none" },
  ghost: { background: "transparent", color: "var(--t360-blue)", border: "2px solid transparent", boxShadow: "none" },
};

const HOVER_BG: Record<ButtonVariant, string> = {
  primary: "var(--action-primary-hover)",
  accent: "var(--action-accent-hover)",
  navy: "var(--blue-800)",
  teal: "var(--action-teal-hover)",
  secondary: "var(--blue-50)",
  // ghost is used for white-outline CTAs on dark sections; a translucent
  // white fill keeps the white label readable on hover (vs. a near-white tint).
  ghost: "rgba(255,255,255,0.18)",
};

/* Shared visual style for Button and LinkButton — pill shape, lift + darken
   on hover. */
export function composeButtonStyle(
  variant: ButtonVariant,
  size: ButtonSize,
  hover: boolean,
  disabled: boolean,
  fullWidth: boolean,
): React.CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    width: fullWidth ? "100%" : "auto",
    fontFamily: "var(--font-display)",
    fontWeight: 700,
    lineHeight: 1,
    borderRadius: "var(--radius-pill)",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.5 : 1,
    textDecoration: "none",
    transition:
      "background var(--dur-base) var(--ease-out), transform var(--dur-fast) var(--ease-out), box-shadow var(--dur-base) var(--ease-out)",
    transform: hover && !disabled ? "translateY(-2px)" : "none",
    ...VARIANTS[variant],
    ...SIZES[size],
    ...(hover && !disabled ? { background: HOVER_BG[variant] } : {}),
  };
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

/**
 * T360nBeyond Button — pill-shaped, confident CTA.
 * Primary = brand blue; accent = orange (single hot CTA); navy = deep;
 * teal; secondary = outline; ghost = text. Hover darkens + lifts 2px.
 */
export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  type = "button",
  disabled = false,
  iconLeft = null,
  iconRight = null,
  children,
  style = {},
  ...rest
}: ButtonProps) {
  const [hover, setHover] = React.useState(false);

  return (
    <button
      type={type}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ ...composeButtonStyle(variant, size, hover, disabled, fullWidth), ...style }}
      {...rest}
    >
      {iconLeft}
      {children}
      {iconRight}
    </button>
  );
}
