"use client";

import React, { Suspense } from "react";
import { Button } from "@/components/core/Button";
import { Input } from "@/components/forms/Input";
import { Select } from "@/components/forms/Select";
import { useSearchParams } from "next/navigation";
import { eyebrow, h2, lead, wrap } from "@/lib/section-styles";

const CONTACT_MAILTO = "mailto:info@t360nbeyond.com";

type TabKey = "podcasts" | "news";

const TABS: { key: TabKey; label: string }[] = [
  { key: "podcasts", label: "Podcasts" },
  { key: "news", label: "News & Updates" },
];

const PODCAST_TOPICS = [
  "The evolving landscape of language access in healthcare, legal, and community settings",
  "Ethical dilemmas and how experienced interpreters navigate them",
  "The role of technology in the future of interpreting",
  "Career pathways, specialization, and professional growth strategies",
  "Conversations with association leaders, policymakers, and seasoned practitioners",
  "The human stories behind the profession: the impact of language access done right",
];

const LISTEN_ON: { name: string; icon: string }[] = [
  { name: "Spotify", icon: "fa-brands fa-spotify" },
  { name: "Apple Podcasts", icon: "fa-brands fa-apple" },
  { name: "Google Podcasts", icon: "fa-brands fa-google" },
  { name: "Amazon Music", icon: "fa-brands fa-amazon" },
  { name: "iHeartRadio", icon: "fa-solid fa-radio" },
];

const NEWS_CATEGORIES: { title: string; copy: string; icon: string }[] = [
  { title: "Language Access Policy", copy: "Tracking legislation, regulations, and institutional decisions.", icon: "fa-solid fa-landmark" },
  { title: "Industry News", copy: "Developments across the T&I industry.", icon: "fa-solid fa-newspaper" },
  { title: "Medical Interpreting", copy: "Clinical communication updates, healthcare language access policy.", icon: "fa-solid fa-stethoscope" },
  { title: "Legal Interpreting", copy: "Court system updates, judiciary interpreter standards.", icon: "fa-solid fa-scale-balanced" },
  { title: "Community Interpreting", copy: "News on language access in social services, education.", icon: "fa-solid fa-people-group" },
  { title: "Technology & Innovation", copy: "AI, remote interpreting platforms, emerging tools.", icon: "fa-solid fa-microchip" },
  { title: "Career & Professional Development", copy: "Practical insights, career strategies.", icon: "fa-solid fa-arrow-trend-up" },
  { title: "Ethics & Standards", copy: "Professional ethics, evolving standards.", icon: "fa-solid fa-handshake-angle" },
];

