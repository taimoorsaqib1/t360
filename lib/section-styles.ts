import React from "react";

/* Shared typographic + layout primitives used across the marketing screens. */

export const eyebrow: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 700,
  fontSize: 13,
  letterSpacing: ".12em",
  textTransform: "uppercase",
  color: "var(--t360-blue)",
};

export const h2: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 800,
  fontSize: 36,
  color: "var(--gray-900)",
  letterSpacing: "-.02em",
  lineHeight: 1.15,
  margin: 0,
};

export const lead: React.CSSProperties = {
  fontFamily: "var(--font-body)",
  fontSize: 18,
  lineHeight: 1.7,
  color: "var(--text-body)",
};

export const wrap: React.CSSProperties = {
  maxWidth: 1200,
  margin: "0 auto",
  padding: "0 24px",
};
