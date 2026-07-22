"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { eyebrow, lead, wrap } from "@/lib/section-styles";
import {
  RESOURCE_SECTIONS,
  CEU_TABLE,
  type ResourceItem,
  type ResourceSectionKey,
} from "./resourceData";

const CONTACT_MAILTO = "mailto:info@t360nbeyond.com";

/* Renders a single resource section (Associations, Conferences, or
   Certifications) as a fully standalone page — no section switcher. */
export function ResourceSectionView({ section }: { section: ResourceSectionKey }) {
  const router = useRouter();
  const data = RESOURCE_SECTIONS[section];

  return (
    <div>
      {/* ── Page hero ────────────────────────────────────────── */}
      <section
        style={{ background: "var(--wash-gradient)", padding: "64px 0 56px", textAlign: "center" }}
      >
        <div style={{ ...wrap, maxWidth: 860 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>{data.navLabel}</p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 44,
              lineHeight: 1.14,
              color: "var(--gray-900)",
              letterSpacing: "-.02em",
              margin: "0 0 18px",
            }}
          >
            {data.headline}
          </h1>
          <p style={{ ...lead, fontSize: 19, margin: "0 auto", maxWidth: 740 }}>
            {data.intro}
          </p>
        </div>
      </section>

      {/* ── Resource groups ──────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "56px 0 64px" }}>
        <div style={{ ...wrap, maxWidth: 980 }}>
          {data.groups.map((group) => (
            <div key={group.groupTitle} style={{ marginBottom: 48 }}>
              <h3
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  fontSize: 22,
                  color: "var(--t360-blue)",
                  margin: "0 0 22px",
                  paddingBottom: 12,
                  borderBottom: "2px solid var(--blue-100)",
                }}
              >
                {group.groupTitle}
              </h3>
              <div style={{ display: "grid", gap: 20 }}>
                {group.items.map((item) => (
                  <ResourceCard key={item.name} item={item} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CEU Quick Reference (certifications only) ─────────── */}
      {section === "certifications" && (
        <section style={{ background: "var(--gray-50)", padding: "64px 0" }}>
          <div style={{ ...wrap, maxWidth: 900 }}>
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 28,
                color: "var(--gray-900)",
                textAlign: "center",
                margin: "0 0 28px",
              }}
            >
              CEU Quick Reference
            </h3>
            <div
              style={{
                background: "#fff",
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--border-subtle)",
                overflow: "hidden",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--t360-blue)" }}>
                    {["Certification", "Body", "CEUs Required", "Renewal Cycle"].map((h) => (
                      <th
                        key={h}
                        style={{
                          textAlign: "left",
                          padding: "14px 20px",
                          fontFamily: "var(--font-display)",
                          fontWeight: 700,
                          fontSize: 14,
                          color: "#fff",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CEU_TABLE.map((row, ri) => (
                    <tr key={row[0]} style={{ background: ri % 2 ? "var(--gray-50)" : "#fff" }}>
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          style={{
                            padding: "13px 20px",
                            fontFamily: "var(--font-body)",
                            fontSize: 15,
                            color: ci === 0 ? "var(--gray-900)" : "var(--text-body)",
                            fontWeight: ci === 0 ? 700 : 400,
                            borderTop: "1px solid var(--border-subtle)",
                          }}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p
              style={{
                fontFamily: "var(--font-body)",
                fontSize: 14,
                color: "var(--text-muted)",
                textAlign: "center",
                marginTop: 18,
                fontStyle: "italic",
              }}
            >
              Note, always verify current requirements directly with your
              certifying body, as renewal requirements are subject to change.
            </p>
          </div>
        </section>
      )}

      {/* ── Final CTA ────────────────────────────────────────── */}
      <section style={{ background: "var(--t360-blue)", padding: "72px 0", textAlign: "center" }}>
        <div style={wrap}>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 38,
              color: "#fff",
              margin: "0 0 16px",
            }}
          >
            Your Career Deserves More Than a Checkbox.
          </h2>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 19,
              color: "rgba(255,255,255,.92)",
              margin: "0 auto 32px",
              maxWidth: 720,
              lineHeight: 1.6,
            }}
          >
            Use these resources to stay informed and connected, and use
            T360nBeyond to keep your skills and credentials at the level your
            profession demands.
          </p>
          <div style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap" }}>
            <Button variant="accent" size="lg" onClick={() => router.push("/courses/live")}>
              Browse Our Courses
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => { window.location.href = CONTACT_MAILTO; }}
              style={{ color: "#fff", border: "2px solid rgba(255,255,255,.7)" }}
            >
              Contact Us
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── Local presentational helpers ───────────────────────────── */

function ResourceCard({ item }: { item: ResourceItem }) {
  const [hover, setHover] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "#fff",
        border: `1.5px solid ${hover ? "var(--t360-blue)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-lg)",
        padding: "26px 28px",
        boxShadow: hover ? "var(--shadow-md)" : "var(--shadow-sm)",
        transition: "border-color var(--dur-base), box-shadow var(--dur-base)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <h4
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: 19,
            color: "var(--gray-900)",
            margin: 0,
            lineHeight: 1.3,
          }}
        >
          {item.name}
        </h4>
        {item.url && (
          <a
            href={`https://${item.url}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: 14,
              color: "var(--t360-orange)",
              textDecoration: "none",
              whiteSpace: "nowrap",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            {item.url}
            <i className="fa-solid fa-arrow-up-right-from-square" style={{ fontSize: 12 }} />
          </a>
        )}
      </div>
      <p
        style={{
          fontFamily: "var(--font-body)",
          fontSize: 16,
          lineHeight: 1.65,
          color: "var(--text-body)",
          margin: item.details.length ? "0 0 18px" : 0,
        }}
      >
        {item.description}
      </p>
      {item.details.length > 0 && (
        <div style={{ display: "grid", gap: 8 }}>
          {item.details.map((d) => (
            <div key={d.label} style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: 13,
                  color: "var(--t360-blue)",
                  minWidth: 130,
                }}
              >
                {d.label}
              </span>
              <span style={{ fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--gray-700)", flex: 1 }}>
                {d.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
