import React from "react";

export interface AssetSlotProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Short description of the real image that belongs here. */
  label: string;
  /** Optional real image src. When provided, the slot renders the photo
   *  instead of the marked placeholder. */
  src?: string;
  /** Background used for the placeholder fill (keeps the layout on-brand). */
  background?: string;
  /** Font Awesome glyph class for the placeholder. */
  icon?: string;
  /** Border radius token (e.g. "var(--radius-xl)"). */
  radius?: string;
  /** Whether to draw the dashed "slot" outline + caption chip. */
  marked?: boolean;
}

/**
 * AssetSlot — a clearly-marked placeholder for real photography that the
 * client will supply later. Renders an on-brand gradient block overlaid with
 * a dashed outline and a "Image slot — <label>" caption so designers and
 * developers can see exactly which images still need to be dropped in.
 *
 * Swap a slot for production by passing `src` (a real image URL/import) — the
 * marker disappears and the photo fills the frame.
 */
export function AssetSlot({
  label,
  src,
  background = "linear-gradient(135deg, var(--blue-600), var(--teal-600))",
  icon = "fa-solid fa-image",
  radius = "var(--radius-xl)",
  marked = true,
  style = {},
  ...rest
}: AssetSlotProps) {
  if (src) {
    return (
      <div
        style={{
          borderRadius: radius,
          overflow: "hidden",
          ...style,
        }}
        {...rest}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={label}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`Image slot: ${label}`}
      style={{
        position: "relative",
        borderRadius: radius,
        overflow: "hidden",
        background,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        ...style,
      }}
      {...rest}
    >
      <i
        className={icon}
        style={{
          fontSize: 64,
          color: "rgba(255,255,255,0.28)",
        }}
        aria-hidden
      />
      {marked && (
        <>
          {/* dashed slot outline */}
          <span
            aria-hidden
            style={{
              position: "absolute",
              inset: 8,
              borderRadius: `calc(${radius} - 8px)`,
              border: "2px dashed rgba(255,255,255,0.6)",
              pointerEvents: "none",
            }}
          />
          {/* caption chip */}
          <span
            style={{
              position: "absolute",
              bottom: 10,
              left: "50%",
              transform: "translateX(-50%)",
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              maxWidth: "calc(100% - 28px)",
              padding: "5px 12px",
              borderRadius: "var(--radius-pill)",
              background: "rgba(13, 42, 94, 0.72)",
              color: "#fff",
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: 11.5,
              letterSpacing: ".02em",
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            <i className="fa-solid fa-arrow-up-from-bracket" aria-hidden />
            Image slot, {label}
          </span>
        </>
      )}
    </div>
  );
}
