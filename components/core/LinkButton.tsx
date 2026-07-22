"use client";

import React from "react";
import Link from "next/link";
import { composeButtonStyle, type ButtonSize, type ButtonVariant } from "./Button";

export interface LinkButtonProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * A link that looks and behaves like <Button> (same pill style, lift + darken
 * on hover). Use for navigation CTAs instead of an unstyled <a>. Internal
 * paths/hashes use next/link; http/mailto/tel render a plain <a>.
 */
export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  fullWidth = false,
  iconLeft = null,
  iconRight = null,
  style = {},
  children,
}: LinkButtonProps) {
  const [hover, setHover] = React.useState(false);
  const composed = {
    ...composeButtonStyle(variant, size, hover, false, fullWidth),
    ...style,
  };
  const handlers = {
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
  };

  const isExternal = /^(https?:|mailto:|tel:)/.test(href);
  const isHttp = /^https?:/.test(href);

  const inner = (
    <>
      {iconLeft}
      {children}
      {iconRight}
    </>
  );

  if (isExternal) {
    return (
      <a
        href={href}
        target={isHttp ? "_blank" : undefined}
        rel={isHttp ? "noopener noreferrer" : undefined}
        style={composed}
        {...handlers}
      >
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} style={composed} {...handlers}>
      {inner}
    </Link>
  );
}