function InsightsContent() {
  const searchParams = useSearchParams();
  const initialTab: TabKey =
    searchParams.get("tab") === "news" ? "news" : "podcasts";
  const [tab, setTab] = React.useState<TabKey>(initialTab);
  const contentRef = React.useRef<HTMLDivElement>(null);

  const selectTab = (k: TabKey) => {
    setTab(k);
    contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      {/* ── Page hero ── */}
      <section
        style={{ background: "var(--wash-gradient)", padding: "64px 0 48px", textAlign: "center" }}
      >
        <div style={{ ...wrap, maxWidth: 880 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>Insights</p>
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
            Perspectives That Move the Profession Forward.
          </h1>
          <p style={{ ...lead, fontSize: 19, margin: "0 auto 30px", maxWidth: 760 }}>
            Join Giovanna&apos;s journey through thought-provoking articles and
            engaging podcast episodes exploring the evolving landscape of
            language access. Unique perspectives, professional insights, and
            expert commentary on interpreting, translation, and the meaningful
            solutions that connect our world.
          </p>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
            {TABS.map((t) => (
              <Button
                key={t.key}
                variant={tab === t.key ? "primary" : "secondary"}
                size="lg"
                onClick={() => selectTab(t.key)}
              >
                {t.label}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tab bar ── */}
      <div
        ref={contentRef}
        style={{
          background: "#fff",
          borderBottom: "1px solid var(--border-subtle)",
          position: "sticky",
          top: 0,
          zIndex: 20,
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <div style={{ ...wrap, display: "flex", gap: 8, justifyContent: "center" }}>
          {TABS.map((t) => (
            <TabButton
              key={t.key}
              label={t.label}
              active={tab === t.key}
              onClick={() => setTab(t.key)}
            />
          ))}
        </div>
      </div>

      {tab === "podcasts" ? <PodcastsTab /> : <NewsTab />}

      {/* ── Newsletter signup (shared) ── */}
      <section style={{ background: "var(--t360-blue)", padding: "72px 0" }}>
        <div style={{ ...wrap, maxWidth: 720 }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 32,
                color: "#fff",
                margin: "0 0 14px",
              }}
            >
              Get Insights Delivered to Your Inbox.
            </h2>
            <p
              style={{
                fontFamily: "var(--font-body)",
                fontSize: 17,
                lineHeight: 1.6,
                color: "rgba(255,255,255,.88)",
                margin: 0,
              }}
            >
              Join the T360nBeyond community and receive our latest podcast
              episodes, articles, industry updates, and professional development
              resources, curated specifically for language professionals who are
              committed to staying informed and growing their careers.
            </p>
          </div>
          <form
            onSubmit={(e) => e.preventDefault()}
            style={{
              background: "#fff",
              borderRadius: "var(--radius-xl)",
              padding: "32px 30px",
              boxShadow: "var(--shadow-lg)",
              display: "grid",
              gap: 18,
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
              <Input label="First Name" placeholder="Your first name" />
              <Input label="Email Address" type="email" placeholder="you@example.com" />
            </div>
            <Select
              label="Specialization"
              options={["Medical", "Legal", "Community", "Sign Language", "Other"]}
            />
            <Button variant="accent" size="lg" type="submit" fullWidth iconRight={<i className="fa-solid fa-arrow-right" />}>
              Subscribe
            </Button>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", textAlign: "center", margin: 0 }}>
              We respect your inbox. No spam, just substantive content worth your
              time. Unsubscribe anytime.
            </p>
          </form>
        </div>
      </section>

      {/* ── Final CTA ── */}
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
            Stay Curious. Stay Connected. Keep Growing.
          </h2>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 19,
              color: "rgba(255,255,255,.92)",
              margin: "0 auto 32px",
              maxWidth: 740,
              lineHeight: 1.6,
            }}
          >
            The language access profession needs thoughtful, informed,
            continuously developing professionals at its heart. T360nBeyond
            Insights is here to support that commitment, every article, every
            episode, every conversation.
          </p>
          <div style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap" }}>
            <Button variant="accent" size="lg" onClick={() => selectTab("podcasts")}>
              Browse All Episodes
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => selectTab("news")}
              style={{ color: "#fff", border: "2px solid rgba(255,255,255,.7)" }}
            >
              Read Latest Articles
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── TAB 1: Podcasts ───────────────────────────────────────────── */

function PodcastsTab() {
  return (
    <>
      {/* Intro */}
      <section style={{ background: "#fff", padding: "60px 0 24px" }}>
        <div style={{ ...wrap, textAlign: "center", maxWidth: 840 }}>
          <h2 style={{ ...h2, marginBottom: 18, fontSize: 34 }}>
            Real Conversations. Real Perspectives. Real Growth.
          </h2>
          <p style={{ ...lead, marginBottom: 18 }}>
            Language access is not a static field. It is a living, evolving
            profession shaped by policy, technology, culture, and the dedicated
            professionals who show up for it every day. Giovanna brings you into
            the conversations that matter most, candid, thoughtful, and grounded
            in the realities of interpreting and translation practice.
          </p>
          <p style={{ ...lead, margin: 0 }}>
            Whether you&apos;re on your way to an assignment, winding down after a
            long interpreting day, or carving out time for professional
            reflection, these episodes are built for the language professional
            who is always thinking about what&apos;s next.
          </p>
        </div>
      </section>

      {/* Topics we explore */}
      <section style={{ background: "#fff", padding: "32px 0 64px" }}>
        <div style={{ ...wrap, maxWidth: 980 }}>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: 24,
              color: "var(--gray-900)",
              textAlign: "center",
              margin: "0 0 12px",
            }}
          >
            What You&apos;ll Find Here
          </h3>
          <p style={{ ...lead, textAlign: "center", maxWidth: 760, margin: "0 auto 36px" }}>
            Each episode of the T360nBeyond podcast explores a different
            dimension of the language access landscape, from the day-to-day
            challenges facing working interpreters to the broader policy
            conversations shaping the future of the field.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {PODCAST_TOPICS.map((topic) => (
              <div
                key={topic}
                style={{
                  display: "flex",
                  gap: 14,
                  alignItems: "flex-start",
                  background: "var(--gray-50)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-md)",
                  padding: "18px 22px",
                }}
              >
                <i className="fa-solid fa-microphone-lines" style={{ color: "var(--t360-orange)", marginTop: 3, fontSize: 17 }} />
                <span style={{ fontFamily: "var(--font-body)", fontSize: 16, lineHeight: 1.55, color: "var(--gray-700)" }}>
                  {topic}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Listen on */}
      <section style={{ background: "var(--blue-50)", padding: "60px 0" }}>
        <div style={{ ...wrap, textAlign: "center", maxWidth: 880 }}>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 28,
              color: "var(--gray-900)",
              margin: "0 0 10px",
            }}
          >
            Listen On
          </h3>
          <p style={{ ...lead, margin: "0 auto 32px", maxWidth: 620 }}>
            New episodes drop regularly. Subscribe on your preferred platform so
            you never miss a conversation.
          </p>
          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            {LISTEN_ON.map((p) => (
              <a
                key={p.name}
                href="#"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  background: "#fff",
                  border: "1.5px solid var(--border-default)",
                  borderRadius: "var(--radius-pill)",
                  padding: "12px 22px",
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: 15,
                  color: "var(--gray-800)",
                  textDecoration: "none",
                }}
              >
                <i className={p.icon} style={{ color: "var(--t360-blue)", fontSize: 18 }} />
                {p.name}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Guest callout */}
      <section style={{ background: "#fff", padding: "64px 0" }}>
        <div
          style={{
            ...wrap,
            maxWidth: 920,
          }}
        >
          <div
            style={{
              background: "var(--wash-gradient)",
              border: "1px solid var(--blue-100)",
              borderRadius: "var(--radius-xl)",
              padding: "44px 40px",
              textAlign: "center",
            }}
          >
            <i className="fa-solid fa-microphone" style={{ color: "var(--t360-orange)", fontSize: 34, marginBottom: 16 }} />
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 28,
                color: "var(--gray-900)",
                margin: "0 0 14px",
              }}
            >
              Have a Perspective Worth Sharing?
            </h3>
            <p style={{ ...lead, margin: "0 auto 28px", maxWidth: 700 }}>
              Giovanna is always looking for thoughtful voices from across the
              language access landscape, interpreters, translators, educators,
              advocates, and policymakers who are shaping the future of the
              profession. If you have a story, a perspective, or an expertise
              worth exploring on the podcast, we would love to hear from you.
            </p>
            <Button
              variant="accent"
              size="lg"
              onClick={() => { window.location.href = `${CONTACT_MAILTO}?subject=Podcast%20Pitch`; }}
              iconRight={<i className="fa-solid fa-arrow-right" />}
            >
              Pitch Your Story
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

/* ── TAB 2: News & Updates ─────────────────────────────────────── */

function NewsTab() {
  return (
    <>
      {/* Intro */}
      <section style={{ background: "#fff", padding: "60px 0 36px" }}>
        <div style={{ ...wrap, textAlign: "center", maxWidth: 840 }}>
          <h2 style={{ ...h2, marginBottom: 18, fontSize: 34 }}>
            Stay Informed. Stay Ahead.
          </h2>
          <p style={{ ...lead, margin: 0 }}>
            The language access profession is shaped by policy shifts, industry
            developments, emerging technologies, and the ongoing evolution of
            professional standards. This is your curated space for the news,
            updates, and perspectives that matter most to your practice,
            filtered through the lens of a working language professional who
            understands what it means to you.
          </p>
        </div>
      </section>

      {/* Content categories */}
      <section style={{ background: "#fff", padding: "12px 0 64px" }}>
        <div style={{ ...wrap, maxWidth: 1040 }}>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: 22,
              color: "var(--gray-900)",
              textAlign: "center",
              margin: "0 0 32px",
            }}
          >
            Content Categories
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 18 }}>
            {NEWS_CATEGORIES.map((c) => (
              <div
                key={c.title}
                style={{
                  display: "flex",
                  gap: 16,
                  alignItems: "flex-start",
                  background: "#fff",
                  border: "1.5px solid var(--border-subtle)",
                  borderRadius: "var(--radius-lg)",
                  padding: "22px 24px",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 46,
                    height: 46,
                    borderRadius: "var(--radius-md)",
                    background: "var(--blue-50)",
                    color: "var(--t360-blue)",
                    fontSize: 18,
                    flex: "none",
                  }}
                >
                  <i className={c.icon} />
                </span>
                <div>
                  <h4 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17, color: "var(--gray-900)", margin: "2px 0 6px" }}>
                    {c.title}
                  </h4>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 14.5, lineHeight: 1.55, color: "var(--text-body)", margin: 0 }}>
                    {c.copy}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* A note from Giovanna */}
      <section style={{ background: "var(--gray-50)", padding: "72px 0" }}>
        <div style={{ ...wrap, maxWidth: 860 }}>
          <div
            style={{
              background: "#fff",
              borderLeft: "5px solid var(--t360-orange)",
              borderRadius: "var(--radius-lg)",
              padding: "40px 44px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <p style={{ ...eyebrow, marginBottom: 18 }}>A Note From Giovanna</p>
            <p style={{ ...lead, marginBottom: 18, fontStyle: "italic" }}>
              &ldquo;Language access is not a technical problem with a simple
              solution. It is a profoundly human endeavor, one that requires
              skilled, dedicated, and continuously growing professionals at its
              center.
            </p>
            <p style={{ ...lead, marginBottom: 18, fontStyle: "italic" }}>
              Through this Insights hub, I hope to create a space where the
              conversations happening in our field are brought to life: where
              working interpreters and translators can find perspectives that
              challenge them, inform them, and remind them why this work matters.
            </p>
            <p style={{ ...lead, marginBottom: 20, fontStyle: "italic" }}>
              Whether you are navigating a complex ethical situation, tracking a
              shift in policy that affects your practice, or simply looking for a
              thoughtful take on where our profession is headed, I am glad you are
              here.&rdquo;
            </p>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--t360-blue)", margin: 0 }}>
              Giovanna
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

/* ── Helpers ───────────────────────────────────────────────────── */

function TabButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        appearance: "none",
        background: "transparent",
        border: "none",
        cursor: "pointer",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: 16,
        padding: "18px 22px",
        color: active || hover ? "var(--t360-blue)" : "var(--gray-500)",
        borderBottom: `3px solid ${active ? "var(--t360-blue)" : hover ? "var(--blue-200)" : "transparent"}`,
        marginBottom: -1,
        transition: "color var(--dur-fast), border-color var(--dur-fast)",
      }}
    >
      {label}
    </button>
  );
}

export default function InsightsPage() {
  return (
    <Suspense fallback={null}>
      <InsightsContent />
    </Suspense>
  );
}
