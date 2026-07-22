"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { confirmSubscriber } from "@/lib/db";
import { wrap } from "@/lib/section-styles";

function ConfirmInner() {
  const params = useSearchParams();
  const id = params.get("id") || "";
  const token = params.get("token") || "";
  const [state, setState] = React.useState<"working" | "done" | "error">("working");

  React.useEffect(() => {
    if (!id || !token) { setState("error"); return; }
    confirmSubscriber(id, token).then(() => setState("done")).catch(() => setState("error"));
  }, [id, token]);

  return (
    <div style={{ ...wrap, maxWidth: 620, padding: "80px 24px", textAlign: "center" }}>
      {state === "working" && (
        <p style={{ fontFamily: "var(--font-body)", fontSize: 16, color: "var(--text-muted)" }}>Confirming your subscription…</p>
      )}
      {state === "done" && (
        <>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#e6f7f4", color: "var(--t360-teal)", display: "grid", placeItems: "center", margin: "0 auto 20px" }}>
            <i className="fa-solid fa-check" style={{ fontSize: 26 }} />
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 28, color: "var(--gray-900)", margin: "0 0 10px" }}>You&apos;re subscribed!</h1>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 16, color: "var(--text-muted)", margin: "0 0 24px" }}>
            Thanks for confirming. You&apos;ll get our latest interpreter and translator insights straight to your inbox.
          </p>
          <Link href="/blog" style={{ color: "var(--t360-orange)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>← Back to the blog</Link>
        </>
      )}
      {state === "error" && (
        <>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, color: "var(--gray-900)", margin: "0 0 10px" }}>This link isn&apos;t valid</h1>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 16, color: "var(--text-muted)", margin: "0 0 24px" }}>
            The confirmation link may have expired or already been used. Try subscribing again from the blog.
          </p>
          <Link href="/blog" style={{ color: "var(--t360-orange)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>← Back to the blog</Link>
        </>
      )}
    </div>
  );
}

export default function ConfirmPage() {
  return (
    <Suspense fallback={null}>
      <ConfirmInner />
    </Suspense>
  );
}
