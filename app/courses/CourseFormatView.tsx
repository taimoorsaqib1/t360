"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { Avatar } from "@/components/core/Avatar";
import { eyebrow, h2, lead, wrap } from "@/lib/section-styles";
import { listCourses } from "@/lib/db";
import {
  COURSE_FORMATS,
  type CatalogCourse,
  type Category,
  type CourseFormatKey,
  type Step,
} from "./courseData";

type Accent = "teal" | "blue";

const CONTACT_MAILTO = "mailto:info@t360nbeyond.com";

/* Per-format hero + closing copy. Each page is self-contained: it never
   references or links to the other format. */
const HERO: Record<CourseFormatKey, { eyebrow: string; headline: string; copy: string }> = {
  live: {
    eyebrow: "Live Courses",
    headline: "Learn Live, With Experts Who Know Your World",
    copy: "Flexible, expert-led live sessions built for established interpreters. Real-time, interactive training that fits your professional life.",
  },
  ondemand: {
    eyebrow: "On-Demand Library",
    headline: "Expert Training, On Your Schedule",
    copy: "Flexible, expert-led on-demand modules built for established interpreters. Self-paced training that fits your professional life.",
  },
};

const CLOSING_COPY: Record<CourseFormatKey, string> = {
  live: "T360nBeyond live sessions give you the expert training, real-time interaction, and recognized credentials to advance your interpreting career with confidence.",
  ondemand: "T360nBeyond on-demand courses give you the expert training, flexibility, and recognized credentials to advance your interpreting career with confidence.",
};

/* Renders a single course format (Live or On Demand) as a fully standalone
   page — no format switcher, no shared tab bar. */
