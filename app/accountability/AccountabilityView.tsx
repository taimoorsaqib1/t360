"use client";

import React from "react";
import { Button } from "@/components/core/Button";
import { Input } from "@/components/forms/Input";
import { AssetSlot } from "@/components/media/AssetSlot";
import { lead, wrap } from "@/lib/section-styles";

const orangeHeading: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 800,
  fontSize: 26,
  color: "var(--t360-orange)",
  margin: "0 0 20px",
  lineHeight: 1.25,
};

export function AccountabilityView() {
  return (
    <div>
      {/* ── Title ────────────────────────────────────────────── */}
      <section style={{ background: "var(--wash-gradient)", padding: "64px 0 32px", textAlign: "center" }}>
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
            Accountability
          </h1>
          <div style={{ width: 84, height: 3, background: "var(--t360-orange)", borderRadius: 2, margin: "18px auto 0" }} />
        </div>
      </section>

      {/* ── Your Voice, Our Commitment ───────────────────────── */}
      <section style={{ background: "#fff", padding: "56px 0" }}>
        <div style={{ ...wrap, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, alignItems: "center" }}>
          <div>
            <h2 style={orangeHeading}>Your Voice, Our Commitment</h2>
            <p style={{ ...lead, fontSize: 16.5, marginBottom: 16 }}>
              At T360nBeyond, we believe that learning is a two-way street, and
              just as you learn from us, we grow from your feedback.
            </p>
            <p style={{ ...lead, fontSize: 16.5, marginBottom: 16 }}>
              We hold ourselves accountable to our learners, ensuring that each
              course we offer meets their expectations and goes beyond. We pride
              ourselves on being proactive.
            </p>
            <p style={{ ...lead, fontSize: 16.5, margin: 0 }}>
              Our accountability processes are not just about addressing feedback,
              but about anticipating learner needs, and acting upon them even
              before they&apos;re expressed.
            </p>
          </div>
          <AssetSlot
            label="Learners collaborating"
            icon="fa-solid fa-handshake-simple"
            background="linear-gradient(135deg, var(--blue-600), var(--teal-600))"
            style={{ height: 320 }}
          />
        </div>
      </section>

      {/* ── Your Feedback Fuels Our Growth ───────────────────── */}
      <section style={{ background: "#fff", padding: "16px 0 56px" }}>
        <div style={{ ...wrap, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, alignItems: "center" }}>
          <AssetSlot
            label="Learner celebrating"
            icon="fa-solid fa-headset"
            background="linear-gradient(135deg, var(--blue-700), var(--blue-900))"
            style={{ height: 320 }}
          />
          <div>
            <h2 style={orangeHeading}>Your Feedback Fuels Our Growth</h2>
            <p style={{ ...lead, fontSize: 16.5, marginBottom: 16 }}>
              Curious about how we make it all work? Your feedback is our most
              powerful tool. It drives us to improve, evolve, and customize our
              courses to better suit your needs. Your insights, thoughts, and
              experiences are instrumental in shaping our services. Want to learn
              more about our journey?
            </p>
            <p style={{ ...lead, fontSize: 16.5, margin: 0 }}>
              Explore our stories to discover more about us and see real examples
              of how we continuously enhance and tailor our offerings.
            </p>
          </div>
        </div>
      </section>

      {/* ── Share Your Experience ────────────────────────────── */}
      <section style={{ background: "#fff", padding: "16px 0 80px" }}>
        <div style={{ ...wrap, maxWidth: 820 }}>
          <div
            style={{
              position: "relative",
              background: "var(--blue-50)",
              borderRadius: "var(--radius-2xl)",
              padding: "48px 48px 44px",
              overflow: "hidden",
            }}
          >
            {/* decorative corner accent */}
            <span
              aria-hidden
              style={{
                position: "absolute",
                top: -50,
                right: -50,
                width: 140,
                height: 140,
                borderRadius: "50%",
                background: "var(--orange-100)",
                opacity: 0.7,
              }}
            />
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 32,
                color: "var(--t360-blue)",
                textAlign: "center",
                margin: "0 0 18px",
                position: "relative",
              }}
            >
              Share Your Experience
            </h2>
            <p style={{ ...lead, fontSize: 16, marginBottom: 10, position: "relative" }}>
              Don&apos;t hesitate to hold us accountable. Share your T360nBeyond
              experience with us, the good, the bad, and everything in between.
            </p>
            <p style={{ ...lead, fontSize: 16, marginBottom: 28, position: "relative" }}>
              Because in this journey of lifelong learning, every voice matters.
            </p>
            <form onSubmit={(e) => e.preventDefault()} style={{ display: "grid", gap: 18, position: "relative" }}>
              <Input placeholder="Name" aria-label="Name" required />
              <Input type="email" placeholder="Email" aria-label="Email" required />
              <textarea
                required
                rows={5}
                placeholder="Message"
                aria-label="Message"
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: 15,
                  color: "var(--gray-900)",
                  padding: "12px 15px",
                  borderRadius: "var(--radius-md)",
                  border: "1.5px solid var(--border-default)",
                  outline: "none",
                  background: "var(--white)",
                  width: "100%",
                  resize: "vertical",
                }}
              />
              <Button variant="primary" size="lg" type="submit" fullWidth>
                Send Message
              </Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
