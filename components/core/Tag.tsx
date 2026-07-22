import React from "react";

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  active?: boolean;
}

/**
 * Tag / chip — outline pill for filters, topics, course domains.
 * Becomes active (filled blue) when `active`.
 */
export function Tag({
  active = false,
  children,
  style = {},
  ...rest
}: TagProps) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontFamily: "var(--font-body)",
        fontWeight: 600,
        fontSize: 13,
        padding: "6px 14px",
        borderRadius: "var(--radius-pill)",
        cursor: rest.onClick ? "pointer" : "default",
        border: active
          ? "1px solid var(--t360-blue)"
          : "1px solid var(--border-default)",
        background: active ? "var(--t360-blue)" : "var(--white)",
        color: active ? "#fff" : "var(--gray-700)",
        transition: "all var(--dur-fast) var(--ease-out)",
        ...style,
      }}
      {...rest}
    >
      {children}
    </span>
  );
}