export function CourseFormatView({ format }: { format: CourseFormatKey }) {
  const router = useRouter();
  const data = COURSE_FORMATS[format];
  const hero = HERO[format];
  const accent: Accent = format === "live" ? "teal" : "blue";

  // Live courses from the dashboard for this format; falls back to the static catalog.
  const [live, setLive] = React.useState<CatalogCourse[] | null>(null);
  React.useEffect(() => {
    listCourses()
      .then((items) => {
        const forFormat = items.filter((c) => c.format === format && !c.hidden);
        if (!forFormat.length) return;
        setLive(
          forFormat.map((c) => ({
            name: c.name,
            title: c.title,
            tag: c.tag,
            meta: c.meta ?? "",
            badge: c.badge,
            instructor: c.instructor,
            image: c.image,
            highlight: c.highlight,
            link: c.link,
            eventSlug: c.eventSlug,
          })),
        );
      })
      .catch(() => {});
  }, [format]);

  const catalog = live ?? data.catalog;

  return (
    <div>
      {/* ── Page hero ────────────────────────────────────────── */}
      <section
        style={{ background: "var(--wash-gradient)", padding: "64px 0 48px", textAlign: "center" }}
      >
        <div style={{ ...wrap, maxWidth: 880 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>{hero.eyebrow}</p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 48,
              lineHeight: 1.1,
              color: "var(--gray-900)",
              letterSpacing: "-.02em",
              margin: "0 0 18px",
            }}
          >
            {hero.headline}
          </h1>
          <p style={{ ...lead, fontSize: 19, margin: "0 auto 30px", maxWidth: 720 }}>
            {hero.copy}
          </p>
          <Button
            variant={accent === "teal" ? "teal" : "primary"}
            size="lg"
            onClick={() => router.push("/contact")}
          >
            Enroll or Ask a Question
          </Button>
        </div>
      </section>

      {/* ── Intro ────────────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "64px 0 24px" }}>
        <div style={{ ...wrap, textAlign: "center", maxWidth: 820 }}>
          <h2 style={{ ...h2, marginBottom: 16 }}>{data.introHeadline}</h2>
          <p style={lead}>{data.introCopy}</p>
        </div>
      </section>

      {/* ── Course catalog ───────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "24px 0 72px" }}>
        <div style={wrap}>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 28,
              color: "var(--gray-900)",
              textAlign: "center",
              margin: "0 0 36px",
              letterSpacing: "-.01em",
            }}
          >
            {data.catalogHeadline}
          </h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 24,
            }}
          >
            {catalog.map((c) => (
              <CatalogCard key={c.title} course={c} accent={accent} />
            ))}
          </div>
        </div>
      </section>

      {/* Why this format */}
      <section style={{ background: "#fff", padding: "24px 0 72px" }}>
        <div style={{ ...wrap, maxWidth: 900 }}>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: 26,
              color: "var(--gray-900)",
              textAlign: "center",
              margin: "0 0 28px",
            }}
          >
            {data.whyHeadline}
          </h3>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 14 }}>
            {data.bullets.map((b) => (
              <li
                key={b}
                style={{
                  display: "flex",
                  gap: 14,
                  alignItems: "flex-start",
                  background: "var(--gray-50)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-md)",
                  padding: "16px 20px",
                  fontFamily: "var(--font-body)",
                  fontSize: 16.5,
                  color: "var(--gray-700)",
                  lineHeight: 1.55,
                }}
              >
                <i
                  className="fa-solid fa-circle-check"
                  style={{ color: `var(--t360-${accent})`, marginTop: 3, fontSize: 18 }}
                />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Categories */}
      <section style={{ background: "var(--wash-gradient)", padding: "72px 0" }}>
        <div style={wrap}>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 32,
              color: "var(--gray-900)",
              textAlign: "center",
              margin: "0 0 36px",
              letterSpacing: "-.01em",
            }}
          >
            {data.categoriesHeadline}
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 24 }}>
            {data.categories.map((c) => (
              <CategoryCard key={c.title} category={c} accent={accent} />
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ background: "#fff", padding: "72px 0" }}>
        <div style={wrap}>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 32,
              color: "var(--gray-900)",
              textAlign: "center",
              margin: "0 0 40px",
              letterSpacing: "-.01em",
            }}
          >
            {data.stepsHeadline}
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 22 }}>
            {data.steps.map((s, i) => (
              <StepCard key={s.title} index={i + 1} step={s} accent={accent} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Shared: social proof ─────────────────────────────── */}
      <section style={{ background: "var(--gray-50)", padding: "72px 0" }}>
        <div style={wrap}>
          <h2 style={{ ...h2, textAlign: "center", marginBottom: 40 }}>
            Interpreters Are Advancing Their Careers With T360nBeyond
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 24, maxWidth: 980, margin: "0 auto" }}>
            <Testimonial
              quote="I needed to fulfill my CEU requirements efficiently and T360nBeyond's on-demand library delivered exactly that, substantive, relevant content and immediate certification documentation."
              author="Medical Interpreter"
            />
            <Testimonial
              quote="The live legal interpreting workshop was one of the most valuable professional development experiences I've had. The instructor brought genuine courtroom expertise into every scenario we worked through."
              author="Certified Court Interpreter"
            />
          </div>
        </div>
      </section>

      {/* ── Closing CTA (CEU assurance + next step) ──────────── */}
      <section style={{ background: "var(--t360-blue)", padding: "80px 0", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 820 }}>
          <i
            className="fa-solid fa-circle-check"
            style={{ color: "var(--t360-teal)", fontSize: 40, marginBottom: 18 }}
          />
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 38,
              color: "#fff",
              margin: "0 0 16px",
              lineHeight: 1.2,
            }}
          >
            Your Next Step Forward Is Here.
          </h2>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 19,
              color: "rgba(255,255,255,.92)",
              margin: "0 auto 14px",
              maxWidth: 720,
              lineHeight: 1.6,
            }}
          >
            {CLOSING_COPY[format]}
          </p>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 16,
              color: "rgba(255,255,255,.78)",
              margin: "0 auto 32px",
              maxWidth: 680,
              lineHeight: 1.6,
            }}
          >
            Every course comes with complete, industry-recognized CEU
            documentation, ready to submit to your certifying body with
            confidence.
          </p>
          <div style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap" }}>
            <Button variant="accent" size="lg" onClick={() => router.push("/contact")}>
              Get in Touch
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => { window.location.href = CONTACT_MAILTO; }}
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

/* ── Local presentational helpers ───────────────────────────── */

