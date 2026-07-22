"use client";

import React from "react";

export type SelectOption = string | { value: string; label: string };

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "style"> {
  label?: string;
  options?: SelectOption[];
  style?: React.CSSProperties;
}

/**
 * Select dropdown with label, matching Input styling. Native `▼` caret.
 */
export function Select({
  label,
  id,
  options = [],
  style = {},
  ...rest
}: SelectProps) {
  const selId =
    id || (label ? `sel-${label.replace(/\s+/g, "-").toLowerCase()}` : undefined);
  const [focus, setFocus] = React.useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, ...style }}>
      {label && (
        <label
          htmlFor={selId}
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
      <div style={{ position: "relative" }}>
        <select
          id={selId}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{
            appearance: "none",
            fontFamily: "var(--font-body)",
            fontSize: 15,
            color: "var(--gray-900)",
            padding: "12px 40px 12px 15px",
            borderRadius: "var(--radius-md)",
            border: `1.5px solid ${
              focus ? "var(--t360-blue)" : "var(--border-default)"
            }`,
            outline: "none",
            background: "var(--white)",
            boxShadow: focus ? "var(--ring)" : "none",
            width: "100%",
            cursor: "pointer",
          }}
          {...rest}
        >
          {options.map((o) => {
            const value = typeof o === "string" ? o : o.value;
            const text = typeof o === "string" ? o : o.label;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>
        <span
          style={{
            position: "absolute",
            right: 15,
            top: "50%",
            transform: "translateY(-50%)",
            pointerEvents: "none",
            color: "var(--gray-500)",
            fontSize: 12,
          }}
        >
          ▼
        </span>
      </div>
    </div>
  );
}
