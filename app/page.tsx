"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { Portrait } from "@/components/site/Portrait";
import { AssetSlot } from "@/components/media/AssetSlot";
import { CONTACT } from "@/lib/site-data";
import { eyebrow, h2, lead, wrap } from "@/lib/section-styles";

export default function HomePage() {
  const router = useRouter();
  const mailto = `mailto:${CONTACT.email}`;

  return (
    <div>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "64px 0 72px" }}>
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
            <h1
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 64,
                lineHeight: 1.05,
                color: "var(--t360-blue)",
                letterSpacing: "-.02em",
                margin: "0 0 20px",
              }}
            >
              T360nBeyond
              <span
                style={{
                  display: "block",
                  fontSize: 30,
                  fontWeight: 800,
                  color: "var(--gray-900)",
                  letterSpacing: "-.01em",
                  marginTop: 6,
                }}
              >
                Your Lifelong Language Learning Partner
              </span>
            </h1>
            <p style={{ ...lead, fontSize: 19, marginBottom: 30, maxWidth: 560 }}>
              T360nBeyond empowers dedicated language professionals with
              industry-recognized training and CEUs, delivered in flexible
              formats designed around your professional life.
            </p>
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              <Button
                variant="primary"
                size="lg"
                onClick={() => router.push("/courses")}
              >
                Explore Our Courses
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => router.push("/courses")}
              >
                Learn How It Works
              </Button>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Portrait size={400} label="Founder / hero portrait" />
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section style={{ background: "var(--t360-blue)", padding: "20px 0" }}>
        <div style={{ ...wrap, textAlign: "center" }}>
          <p
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 600,
              fontSize: 16,
              color: "#fff",
              margin: 0,
              letterSpacing: ".01em",
            }}
          >
            <i
              className="fa-solid fa-shield-halved"
              style={{ marginRight: 10, opacity: 0.9 }}
            />
            Proudly supporting certified interpreters across medical, legal, and
            community settings nationwide.
          </p>
        </div>
      </section>

      {/* ── The Problem ──────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "80px 0" }}>
        <div
          style={{
            ...wrap,
            display: "grid",
            gridTemplateColumns: "1.05fr 0.95fr",
            gap: 56,
            alignItems: "center",
          }}
        >
          <div>
            <p style={{ ...eyebrow, marginBottom: 12 }}>The Reality of the Work</p>
            <h2 style={{ ...h2, marginBottom: 18 }}>
              We Understand the Demands You Face Every Day.
            </h2>
            <p style={{ ...lead, marginBottom: 22 }}>
              As an established interpreter, you&apos;re already committed to
              excellence. But staying certified, advancing your skills, and
              finding training that actually respects your expertise, all while
              managing a demanding schedule, is no small feat.
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 26px" }}>
              {[
                "Finding CEUs that count toward your specific certification shouldn’t feel like a second job",
                "Your schedule is unpredictable, and rigid training formats simply don’t serve you",
                "Generic content doesn’t challenge you the way your work does",
                "You deserve training that matches your level and moves your career forward",
              ].map((t) => (
                <li
                  key={t}
                  style={{
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-start",
                    marginBottom: 14,
                    fontFamily: "var(--font-body)",
                    fontSize: 16.5,
                    color: "var(--gray-700)",
                    lineHeight: 1.55,
                  }}
                >
                  <i
                    className="fa-solid fa-circle-dot"
                    style={{ color: "var(--t360-orange)", marginTop: 5, fontSize: 14 }}
                  />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <div
              style={{
                borderLeft: "4px solid var(--t360-teal)",
                background: "var(--teal-50, #E8F8F6)",
                borderRadius: "0 var(--radius-md) var(--radius-md) 0",
                padding: "16px 20px",
              }}
            >
              <p
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: 16.5,
                  lineHeight: 1.55,
                  color: "var(--gray-800)",
                  margin: 0,
                }}
              >
                That&apos;s exactly why T360nBeyond exists, to be the trusted
                partner that grows with you at every stage of your professional
                journey.
              </p>
            </div>
          </div>
          <AssetSlot
            label="Interpreter at work"
            icon="fa-solid fa-headset"
            background="linear-gradient(135deg, var(--blue-700), var(--teal-700))"
            style={{ height: 440 }}
          />
        </div>
      </section>

      {/* ── Section divider ──────────────────────────────────── */}
      <div style={{ background: "#fff" }}>
        <div style={wrap}>
          <hr
            style={{
              border: "none",
              borderTop: "1px solid var(--border-subtle)",
              margin: 0,
            }}
          />
        </div>
      </div>

      {/* ── Value Proposition (pillars) ──────────────────────── */}
      <section style={{ background: "var(--wash-gradient)", padding: "80px 0" }}>
        <div style={wrap}>
          <div style={{ textAlign: "center", marginBottom: 44 }}>
            <p style={{ ...eyebrow, marginBottom: 10 }}>Why T360nBeyond</p>
            <h2 style={{ ...h2 }}>Your Partner in Lifelong Professional Growth</h2>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 26,
            }}
          >
            <Pillar
              icon="fa-solid fa-graduation-cap"
              title="Master Your Craft"
              copy="Our courses go deep into the specializations that matter, medical, legal, and community interpreting, developed by instructors who bring real-world expertise into every lesson."
            />
            <Pillar
              icon="fa-solid fa-calendar-check"
              tone="teal"
              title="Flexible Learning, Uncompromised Quality"
              copy="Choose live, interactive sessions or self-paced on-demand courses. Either way, you receive the same high-caliber instruction, on a schedule that works for you."
            />
            <Pillar
              icon="fa-solid fa-award"
              tone="orange"
              title="Industry-Recognized & Compliance-Ready"
              copy="Stay confidently certified and professionally competitive. Our CEU programs are built to meet the standards your certifying body requires, clearly documented and ready to submit."
            />
          </div>
        </div>
      </section>

      {/* ── Courses Snapshot ─────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "80px 0" }}>
        <div style={wrap}>
          <div style={{ textAlign: "center", marginBottom: 44, maxWidth: 760, marginInline: "auto" }}>
            <h2 style={{ ...h2, marginBottom: 14 }}>
              Training Built Around How You Actually Work
            </h2>
            <p style={lead}>
              Whether you need to meet your CEU requirements efficiently or
              you&apos;re ready to pursue deeper specialization, T360nBeyond has a
              clear path forward for you.
            </p>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 26,
            }}
          >
            <FormatCard
              icon="fa-solid fa-video"
              tone="blue"
              title="Live Courses"
              copy="Engage directly with expert instructors in real-time, interactive sessions. Practice real-world scenarios, ask questions, and connect with peers who understand your professional world."
              cta="View Live Courses"
              onClick={() => router.push("/courses/live")}
            />
            <FormatCard
              icon="fa-solid fa-circle-play"
              tone="teal"
              title="On Demand"
              copy="Access our full library of expert-led modules at your own pace, on your own schedule, from any device, wherever your work takes you."
              cta="Browse On-Demand Library"
              onClick={() => router.push("/courses/on-demand")}
            />
          </div>
        </div>
      </section>

      {/* ── Social Proof ─────────────────────────────────────── */}
      <section style={{ background: "var(--gray-50)", padding: "80px 0" }}>
        <div style={wrap}>
          <h2 style={{ ...h2, textAlign: "center", marginBottom: 44 }}>
            From Interpreters Who&apos;ve Been Where You Are
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 24,
            }}
          >
            <Testimonial
              quote="T360nBeyond didn’t just teach me legal terminology. They empowered me to confidently handle high-stakes courtroom situations with clarity and professionalism."
              author="Certified Legal Interpreter"
            />
            <Testimonial
              quote="As a busy interpreter, the on-demand courses gave me the flexibility I needed. I met my CEU requirements and genuinely advanced my skills, on my own terms."
              author="Medical Interpreter, Denver CO"
            />
            <Testimonial
              quote="I started with a foundational CEU course and now I’m well into a specialty track. T360nBeyond is truly invested in my long-term professional growth."
              author="Community Interpreter"
            />
          </div>
        </div>
      </section>

      {/* ── Who We Serve ─────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "80px 0" }}>
        <div style={wrap}>
          <div style={{ textAlign: "center", marginBottom: 44, maxWidth: 820, marginInline: "auto" }}>
            <h2 style={{ ...h2, marginBottom: 16 }}>
              Built for Established Interpreters. Designed for What&apos;s Next.
            </h2>
            <p style={lead}>
              Every interpreter&apos;s journey is different. Whether your priority
              right now is maintaining certification, deepening your expertise in a
              specific domain, or refining the skills that keep you performing at
              your best, T360nBeyond meets you exactly where you are.
            </p>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 24,
              marginBottom: 40,
            }}
          >
            <Persona
              icon="fa-solid fa-clipboard-check"
              title="The Compliance-Focused Professional"
              copy="You need relevant, approved CEUs delivered efficiently and without unnecessary complexity. We make the compliance side of your career straightforward so you can focus on the work that matters."
            />
            <Persona
              icon="fa-solid fa-layer-group"
              title="The Specialization Seeker"
              copy="You’re ready to go deeper. Our specialty tracks in medical, legal, and community interpreting are built by domain experts, designed to take your expertise to the next level."
            />
            <Persona
              icon="fa-solid fa-wand-magic-sparkles"
              title="The Skill Refiner"
              copy="You’re experienced, and your training should reflect that. Our targeted workshops and advanced modules give you the practical, challenging content that truly moves the needle."
            />
          </div>
          <div style={{ textAlign: "center" }}>
            <Button variant="primary" size="lg" onClick={() => router.push("/courses")}>
              Find Your Path
            </Button>
          </div>
        </div>
      </section>

      {/* ── About Teaser ─────────────────────────────────────── */}
      <section style={{ background: "var(--gray-50)", padding: "80px 0" }}>
        <div
          style={{
            ...wrap,
            display: "grid",
            gridTemplateColumns: "0.9fr 1.1fr",
            gap: 56,
            alignItems: "center",
          }}
        >
          <AssetSlot
            label="Our team / founder"
            icon="fa-solid fa-people-group"
            background="linear-gradient(135deg, var(--blue-600), var(--blue-900))"
            style={{ height: 360 }}
          />
          <div>
            <p style={{ ...eyebrow, marginBottom: 12 }}>Our Story</p>
            <h2 style={{ ...h2, marginBottom: 18 }}>
              We Were Built for This Profession, Because We Respect It.
            </h2>
            <p style={{ ...lead, marginBottom: 28 }}>
              T360nBeyond was created with one clear purpose, to empower language
              professionals to achieve their highest potential. We understand the
              weight of the work you do. Every word you interpret carries meaning,
              responsibility, and impact. Our mission is to ensure you always have
              the knowledge, confidence, and credentials to deliver your very best.
            </p>
            <Button variant="navy" size="lg" onClick={() => router.push("/about")}>
              Our Story
            </Button>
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
              margin: "0 auto 16px",
              maxWidth: 820,
              lineHeight: 1.2,
            }}
          >
            Your Path to Professional Excellence Starts Here.
          </h2>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 19,
              color: "rgba(255,255,255,.92)",
              margin: "0 auto 32px",
              maxWidth: 680,
              lineHeight: 1.6,
            }}
          >
            Advance your career with confidence. Stay compliant. Master your
            craft. T360nBeyond is with you every step of the way.
          </p>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
            <Button variant="accent" size="lg" onClick={() => router.push("/courses")}>
              Browse All Courses
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => { window.location.href = mailto; }}
              style={{ color: "#fff", border: "2px solid rgba(255,255,255,.7)" }}
            >
              Get in Touch
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── Local presentational helpers ───────────────────────────── */

