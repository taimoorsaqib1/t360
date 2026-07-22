import React from "react";

export interface PortraitProps {
  size?: number;
  /** Real portrait photo URL/import. When omitted, the brand motif shows. */
  src?: string;
  /** Accessible / slot label for the image. */
  label?: string;
}

/**
 * Brand portrait device — a brand-blue disc with an offset orange arc behind,
 * the recognizable T360 hero/founder treatment. Drop in a real cropped
 * portrait via `src`; otherwise it renders the on-brand placeholder.
 */
export function Portrait({
  size = 420,
  src,
  label = "Hero portrait",
}: PortraitProps) {
  return (
    <div style={{ position: "relative", width: size, height: size, flex: "none" }}>
      {/* offset orange arc */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: "var(--t360-orange)",
          transform: "translate(10px, 18px)",
        }}
      />
      {/* blue disc holding the portrait / placeholder */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: "var(--t360-blue)",
          overflow: "hidden",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
        }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={label}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <>
            <i
              className="fa-solid fa-user-tie"
              style={{
                fontSize: size * 0.62,
                color: "rgba(255,255,255,.22)",
                marginBottom: -size * 0.04,
              }}
              aria-hidden
            />
            <span
              style={{
                position: "absolute",
                bottom: size * 0.12,
                left: "50%",
                transform: "translateX(-50%)",
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "5px 12px",
                borderRadius: "var(--radius-pill)",
                background: "rgba(13, 42, 94, 0.72)",
                color: "#fff",
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: 11.5,
                letterSpacing: ".02em",
                whiteSpace: "nowrap",
              }}
            >
              <i className="fa-solid fa-arrow-up-from-bracket" aria-hidden />
              Image slot, {label}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
