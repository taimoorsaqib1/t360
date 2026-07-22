"use client";

import React from "react";
import { Badge } from "../core/Badge";
import { Button } from "../core/Button";
import { AssetSlot } from "../media/AssetSlot";

export interface CourseCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: string;
  domain?: string;
  format?: string;
  ceus?: number;
  duration?: string;
  price?: string;
  /** Real cover image URL/import. When omitted, a marked image slot shows. */
  cover?: string;
}

/**
 * Course card — the core product object for the catalog. Cover strip with
 * format badge, title, meta (domain · CEUs · duration), price + CTA.
 */
export function CourseCard({
  title,
  domain = "Medical",
  format = "On-demand",
  ceus = 2,
  duration = "3h",
  price = "$89",
  cover,
  style = {},
  ...rest
}: CourseCardProps) {
  const [hover, setHover] = React.useState(false);
  const formatTone = format.toLowerCase().includes("live") ? "teal" : "blue";
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "var(--white)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
        transform: hover ? "translateY(-4px)" : "none",
        transition:
          "box-shadow var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out)",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
      {...rest}
    >
      <div style={{ position: "relative" }}>
        <AssetSlot
          label={`${domain} course cover`}
          src={cover}
          radius="0px"
          marked={false}
          style={{ height: 132 }}
        />
        <div style={{ position: "absolute", top: 12, left: 12 }}>
          <Badge tone={formatTone} subtle={false}>
            {format}
          </Badge>
        </div>
      </div>
      <div
        style={{
          padding: "var(--space-5)",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          flex: 1,
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <Badge tone="gray">{domain}</Badge>
          <Badge tone="orange">{ceus} CEUs</Badge>
        </div>
        <h3
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: 18,
            lineHeight: 1.3,
            color: "var(--gray-900)",
            margin: 0,
            textWrap: "pretty",
          }}
        >
          {title}
        </h3>
        <div
          style={{
            fontFamily: "var(--font-body)",
            fontSize: 13.5,
            color: "var(--text-muted)",
            display: "flex",
            gap: 14,
          }}
        >
          <span>
            <i
              className="fa-regular fa-clock"
              style={{ color: "var(--gray-400)", marginRight: 5 }}
            />
            {duration}
          </span>
          <span>
            <i
              className="fa-solid fa-graduation-cap"
              style={{ color: "var(--gray-400)", marginRight: 5 }}
            />
            {ceus} CEUs
          </span>
        </div>
        <div
          style={{
            marginTop: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 6,
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 22,
              color: "var(--t360-blue)",
            }}
          >
            {price}
          </span>
          <Button variant="primary" size="sm">
            Enroll
          </Button>
        </div>
      </div>
    </div>
  );
}
