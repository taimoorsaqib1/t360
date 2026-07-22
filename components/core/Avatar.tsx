import React from "react";

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  src?: string;
  name?: string;
  size?: number;
  ring?: boolean;
}

/**
 * Avatar — circular image or initials. Optional brand ring (the orange/blue
 * ring treatment seen on the site's founder/hero photos).
 */
export function Avatar({
  src = "",
  name = "",
  size = 48,
  ring = false,
  style = {},
  ...rest
}: AvatarProps) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "50%",
        flex: "none",
        overflow: "hidden",
        background: "var(--blue-600)",
        color: "#fff",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: size * 0.38,
        boxShadow: ring
          ? "0 0 0 3px var(--white), 0 0 0 6px var(--t360-orange)"
          : "none",
        ...style,
      }}
      {...rest}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        initials || "?"
      )}
    </span>
  );
}
