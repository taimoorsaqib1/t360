"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { AssetSlot } from "@/components/media/AssetSlot";
import { eyebrow, h2, lead, wrap } from "@/lib/section-styles";

const CONTACT_MAILTO = "mailto:info@t360nbeyond.com";

interface Teaser {
  title: string;
  copy: string;
  href: string;
  icon: string;
  slotLabel: string;
  slotIcon: string;
}

/* Short intros that link out to each dedicated resource page. */
const TEASERS: Teaser[] = [
  {
    title: "Associations, The Backbone of Professional Growth",
    copy: "Our professional associations play a crucial role in advancing standards, advocacy, and community support, particularly in fields like language access, interpreting, and translation. Joining these associations offers networking opportunities, access to industry-specific resources, professional development, and the chance to contribute to the betterment of the profession.",
    href: "/resources/associations",
    icon: "fa-solid fa-people-group",
    slotLabel: "T&I association logos",
    slotIcon: "fa-solid fa-people-group",
  },
  {
    title: "Upcoming Conferences, Connect, Learn, and Lead",
    copy: "Stay ahead of the curve with this year's must-attend conferences in language access, interpretation, and education. These events bring together experts, innovators, and advocates to explore the latest trends, breakthroughs, and best practices in the field.",
    href: "/resources/conferences",
    icon: "fa-solid fa-microphone-lines",
    slotLabel: "Conference highlights",
    slotIcon: "fa-solid fa-calendar-days",
  },
  {
    title: "Certifications, Badges of Professional Excellence",
    copy: "Earning accredited certifications is a powerful way to stand out in the field and demonstrate your expertise, commitment, and professionalism. Holding recognized credentials not only validates your skills but also positions you as an active, dedicated member of the profession, reflecting a clear commitment to professional growth and excellence.",
    href: "/resources/certifications",
    icon: "fa-solid fa-award",
    slotLabel: "Certification badges",
    slotIcon: "fa-solid fa-award",
  },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "Why Just Being Bilingual Is Not Enough?",
    a: "The field of linguistics goes beyond possessing bilingual skills. Being bilingual is a crucial first step, but professional training in translation or interpreting is what truly sets you apart in the industry. Understanding cultural nuances, industry jargon, and mastering the art of conveying meaning across languages are skills that training provides.",
  },
  {
    q: "How do I choose the right professional association?",
    a: "Start with your specialization. Medical interpreters often look to NCIHC, CCHI, or IMIA; legal interpreters to NAJIT; sign language interpreters to RID; and generalists to the ATA. Many professionals join more than one. Our Associations page breaks down who each organization serves and what it offers.",
  },
  {
    q: "Which certification should I pursue?",
    a: "It depends on your domain and where you work. Healthcare interpreters typically pursue CoreCHI/CHI (CCHI) or CMI (NBCMI); court interpreters pursue federal or state court certification; sign language interpreters pursue the NIC (RID). See our Certifications page for formats and CEU renewal requirements side by side.",
  },
  {
    q: "Do conferences count toward my CEUs?",
    a: "Often, yes. Many association conferences offer sessions that qualify for continuing education credits, though the amount and eligibility vary by certifying body. Always confirm with your certification organization before counting a session toward renewal.",
  },
];

export function ResourcesOverview() {
  const router = useRouter();

  return (
    <div>
      {/* ── Page hero ────────────────────────────────────────── */}
      <section
        style={{ background: "var(--wash-gradient)", padding: "64px 0 56px", textAlign: "center" }}
      >
        <div style={{ ...wrap, maxWidth: 880 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>Resource Hub</p>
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
            Everything You Need to Stay Informed, Connected, and Credentialed.
          </h1>
          <p style={{ ...lead, fontSize: 19, margin: "0 auto", maxWidth: 760 }}>
            The interpreting profession moves fast. This hub is your curated guide
            to the associations, conferences, and certification bodies that matter
            most to your career, explore each below.
          </p>
        </div>
      </section>

      {/* ── Teasers ──────────────────────────────────────────── */}
      {TEASERS.map((t, i) => (
        <TeaserRow key={t.href} teaser={t} reverse={i % 2 === 1} shaded={i % 2 === 1} />
      ))}

      {/* ── Common Questions ─────────────────────────────────── */}
      <section style={{ background: "var(--blue-50)", padding: "80px 0" }}>
        <div style={{ ...wrap, maxWidth: 880 }}>
          <h2 style={{ ...h2, textAlign: "center", marginBottom: 40, fontSize: 34 }}>
            Common Questions
          </h2>
          <div style={{ display: "grid", gap: 14 }}>
            {FAQS.map((faq, i) => (
              <FaqItem key={faq.q} faq={faq} defaultOpen={i === 0} />
            ))}
          </div>
        </div>
      </section>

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

function TeaserRow({ teaser, reverse, shaded }: { teaser: Teaser; reverse: boolean; shaded: boolean }) {
  const router = useRouter();

  const text = (
    <div>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 52,
          height: 52,
          borderRadius: "var(--radius-md)",
          background: "var(--t360-blue)",
          color: "#fff",
          fontSize: 22,
          marginBottom: 18,
        }}
      >
        <i className={teaser.icon} aria-hidden />
      </span>
      <h2 style={{ ...h2, fontSize: 30, marginBottom: 16 }}>{teaser.title}</h2>
      <p style={{ ...lead, marginBottom: 26 }}>{teaser.copy}</p>
      <Button
        variant="primary"
        size="md"
        onClick={() => router.push(teaser.href)}
        iconRight={<i className="fa-solid fa-arrow-right" />}
      >
        To Learn More
      </Button>
    </div>
  );

  const media = (
    <AssetSlot
      label={teaser.slotLabel}
      icon={teaser.slotIcon}
      style={{ height: 320 }}
    />
  );

  return (
    <section style={{ background: shaded ? "var(--gray-50)" : "#fff", padding: "72px 0" }}>
      <div
        style={{
          ...wrap,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 56,
          alignItems: "center",
        }}
      >
        {reverse ? (
          <>
            {media}
            {text}
          </>
        ) : (
          <>
            {text}
            {media}
          </>
        )}
      </div>
    </section>
  );
}

function FaqItem({ faq, defaultOpen = false }: { faq: { q: string; a: string }; defaultOpen?: boolean }) {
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
          background: hover ? "var(--gray-50)" : "transparent",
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
