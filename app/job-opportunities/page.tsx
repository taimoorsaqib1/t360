import type { Metadata } from "next";
import { AssetSlot } from "@/components/media/AssetSlot";
import { LinkButton } from "@/components/core/LinkButton";
import { lead, wrap } from "@/lib/section-styles";

export const metadata: Metadata = {
  title: "Job Opportunities, T360nBeyond",
  description:
    "Explore career and contractor opportunities with T360nBeyond, roles that reward your linguistic expertise and challenge you to reach your full potential.",
};

const sectionHeading: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 800,
  fontSize: 26,
  color: "var(--gray-900)",
  margin: "0 0 18px",
  lineHeight: 1.25,
};

export default function JobOpportunitiesPage() {
  return (
    <div>
      {/* ── Title ────────────────────────────────────────────── */}
      <section style={{ background: "var(--wash-gradient)", padding: "64px 0 36px", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 820 }}>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 42,
              color: "var(--t360-blue)",
              letterSpacing: "-.02em",
              margin: 0,
            }}
          >
            Job Opportunities
          </h1>
          <div style={{ width: 84, height: 3, background: "var(--t360-orange)", borderRadius: 2, margin: "18px auto 0" }} />
        </div>
      </section>

      {/* ── Overview ─────────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "56px 0" }}>
        <div style={{ ...wrap, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, alignItems: "center" }}>
          <div>
            <h2 style={sectionHeading}>Overview of Opportunities</h2>
            <p style={{ ...lead, fontSize: 16.5, margin: 0 }}>
              At T360nBeyond, opportunity doesn&apos;t just knock; it throws open
              the door and invites you in for tea. We have a smorgasbord of roles
              that not only require your linguistic prowess but also challenge you
              to unleash your full potential.
            </p>
            {/* Coming Soon divider */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 32, maxWidth: 320 }}>
              <div style={{ flex: 1, height: 1, background: "var(--t360-orange)" }} />
              <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--t360-orange)", whiteSpace: "nowrap" }}>
                Coming Soon!
              </span>
              <div style={{ flex: 1, height: 1, background: "var(--t360-orange)" }} />
            </div>
          </div>
          <AssetSlot
            label="Professional working remotely"
            icon="fa-solid fa-video"
            background="linear-gradient(135deg, var(--blue-600), var(--teal-600))"
            style={{ height: 320 }}
          />
        </div>
      </section>

      {/* ── Cesco Contractor Opportunities ───────────────────── */}
      <section style={{ background: "#fff", padding: "16px 0 80px", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 820 }}>
          <h2 style={{ ...sectionHeading, fontSize: 24, marginBottom: 18 }}>
            Cesco Contractor Opportunities, A Link To Possibilities
          </h2>
          <p style={{ ...lead, fontSize: 16, margin: "0 auto 18px", maxWidth: 720 }}>
            We&apos;re not just about careers; we&apos;re about journeys. Have you
            been searching for a place to make a mark, a challenge that drives
            you, and a community that welcomes you? Your search ends here!
          </p>
          <p
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: 15.5,
              color: "var(--gray-900)",
              margin: "0 0 28px",
            }}
          >
            Click the link below, fill in your details, and let the magic begin.
          </p>
          <LinkButton
            href="/contact"
            variant="primary"
            size="md"
            style={{
              borderRadius: "var(--radius-md)",
              textTransform: "uppercase",
              letterSpacing: ".04em",
              fontSize: 14,
            }}
          >
            Apply Here
          </LinkButton>
        </div>
      </section>
    </div>
  );
}
