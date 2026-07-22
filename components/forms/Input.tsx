"use client";

import React from "react";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "style"> {
  label?: string;
  helper?: string;
  error?: string;
  style?: React.CSSProperties;
}

/**
 * Text input with label + optional helper/error. Rounded, soft border,
 * blue focus ring.
 */
export function Input({
  label,
  helper,
  error,
  id,
  type = "text",
  style = {},
  ...rest
}: InputProps) {
  const inputId =
    id || (label ? `in-${label.replace(/\s+/g, "-").toLowerCase()}` : undefined);
  const [focus, setFocus] = React.useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, ...style }}>
      {label && (
        <label
          htmlFor={inputId}
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: 14,
            color: "var(--gray-800)",
          }}
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        type={type}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          fontFamily: "var(--font-body)",
          fontSize: 15,
          color: "var(--gray-900)",
          padding: "12px 15px",
          borderRadius: "var(--radius-md)",
          border: `1.5px solid ${
            error
              ? "var(--error)"
              : focus
                ? "var(--t360-blue)"
                : "var(--border-default)"
          }`,
          outline: "none",
          background: "var(--white)",
          boxShadow: focus ? "var(--ring)" : "none",
          transition: "border-color var(--dur-fast), box-shadow var(--dur-fast)",
          width: "100%",
        }}
        {...rest}
      />
      {(helper || error) && (
        <span
          style={{
            fontSize: 12.5,
            color: error ? "var(--error)" : "var(--text-muted)",
          }}
        >
          {error || helper}
        </span>
      )}
    </div>
  );
}