type Tone = "blue" | "teal" | "orange";
const toneVar: Record<Tone, string> = {
  blue: "var(--t360-blue)",
  teal: "var(--t360-teal)",
  orange: "var(--t360-orange)",
};

function IconCircle({ icon, tone = "blue", size = 58 }: { icon: string; tone?: Tone; size?: number }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "50%",
        background: toneVar[tone],
        color: "#fff",
        fontSize: size * 0.42,
        flex: "none",
      }}
    >
      <i className={icon} aria-hidden />
    </span>
  );
}

function Pillar({ icon, title, copy, tone = "blue" }: { icon: string; title: string; copy: string; tone?: Tone }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-8) var(--space-6)",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <IconCircle icon={icon} tone={tone} />
      <h3
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 21,
          color: "var(--gray-900)",
          margin: "18px 0 10px",
          lineHeight: 1.25,
        }}
      >
        {title}
      </h3>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 15.5, lineHeight: 1.6, color: "var(--text-body)", margin: 0 }}>
        {copy}
      </p>
    </div>
  );
}

function FormatCard({ icon, title, copy, cta, tone, onClick }: { icon: string; title: string; copy: string; cta: string; tone: Tone; onClick: () => void }) {
  const [hover, setHover] = React.useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "#fff",
        border: `1.5px solid ${hover ? toneVar[tone] : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-xl)",
        padding: "var(--space-8)",
        boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
        transform: hover ? "translateY(-4px)" : "none",
        transition: "all var(--dur-base) var(--ease-out)",
        cursor: "pointer",
      }}
    >
      <IconCircle icon={icon} tone={tone} size={64} />
      <h3
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 26,
          color: "var(--gray-900)",
          margin: "20px 0 12px",
        }}
      >
        {title}
      </h3>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 16.5, lineHeight: 1.6, color: "var(--text-body)", margin: "0 0 20px" }}>
        {copy}
      </p>
      <span
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 16,
          color: toneVar[tone],
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        {cta}
        <i className="fa-solid fa-arrow-right" style={{ transform: hover ? "translateX(4px)" : "none", transition: "transform var(--dur-base)" }} />
      </span>
    </div>
  );
}

function Testimonial({ quote, author }: { quote: string; author: string }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        padding: "28px var(--space-6)",
        boxShadow: "var(--shadow-sm)",
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
    >
      <i className="fa-solid fa-quote-left" style={{ color: "var(--t360-orange)", fontSize: 26 }} aria-hidden />
      <p style={{ fontFamily: "var(--font-body)", fontSize: 16, lineHeight: 1.65, color: "var(--gray-700)", fontStyle: "italic", margin: 0, flex: 1 }}>
        {quote}
      </p>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, color: "var(--t360-blue)", margin: 0 }}>
        {author}
      </p>
    </div>
  );
}

function Persona({ icon, title, copy }: { icon: string; title: string; copy: string }) {
  return (
    <div
      style={{
        background: "var(--gray-50)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        padding: "28px var(--space-6)",
        textAlign: "center",
      }}
    >
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
        <IconCircle icon={icon} tone="blue" size={56} />
      </div>
      <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 19, color: "var(--gray-900)", margin: "0 0 10px", lineHeight: 1.3 }}>
        {title}
      </h3>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 15.5, lineHeight: 1.6, color: "var(--text-body)", margin: 0 }}>
        {copy}
      </p>
    </div>
  );
}
