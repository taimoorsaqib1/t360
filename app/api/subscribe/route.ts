import { NextResponse } from "next/server";
import { createSubscriber, BLOG_LIST_NAME } from "@/lib/db";
import { emailConfigured, sendEmail } from "@/lib/email";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let body: { email?: string; name?: string; website?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }

  // Honeypot: real users never fill this hidden field. Silently succeed for bots.
  if (body.website) return NextResponse.json({ ok: true, confirm: emailConfigured });

  const email = (body.email || "").trim();
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }

  const first = (body.name || "").trim();
  const token = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.round(Math.random() * 1e9)}`).replace(/-/g, "");

  // Store as a pending, double opt-in blog signup. `source: "Blog"` lets the
  // dashboard reconcile it into the "Blog subscribers" list.
  let id: string;
  try {
    id = await createSubscriber({
      email,
      firstName: first,
      lastName: "",
      name: first,
      languageCombination: "",
      status: "pending",
      source: "Blog",
      confirmToken: token,
      lists: [],
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not sign you up. Please try again." }, { status: 500 });
  }

  // Send the confirmation email when a mail service is configured. Until then we
  // still capture the pending signup and tell the user we'll be in touch.
  if (emailConfigured) {
    const origin = new URL(req.url).origin;
    const link = `${origin}/blog/confirm?id=${id}&token=${token}`;
    try {
      await sendEmail({
        to: email,
        subject: "Confirm your subscription to the T360nBeyond blog",
        text: `Thanks for subscribing to the ${BLOG_LIST_NAME} at T360nBeyond.\n\nPlease confirm your email to start receiving new articles:\n${link}\n\nIf you didn't request this, you can ignore this message.`,
        html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1b2430;line-height:1.6">
          <p>Thanks for subscribing to the <strong>T360nBeyond blog</strong>.</p>
          <p>Please confirm your email to start receiving new articles and insights:</p>
          <p><a href="${link}" style="display:inline-block;background:#2554A5;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Confirm subscription</a></p>
          <p style="font-size:13px;color:#6b7280">If you didn't request this, you can safely ignore this email.</p>
        </div>`,
      });
    } catch {
      // Signup is saved; surfacing a soft message is enough.
      return NextResponse.json({ ok: true, confirm: false });
    }
    return NextResponse.json({ ok: true, confirm: true });
  }

  return NextResponse.json({ ok: true, confirm: false });
}
