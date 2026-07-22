"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { Input } from "@/components/forms/Input";
import { Select } from "@/components/forms/Select";
import { CONTACT } from "@/lib/site-data";
import { createMessage } from "@/lib/db";
import { eyebrow, h2, lead, wrap } from "@/lib/section-styles";

const SPECIALIZATIONS = [
  "Medical",
  "Legal",
  "Community",
  "Sign Language",
  "Multiple",
  "Other",
];

const SUBJECTS = [
  "Course Inquiry",
  "CEU & Certification Questions",
  "Technical Support",
  "Partnership & Collaboration",
  "Podcast & Insights",
  "General Inquiry",
  "Other",
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "How do I know which courses qualify for my specific certification renewal?",
    a: "CEU eligibility varies by certifying body. We recommend checking directly with your certification organization, CCHI, NBCMI, RID, or your state court, for the most current requirements. Our team is also happy to help you match T360nBeyond courses to your specific renewal needs. Just reach out and we will walk you through it.",
  },
  {
    q: "Are your courses available to interpreters outside of Colorado?",
    a: "Absolutely. T360nBeyond courses are fully online. Both our live sessions and on-demand library are accessible to language professionals anywhere in the United States and beyond. All you need is a reliable internet connection.",
  },
  {
    q: "How quickly will I receive my CEU certificate after completing a course?",
    a: "For on-demand courses, your certificate of completion is generated automatically upon successful course completion. For live sessions, certificates are issued within one to two business days following the session.",
  },
  {
    q: "What is your refund policy?",
    a: "We want you to feel confident in every investment you make with T360nBeyond. If you are not satisfied with a course, please contact our team within the applicable satisfaction period and we will work with you to make it right. Full refund policy details are available at checkout and on our website.",
  },
  {
    q: "I'm interested in partnering with T360nBeyond. Who should I contact?",
    a: "We welcome partnership and collaboration inquiries from professional associations, language access programs, healthcare systems, and interpreter training institutions. Please use the contact form above and select Partnership & Collaboration as your subject, and our team will be in touch promptly.",
  },
  {
    q: "Can I suggest a topic for the podcast or submit an article for Insights?",
    a: "We love hearing from the community. Use the contact form above and select Podcast & Insights as your subject, or visit our Insights page for submission guidelines.",
  },
  {
    q: "I'm not sure which course is right for me. Can someone help?",
    a: "That is exactly what we are here for. Send us a message with a little background on your specialization, your current certifications, and your professional goals, and our team will help you find the right path forward.",
  },
];

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  specialization: SPECIALIZATIONS[0],
  subject: SUBJECTS[0],
  message: "",
};

