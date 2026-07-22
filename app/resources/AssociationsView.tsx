"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { AssetSlot } from "@/components/media/AssetSlot";
import { eyebrow, h2, lead, wrap } from "@/lib/section-styles";
import { listAssociations } from "@/lib/db";
import {
  ASSOCIATION_GROUPS,
  ASSOCIATIONS_INTRO,
  ASSOCIATIONS_NOTE,
  type AssocGroup,
} from "./resourceData";

export function AssociationsView() {
  const router = useRouter();
  // Live associations from the dashboard, merged with the standard groups.
  const [live, setLive] = React.useState<AssocGroup[] | null>(null);

  React.useEffect(() => {
    listAssociations()
      .then((items) => {
        if (!items.length) return;
        const byGroup: Record<string, { name: string; url?: string }[]> = {};
        items.forEach((it) => {
          (byGroup[it.group] ||= []).push({ name: it.name, url: it.url });
        });

        // Always keep the three standard groups. For a group you've edited in
        // the dashboard, show its live items; otherwise keep the curated list
        // so untouched groups never disappear.
        const standard = ASSOCIATION_GROUPS.map((g) => ({
          title: g.title,
          items: byGroup[g.title]?.length ? byGroup[g.title] : g.items,
        }));

        // Append any brand-new groups added from the dashboard.
        const standardTitles = new Set(ASSOCIATION_GROUPS.map((g) => g.title));
        const extra = Object.keys(byGroup)
          .filter((title) => !standardTitles.has(title))
          .map((title) => ({ title, items: byGroup[title] }));

        setLive([...standard, ...extra]);
      })
      .catch(() => {});
  }, []);

  const groups = live ?? ASSOCIATION_GROUPS;

  return (
    <div>
      {/* ── Page title ───────────────────────────────────────── */}
      <section style={{ background: "var(--wash-gradient)", padding: "64px 0 40px", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 900 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>T&amp;I Associations</p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 42,
              lineHeight: 1.14,
              color: "var(--t360-blue)",
              letterSpacing: "-.02em",
              margin: 0,
            }}
          >
            Translators and Interpreters Associations
          </h1>
        </div>
      </section>

      {/* ── Intro: copy + image ──────────────────────────────── */}
      <section style={{ background: "var(--wash-gradient)", padding: "16px 0 64px" }}>
        <div
          style={{
            ...wrap,
            display: "grid",
            gridTemplateColumns: "1.1fr 0.9fr",
            gap: 56,
            alignItems: "center",
          }}
        >
          <div>
            <h2 style={{ ...h2, fontSize: 28, marginBottom: 18 }}>
              Associations, The Backbone of Professional Growth
            </h2>
            {ASSOCIATIONS_INTRO.map((p) => (
              <p key={p.slice(0, 24)} style={{ ...lead, fontSize: 16.5, marginBottom: 14 }}>
                {p}
              </p>
            ))}
          </div>
          <AssetSlot
            label="Interpreter / association member"
            icon="fa-solid fa-hands-asl-interpreting"
            background="linear-gradient(135deg, var(--blue-600), var(--teal-600))"
            style={{ height: 460 }}
          />
        </div>
      </section>

      {/* ── Curated-list note band ───────────────────────────── */}
      <section style={{ background: "var(--t360-blue)", padding: "26px 0" }}>
        <div style={{ ...wrap, textAlign: "center", maxWidth: 920 }}>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 16,
              lineHeight: 1.6,
              color: "rgba(255,255,255,.92)",
              margin: 0,
            }}
          >
            {ASSOCIATIONS_NOTE}
          </p>
        </div>
      </section>

      {/* ── Accordion ────────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "56px 0 72px" }}>
        <div style={{ ...wrap, maxWidth: 920 }}>
          <div style={{ display: "grid", gap: 14 }}>
            {groups.map((group, i) => (
              <AccordionItem key={group.title} index={i + 1} group={group} defaultOpen={i === 0} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Closing CTA ──────────────────────────────────────── */}
      <section style={{ background: "var(--t360-blue)", padding: "72px 0", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 760 }}>
          <h2 style={{ ...h2, fontSize: 34, marginBottom: 16, color: "#fff" }}>
            Journey With Us Towards Excellence
          </h2>
          <p style={{ ...lead, margin: "0 auto 30px", maxWidth: 640, color: "rgba(255,255,255,.92)" }}>
            The journey to excellence isn&apos;t a sprint; it&apos;s a marathon. At
            T360nBeyond, we are ready to run that marathon with you, providing the
            training, support, and motivation you need to reach the finish line.
            Ready to take the first step?
          </p>
          <Button
            variant="accent"
            size="lg"
            onClick={() => router.push("/contact")}
            iconRight={<i className="fa-solid fa-arrow-right" />}
          >
            Contact Us
          </Button>
        </div>
      </section>
    </div>
  );
}

/* ── Local presentational helpers ───────────────────────────── */

function AccordionItem({
  index,
  group,
  defaultOpen = false,
}: {
  index: number;
  group: AssocGroup;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [hover, setHover] = React.useState(false);
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        aria-expanded={open}
        style={{
          appearance: "none",
          width: "100%",
          background: open ? "var(--blue-50)" : hover ? "var(--gray-50)" : "transparent",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          padding: "18px 24px",
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 17,
          color: "var(--t360-blue)",
          transition: "background var(--dur-fast)",
        }}
      >
        <span>
          {index}. {group.title}
        </span>
        <i
          className="fa-solid fa-chevron-down"
          style={{
            fontSize: 14,
            flex: "none",
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform var(--dur-base)",
          }}
        />
      </button>
      {open && (
        <ul style={{ listStyle: "none", padding: "8px 24px 22px", margin: 0, display: "grid", gap: 12 }}>
          {group.items.map((item) => (
            <li
              key={item.name}
              style={{
                display: "flex",
                gap: 10,
                alignItems: "flex-start",
                fontFamily: "var(--font-body)",
                fontSize: 16,
                lineHeight: 1.5,
              }}
            >
              <i
                className="fa-solid fa-angle-right"
                style={{ color: "var(--t360-orange)", marginTop: 4, fontSize: 13 }}
                aria-hidden
              />
              {item.url ? (
                <a
                  href={`https://${item.url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "var(--t360-blue)", textDecoration: "underline", textUnderlineOffset: 2 }}
                >
                  {item.name}
                </a>
              ) : (
                <span style={{ color: "var(--gray-700)" }}>{item.name}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