function CatalogCard({ course, accent }: { course: CatalogCourse; accent: Accent }) {
  const router = useRouter();
  const [hover, setHover] = React.useState(false);
  const coverBg =
    accent === "teal"
      ? "linear-gradient(135deg, var(--blue-700), var(--teal-600))"
      : "linear-gradient(135deg, var(--blue-700), var(--blue-900))";
  const ring = course.highlight ? "var(--t360-orange)" : "var(--border-subtle)";

  // A linked event opens its landing page (internal); otherwise the course's
  // external link, else the contact page.
  const open = () => {
    if (course.eventSlug) router.push(`/events/${course.eventSlug}`);
    else if (course.link) window.open(course.link, "_blank", "noopener,noreferrer");
    else router.push("/contact");
  };

  return (
    <div
      onClick={open}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "#fff",
        border: `1.5px solid ${hover ? `var(--t360-${accent})` : ring}`,
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        boxShadow: hover ? "var(--shadow-lg)" : "var(--shadow-sm)",
        transform: hover ? "translateY(-4px)" : "none",
        transition:
          "box-shadow var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out), border-color var(--dur-base)",
        display: "flex",
        flexDirection: "column",
        cursor: "pointer",
      }}
    >
      {/* Cover — uploaded banner image, or a branded gradient placeholder */}
      <div
        style={{
          position: "relative",
          height: 172,
          background: course.image
            ? `linear-gradient(180deg, rgba(13,42,94,.25), rgba(13,42,94,.78)), url(${course.image}) center/cover no-repeat`
            : coverBg,
          color: "#fff",
          padding: 18,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13, letterSpacing: ".01em" }}>
            T360<span style={{ color: "var(--t360-orange)" }}>nBeyond</span>
          </span>
          {course.badge && (
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: 11.5,
                letterSpacing: ".02em",
                padding: "4px 10px",
                borderRadius: "var(--radius-pill)",
                background: course.highlight ? "var(--t360-orange)" : "rgba(255,255,255,.18)",
                color: "#fff",
                whiteSpace: "nowrap",
              }}
            >
              {course.badge}
            </span>
          )}
        </div>

        <div>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 21, lineHeight: 1.2 }}>
            {course.name}
          </div>
          {course.tag && (
            <div style={{ fontFamily: "var(--font-body)", fontSize: 12.5, opacity: 0.88, marginTop: 4 }}>
              {course.tag}
            </div>
          )}
        </div>

        {course.instructor && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Avatar name={course.instructor} size={28} />
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 12 }}>
              {course.instructor}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: "var(--space-5)", display: "flex", flexDirection: "column", gap: 12, flex: 1 }}>
        <h4
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: 17,
            lineHeight: 1.3,
            color: "var(--gray-900)",
            margin: 0,
            textWrap: "pretty",
          }}
        >
          {course.title}
        </h4>
        <p
          style={{
            fontFamily: "var(--font-body)",
            fontSize: 13.5,
            color: "var(--text-muted)",
            margin: 0,
            display: "flex",
            alignItems: "center",
            gap: 7,
          }}
        >
          <i
            className={accent === "teal" ? "fa-regular fa-calendar" : "fa-regular fa-circle-play"}
            style={{ color: `var(--t360-${accent})` }}
          />
          {course.meta}
        </p>
        <div style={{ marginTop: "auto", paddingTop: 6 }}>
          <Button
            variant={accent === "teal" ? "teal" : "primary"}
            size="sm"
            fullWidth
            onClick={(e) => {
              e.stopPropagation();
              open();
            }}
          >
            {course.highlight ? "Register for Bundle" : "Register"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function CategoryCard({ category, accent }: { category: Category; accent: string }) {
  const [hover, setHover] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "#fff",
        border: `1.5px solid ${hover ? `var(--t360-${accent})` : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-6)",
        display: "flex",
        gap: 18,
        alignItems: "flex-start",
        boxShadow: hover ? "var(--shadow-md)" : "var(--shadow-sm)",
        transition: "border-color var(--dur-base), box-shadow var(--dur-base)",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 54,
          height: 54,
          borderRadius: "var(--radius-md)",
          background: `var(--t360-${accent})`,
          color: "#fff",
          fontSize: 22,
          flex: "none",
        }}
      >
        <i className={category.icon} aria-hidden />
      </span>
      <div>
        <h4
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: 20,
            color: "var(--gray-900)",
            margin: "2px 0 8px",
          }}
        >
          {category.title}
        </h4>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 15.5, lineHeight: 1.6, color: "var(--text-body)", margin: 0 }}>
          {category.copy}
        </p>
      </div>
    </div>
  );
}

function StepCard({ index, step, accent }: { index: number; step: Step; accent: string }) {
  return (
    <div
      style={{
        background: "var(--gray-50)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-6)",
        position: "relative",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: `var(--t360-${accent})`,
          color: "#fff",
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontSize: 18,
          marginBottom: 16,
        }}
      >
        {index}
      </span>
      <h4
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 17,
          color: "var(--gray-900)",
          margin: "0 0 8px",
          lineHeight: 1.3,
        }}
      >
        {step.title}
      </h4>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 14.5, lineHeight: 1.55, color: "var(--text-body)", margin: 0 }}>
        {step.copy}
      </p>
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
      <p style={{ fontFamily: "var(--font-body)", fontSize: 16.5, lineHeight: 1.65, color: "var(--gray-700)", fontStyle: "italic", margin: 0, flex: 1 }}>
        {quote}
      </p>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, color: "var(--t360-blue)", margin: 0 }}>
        {author}
      </p>
    </div>
  );
}
