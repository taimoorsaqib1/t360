"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { eyebrow, lead, wrap } from "@/lib/section-styles";
import { CONTACT } from "@/lib/site-data";
import { FAQS, type Faq } from "./faqsData";

const MAIL_HREF = `mailto:${CONTACT.email}`;

export function FaqsView() {
  const router = useRouter();

  return (
    <div>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section style={{ background: "var(--wash-gradient)", padding: "64px 0 48px", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 820 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>FAQ</p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 46,
              lineHeight: 1.12,
              color: "var(--gray-900)",
              letterSpacing: "-.02em",
              margin: "0 0 18px",
            }}
          >
            Frequently Asked Questions
          </h1>
          <p style={{ ...lead, fontSize: 19, margin: "0 auto", maxWidth: 720 }}>
            Answers to the questions interpreters ask us most, about courses,
            CEUs, certifications, and how T360nBeyond training works. Don&apos;t
            see yours? Reach out and we will help.
          </p>
        </div>
      </section>

      {/* ── Accordion ────────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "56px 0 72px" }}>
        <div style={{ ...wrap, maxWidth: 880 }}>
          <div style={{ display: "grid", gap: 14 }}>
            {FAQS.map((faq, i) => (
              <FaqItem key={faq.q} faq={faq} defaultOpen={i === 0} />
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section style={{ background: "var(--t360-blue)", padding: "72px 0", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 720 }}>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 36,
              color: "#fff",
              margin: "0 0 16px",
            }}
          >
            Still Have Questions?
          </h2>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 19,
              color: "rgba(255,255,255,.92)",
              margin: "0 auto 32px",
              maxWidth: 640,
              lineHeight: 1.6,
            }}
          >
            Our team is here to help you find the right course, understand CEU
            eligibility, or answer anything else about your professional journey.
          </p>
          <div style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap" }}>
            <Button variant="accent" size="lg" onClick={() => router.push("/contact")}>
              Contact Us
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => { window.location.href = MAIL_HREF; }}
              style={{ color: "#fff", border: "2px solid rgba(255,255,255,.7)" }}
            >
              Email Us
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── Accordion item ─────────────────────────────────────────── */

function FaqItem({ faq, defaultOpen = false }: { faq: Faq; defaultOpen?: boolean }) {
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
          padding: "20px 24px",
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 17,
          color: "var(--gray-900)",
          lineHeight: 1.4,
          transition: "background var(--dur-fast)",
        }}
      >
        <span>{faq.q}</span>
        <i
          className="fa-solid fa-chevron-down"
          style={{
            color: "var(--t360-blue)",
            fontSize: 14,
            flex: "none",
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform var(--dur-base)",
          }}
        />
      </button>
      {open && (
        <div style={{ padding: "0 24px 22px" }}>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 16, lineHeight: 1.7, color: "var(--text-body)", margin: 0 }}>
            {faq.a}
          </p>
        </div>
      )}
    </div>
  );
}