export default function ContactPage() {
  const router = useRouter();
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [status, setStatus] = React.useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = React.useState("");
  const set = (key: keyof typeof EMPTY_FORM, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      await createMessage({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        name: `${form.firstName} ${form.lastName}`.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        specialization: form.specialization,
        subject: form.subject,
        message: form.message.trim(),
      });
      setStatus("sent");
      setForm(EMPTY_FORM);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  return (
    <div>
      {/* ── Page hero ── */}
      <section
        style={{ background: "var(--wash-gradient)", padding: "64px 0 48px", textAlign: "center" }}
      >
        <div style={{ ...wrap, maxWidth: 840 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>Contact Us</p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 50,
              lineHeight: 1.1,
              color: "var(--gray-900)",
              letterSpacing: "-.02em",
              margin: "0 0 18px",
            }}
          >
            We&apos;re Here. Let&apos;s Talk.
          </h1>
          <p style={{ ...lead, fontSize: 19, margin: "0 auto 22px", maxWidth: 740 }}>
            Whether you have a question about our courses, need guidance on which
            CEU program is right for your certification requirements, or simply
            want to learn more about T360nBeyond, we would love to hear from you.
          </p>
          <p style={{ ...lead, fontSize: 16.5, margin: "0 auto", maxWidth: 760, color: "var(--gray-600)" }}>
            At T360nBeyond, support is not an afterthought. It is part of the
            commitment we make to every language professional who walks through
            our doors. If you are not sure where to start, what courses align
            with your goals, or how our CEUs apply to your specific
            certification, reach out. Our team is here to help you find the right
            path forward.
          </p>
        </div>
      </section>

      {/* ── Form + details ── */}
      <section style={{ background: "#fff", padding: "64px 0" }}>
        <div
          style={{
            ...wrap,
            display: "grid",
            gridTemplateColumns: "1.5fr 1fr",
            gap: 44,
            alignItems: "stretch",
          }}
        >
          {/* Form */}
          <form
            onSubmit={submit}
            style={{
              background: "#fff",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-xl)",
              padding: "36px 36px 40px",
              boxShadow: "var(--shadow-md)",
              display: "grid",
              gap: 20,
            }}
          >
            <h2 style={{ ...h2, fontSize: 28, marginBottom: 2 }}>Send Us a Message</h2>

            {status === "sent" ? (
              <div
                style={{
                  display: "flex",
                  gap: 14,
                  alignItems: "flex-start",
                  background: "var(--blue-50)",
                  border: "1px solid var(--blue-100)",
                  borderRadius: "var(--radius-lg)",
                  padding: "20px 22px",
                }}
              >
                <i className="fa-solid fa-circle-check" style={{ color: "var(--t360-teal)", fontSize: 22, marginTop: 2 }} />
                <div>
                  <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17, color: "var(--gray-900)", margin: "0 0 4px" }}>
                    Message received. Thank you.
                  </p>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--text-body)", margin: 0 }}>
                    We typically respond within one business day. Want to send another?{" "}
                    <button
                      type="button"
                      onClick={() => setStatus("idle")}
                      style={{ appearance: "none", border: "none", background: "none", color: "var(--t360-blue)", fontWeight: 600, cursor: "pointer", padding: 0, font: "inherit", textDecoration: "underline" }}
                    >
                      Write a new message
                    </button>
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                  <Input label="First Name *" placeholder="Your first name" required value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
                  <Input label="Last Name *" placeholder="Your last name" required value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                  <Input label="Email Address *" type="email" placeholder="you@example.com" required value={form.email} onChange={(e) => set("email", e.target.value)} />
                  <Input label="Phone Number (optional)" type="tel" placeholder="(000) 000-0000" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                  <Select label="Interpreting Specialization" options={SPECIALIZATIONS} value={form.specialization} onChange={(e) => set("specialization", e.target.value)} />
                  <Select label="Subject" options={SUBJECTS} value={form.subject} onChange={(e) => set("subject", e.target.value)} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <label
                    htmlFor="message"
                    style={{
                      fontFamily: "var(--font-display)",
                      fontWeight: 600,
                      fontSize: 14,
                      color: "var(--gray-800)",
                    }}
                  >
                    Your Message *
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    placeholder="How can we help?"
                    value={form.message}
                    onChange={(e) => set("message", e.target.value)}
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
                </div>
                {status === "error" && (
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--error)", margin: 0 }}>
                    {error}
                  </p>
                )}
                <Button variant="accent" size="lg" type="submit" disabled={status === "sending"} iconRight={<i className="fa-solid fa-arrow-right" />}>
                  {status === "sending" ? "Sending…" : "Send Message"}
                </Button>
                <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: 0 }}>
                  We typically respond within one business day. Your information is
                  kept private and will never be shared with third parties.
                </p>
              </>
            )}
          </form>

          {/* Details */}
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div
              style={{
                background: "var(--t360-blue)",
                borderRadius: "var(--radius-xl)",
                padding: "32px 30px",
                color: "#fff",
              }}
            >
              <h3
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  fontSize: 22,
                  margin: "0 0 22px",
                }}
              >
                Prefer to Reach Us Directly?
              </h3>
              <DetailRow icon="fa-solid fa-phone" label="Phone">
                {CONTACT.phone}
                <br />
                Monday to Friday, 9:00 AM to 5:00 PM MT
              </DetailRow>
              <DetailRow icon="fa-solid fa-envelope" label="Email">
                <a href={`mailto:${CONTACT.email}`} style={{ color: "#fff", textDecoration: "underline" }}>
                  {CONTACT.email}
                </a>
              </DetailRow>
              <DetailRow icon="fa-solid fa-location-dot" label="Address">
                {CONTACT.address}
              </DetailRow>
              <DetailRow icon="fa-solid fa-globe" label="Website" last>
                <a href={`https://${CONTACT.website}`} target="_blank" rel="noopener noreferrer" style={{ color: "#fff", textDecoration: "underline" }}>
                  {CONTACT.website}
                </a>
              </DetailRow>
            </div>

            {/* Social */}
            <div
              style={{
                background: "var(--gray-50)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-xl)",
                padding: "28px 30px",
                flex: 1,
              }}
            >
              <h3
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  fontSize: 20,
                  color: "var(--gray-900)",
                  margin: "0 0 10px",
                }}
              >
                Connect With Us
              </h3>
              <p style={{ fontFamily: "var(--font-body)", fontSize: 14.5, lineHeight: 1.6, color: "var(--text-body)", margin: "0 0 18px" }}>
                Follow T360nBeyond on social media for the latest course
                announcements, professional development insights, industry
                updates, and community conversations, wherever you spend your
                professional time online.
              </p>
              <div style={{ display: "flex", gap: 12 }}>
                {[
                  { icon: "fa-brands fa-linkedin-in", name: "LinkedIn" },
                  { icon: "fa-brands fa-facebook-f", name: "Facebook" },
                  { icon: "fa-brands fa-instagram", name: "Instagram" },
                  { icon: "fa-brands fa-youtube", name: "YouTube" },
                ].map((s) => (
                  <a
                    key={s.name}
                    href="#"
                    aria-label={s.name}
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      background: "var(--t360-blue)",
                      color: "#fff",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 16,
                      textDecoration: "none",
                    }}
                  >
                    <i className={s.icon} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section style={{ background: "var(--gray-50)", padding: "80px 0" }}>
        <div style={{ ...wrap, maxWidth: 880 }}>
          <p style={{ ...eyebrow, textAlign: "center", marginBottom: 12 }}>FAQ</p>
          <h2 style={{ ...h2, textAlign: "center", marginBottom: 40, fontSize: 36 }}>
            Frequently Asked Questions
          </h2>
          <div style={{ display: "grid", gap: 14 }}>
            {FAQS.map((faq, i) => (
              <FaqItem key={i} faq={faq} defaultOpen={i === 0} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Response commitment ── */}
      <section style={{ background: "#fff", padding: "72px 0" }}>
        <div style={{ ...wrap, maxWidth: 980 }}>
          <h2 style={{ ...h2, textAlign: "center", marginBottom: 40, fontSize: 32 }}>
            Our Commitment to You
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
            {[
              { icon: "fa-solid fa-clock", title: "General Inquiries", copy: "Response within one business day." },
              { icon: "fa-solid fa-bolt", title: "Urgent Course or Technical Support", copy: "Response within 12 hours." },
              { icon: "fa-solid fa-user-check", title: "A Real Person, Every Time", copy: "A professional, knowledgeable team member, not a scripted auto-reply." },
            ].map((c) => (
              <div
                key={c.title}
                style={{
                  background: "var(--blue-50)",
                  borderRadius: "var(--radius-lg)",
                  padding: "32px 28px",
                  textAlign: "center",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    background: "var(--t360-blue)",
                    color: "#fff",
                    fontSize: 22,
                    marginBottom: 18,
                  }}
                >
                  <i className={c.icon} />
                </span>
                <h4 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--gray-900)", margin: "0 0 10px" }}>
                  {c.title}
                </h4>
                <p style={{ fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.55, color: "var(--text-body)", margin: 0 }}>
                  {c.copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Partnership ── */}
      <section style={{ background: "var(--gray-50)", padding: "72px 0" }}>
        <div style={{ ...wrap, maxWidth: 880 }}>
          <div
            style={{
              background: "var(--wash-gradient)",
              border: "1px solid var(--blue-100)",
              borderRadius: "var(--radius-xl)",
              padding: "44px 40px",
              textAlign: "center",
            }}
          >
            <i className="fa-solid fa-handshake" style={{ color: "var(--t360-orange)", fontSize: 34, marginBottom: 16 }} />
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 28,
                color: "var(--gray-900)",
                margin: "0 0 14px",
              }}
            >
              Interested in Partnering With T360nBeyond?
            </h3>
            <p style={{ ...lead, margin: "0 auto 28px", maxWidth: 720 }}>
              T360nBeyond actively collaborates with professional associations,
              healthcare organizations, legal institutions, and interpreter
              training programs to expand access to high-quality professional
              development for language professionals. If your organization is
              committed to advancing language access and interpreter excellence,
              we would love to explore what a partnership could look like.
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={() => { window.location.href = `mailto:${CONTACT.email}?subject=Partnership%20%26%20Collaboration`; }}
              iconRight={<i className="fa-solid fa-arrow-right" />}
            >
              Let&apos;s Connect
            </Button>
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section style={{ background: "var(--t360-blue)", padding: "72px 0", textAlign: "center" }}>
        <div style={wrap}>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 36,
              color: "#fff",
              margin: "0 0 28px",
            }}
          >
            Not Ready to Reach Out Yet? Keep Exploring.
          </h2>
          <div style={{ display: "flex", gap: 18, justifyContent: "center", flexWrap: "wrap" }}>
            <Button variant="accent" size="lg" onClick={() => router.push("/courses")} iconRight={<i className="fa-solid fa-arrow-right" />}>
              Browse Our Courses
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => router.push("/resources")}
              style={{ color: "#fff", border: "2px solid rgba(255,255,255,.7)" }}
              iconRight={<i className="fa-solid fa-arrow-right" />}
            >
              Explore Resources
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => router.push("/insights")}
              style={{ color: "#fff", border: "2px solid rgba(255,255,255,.7)" }}
              iconRight={<i className="fa-solid fa-arrow-right" />}
            >
              Visit Insights
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── Helpers ───────────────────────────────────────────────────── */

function DetailRow({
  icon,
  label,
  children,
  last = false,
}: {
  icon: string;
  label: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: 14,
        alignItems: "flex-start",
        paddingBottom: last ? 0 : 18,
        marginBottom: last ? 0 : 18,
        borderBottom: last ? "none" : "1px solid rgba(255,255,255,.18)",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 38,
          height: 38,
          borderRadius: "50%",
          background: "rgba(255,255,255,.15)",
          color: "#fff",
          fontSize: 15,
          flex: "none",
        }}
      >
        <i className={icon} />
      </span>
      <div>
        <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, letterSpacing: ".06em", textTransform: "uppercase", color: "rgba(255,255,255,.7)", margin: "2px 0 4px" }}>
          {label}
        </p>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 15.5, lineHeight: 1.5, color: "#fff", margin: 0 }}>
          {children}
        </p>
      </div>
    </div>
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
