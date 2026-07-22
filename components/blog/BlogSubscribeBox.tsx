"use client";

import React from "react";

/* Right-rail subscribe box for the blog. Posts to /api/subscribe, which stores a
   pending (double opt-in) signup and emails a confirmation link once a mail
   service is configured. Includes a honeypot field to deter bots. */
export function BlogSubscribeBox() {
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [website, setWebsite] = React.useState(""); // honeypot
  const [state, setState] = React.useState<"idle" | "sending" | "confirm" | "saved" | "error">("idle");
  const [error, setError] = React.useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, website }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) { setError(data.error || "Something went wrong."); setState("error"); return; }
      setState(data.confirm ? "confirm" : "saved");
    } catch {
      setError("Network error. Please try again.");
      setState("error");
    }
  }

  const done = state === "confirm" || state === "saved";

  return (
    <aside
      style={{
        position: "sticky", top: 24,
        background: "linear-gradient(160deg, var(--blue-50), #fff 70%)",
        border: "1px solid var(--blue-100)", borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-sm)", padding: 22,
      }}
    >
      <div style={{ display: "grid", placeItems: "center", width: 44, height: 44, borderRadius: 12, background: "var(--t360-blue)", color: "#fff", marginBottom: 14 }}>
        <i className="fa-solid fa-envelope-open-text" style={{ fontSize: 18 }} />
      </div>
      <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--gray-900)", margin: "0 0 6px", lineHeight: 1.25 }}>
        Get the latest blog insights
      </h3>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "0 0 16px", lineHeight: 1.5 }}>
        New articles on interpreting, translation, certification, and CEUs — straight to your inbox. No spam.
      </p>

      {done ? (
        <div style={{ background: "#e6f7f4", border: "1px solid #bfe9e1", borderRadius: "var(--radius-md)", padding: "14px 16px" }}>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "#0f766e", margin: "0 0 4px" }}>
            <i className="fa-solid fa-check" style={{ marginRight: 7 }} />
            {state === "confirm" ? "Almost there!" : "You're on the list!"}
          </p>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)", margin: 0, lineHeight: 1.5 }}>
            {state === "confirm"
              ? "Check your inbox and click the confirmation link to finish subscribing."
              : "Thanks for subscribing. We'll be in touch with new articles."}
          </p>
        </div>
      ) : (
        <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
          {/* Honeypot — hidden from real users. */}
          <input
            type="text" tabIndex={-1} autoComplete="off" value={website}
            onChange={(e) => setWebsite(e.target.value)}
            style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
            aria-hidden
          />
          <input
            type="text" placeholder="First name (optional)" value={name}
            onChange={(e) => setName(e.target.value)}
            style={inputStyle}
          />
          <input
            type="email" required placeholder="you@example.com" value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
          />
          {state === "error" && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "#b3261e", margin: 0 }}>{error}</p>}
          <button
            type="submit" disabled={state === "sending"}
            style={{
              appearance: "none", border: "none", cursor: state === "sending" ? "default" : "pointer",
              background: "var(--t360-orange)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700,
              fontSize: 14.5, padding: "12px 16px", borderRadius: "var(--radius-pill)", opacity: state === "sending" ? 0.7 : 1,
            }}
          >
            {state === "sending" ? "Subscribing…" : "Subscribe"}
          </button>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 11, color: "var(--text-muted)", margin: "2px 0 0", textAlign: "center" }}>
            We&apos;ll only email you about new posts. Unsubscribe anytime.
          </p>
        </form>
      )}
    </aside>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", fontFamily: "var(--font-body)", fontSize: 14.5, padding: "11px 14px",
  borderRadius: "var(--radius-md)", border: "1.5px solid var(--border-default)", outline: "none", background: "#fff",
};
