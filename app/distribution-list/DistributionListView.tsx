"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/core/Button";
import { Input } from "@/components/forms/Input";
import { CONTACT } from "@/lib/site-data";
import { createSubscriber } from "@/lib/db";
import { lead, wrap } from "@/lib/section-styles";

const EMPTY = { email: "", firstName: "", lastName: "", languageCombination: "", trainingsRequested: "" };

export function DistributionListView() {
  const [form, setForm] = React.useState(EMPTY);
  const [status, setStatus] = React.useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = React.useState("");
  const set = (key: keyof typeof EMPTY, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      await createSubscriber({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        name: `${form.firstName} ${form.lastName}`.trim(),
        email: form.email.trim(),
        languageCombination: form.languageCombination.trim(),
        trainingsRequested: form.trainingsRequested.trim() || undefined,
        source: "Distribution",
      });
      setStatus("done");
      setForm(EMPTY);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  return (
    <div>
      {/* ── Title ────────────────────────────────────────────── */}
      <section style={{ background: "var(--wash-gradient)", padding: "64px 0 36px", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 820 }}>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 40,
              color: "var(--t360-blue)",
              letterSpacing: "-.02em",
              lineHeight: 1.12,
              margin: 0,
            }}
          >
            Sign up for Training Announcements
          </h1>
          <div style={{ width: 84, height: 3, background: "var(--t360-orange)", borderRadius: 2, margin: "18px auto 16px" }} />
          <p style={{ ...lead, fontSize: 17, margin: 0 }}>
            Gain access to an expansive network of professionals and a wealth of
            resources.
          </p>
        </div>
      </section>

      {/* ── Signup form ──────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "32px 0 64px" }}>
        <div style={{ ...wrap, maxWidth: 720 }}>
          {/* divider */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 36 }}>
            <div style={{ flex: 1, height: 1, background: "var(--border-default)" }} />
            <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>
              Sign Up with Email
            </span>
            <div style={{ flex: 1, height: 1, background: "var(--border-default)" }} />
          </div>

          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 24,
              color: "var(--t360-blue)",
              margin: "0 0 24px",
            }}
          >
            Be the First to Know About Upcoming Trainings
          </h2>

          {status === "done" ? (
            <div
              style={{
                display: "flex",
                gap: 14,
                alignItems: "flex-start",
                background: "var(--blue-50)",
                border: "1px solid var(--blue-100)",
                borderRadius: "var(--radius-lg)",
                padding: "22px 24px",
              }}
            >
              <i className="fa-solid fa-circle-check" style={{ color: "var(--t360-teal)", fontSize: 24, marginTop: 2 }} />
              <div>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--gray-900)", margin: "0 0 4px" }}>
                  You&apos;re on the list. Thank you.
                </p>
                <p style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--text-body)", margin: 0 }}>
                  You&apos;ll be among the first to hear about upcoming trainings.{" "}
                  <button
                    type="button"
                    onClick={() => setStatus("idle")}
                    style={{ appearance: "none", border: "none", background: "none", color: "var(--t360-blue)", fontWeight: 600, cursor: "pointer", padding: 0, font: "inherit", textDecoration: "underline" }}
                  >
                    Add another email
                  </button>
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} style={{ display: "grid", gap: 18 }}>
              <Input label="Email *" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
              <Input label="First Name *" required value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
              <Input label="Last Name *" required value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
              <Input label="Language Combination *" required value={form.languageCombination} onChange={(e) => set("languageCombination", e.target.value)} />
              <Input label="What trainings would you like to see offered?" value={form.trainingsRequested} onChange={(e) => set("trainingsRequested", e.target.value)} />

              <p style={{ fontFamily: "var(--font-body)", fontSize: 12, lineHeight: 1.5, color: "var(--text-muted)", margin: "4px 0 0" }}>
                By submitting this form, you are consenting to receive marketing
                emails from T360nBeyond, {CONTACT.address}, US, www.{CONTACT.website}.
                You can revoke your consent to receive emails at any time by using
                the SafeUnsubscribe® link, found at the bottom of every email.
                Emails are serviced by Constant Contact.
              </p>

              {status === "error" && (
                <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--error)", margin: 0 }}>{error}</p>
              )}

              <Button variant="primary" size="lg" type="submit" fullWidth disabled={status === "sending"}>
                {status === "sending" ? "Signing up…" : "Sign up!"}
              </Button>
            </form>
          )}

          <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", textAlign: "center", margin: "20px 0 0" }}>
            By submitting this form, you agree to receive email communications
            from T360nBeyond. You can unsubscribe at any time.
          </p>
        </div>
      </section>

      {/* ── Contact line ─────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "0 0 48px" }}>
        <div style={{ ...wrap, textAlign: "center" }}>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--t360-blue)", margin: 0 }}>
            For more information, please{" "}
            <Link href="/contact" style={{ color: "var(--t360-orange)", textDecoration: "underline" }}>
              contact us!
            </Link>
          </p>
        </div>
      </section>

      {/* ── Benefits ─────────────────────────────────────────── */}
      <section style={{ background: "var(--gray-50)", padding: "64px 0 80px" }}>
        <div style={{ ...wrap, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56 }}>
          <div>
            <h3 style={benefitHeading}>Unlock the Benefits!</h3>
            <p style={benefitCopy}>
              When you connect with us, you gain access to more than just
              information. We&apos;re your gateway to a world of opportunities and
              growth. Joining our distribution list means entering a network of
              professionals and accessing resources tailored to enhance your
              skills and broaden your horizons.
            </p>
            <p style={benefitCopy}>
              Expect the latest updates on trainings, personalized guidance,
              expert insights, and a community of like-minded individuals who
              share your passion. It&apos;s not just information; it&apos;s a
              pathway to new connections, enriching experiences, and a brighter
              future.
            </p>
            <p style={{ ...benefitCopy, margin: 0 }}>
              Join us and unlock a world of professional possibilities. Your
              journey towards success starts here!
            </p>
          </div>
          <div>
            <h3 style={benefitHeading}>Stay in the Know!</h3>
            <p style={benefitCopy}>
              Don&apos;t miss out on the latest developments in training,
              resources, and more. By signing up for our distribution list,
              you&apos;ll be the first to know about all the valuable information
              we have to offer.
            </p>
            <p style={benefitCopy}>
              Stay updated on new training sessions that can boost your skills,
              resources that provide insights and support, and other exciting
              updates. Our distribution list keeps you informed and at the
              forefront of your field.
            </p>
            <p style={{ ...benefitCopy, margin: 0 }}>
              Advance your career by staying informed. Sign up today and never
              miss out on essential information again. Your professional growth
              begins with staying in the know!
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

const benefitHeading: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 800,
  fontSize: 24,
  color: "var(--gray-900)",
  margin: "0 0 18px",
};

const benefitCopy: React.CSSProperties = {
  ...lead,
  fontSize: 15.5,
  marginBottom: 16,
};
