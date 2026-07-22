import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getEvent } from "@/lib/events";
import { sendEmail, emailConfigured } from "@/lib/email";

export const runtime = "nodejs";

interface Recipient { firstName?: string; lastName?: string; email?: string }

/* Emails event invitations with a Register link and a Decline link. Sending is
   a no-op (configured: false) until SMTP is set. The event is resolved
   server-side so the links + from-address can't be tampered with. */
export async function POST(req: Request) {
  try {
    const { eventId, baseUrl, recipients } = await req.json();
    if (!eventId || !Array.isArray(recipients)) return NextResponse.json({ ok: false, error: "Missing event or recipients." }, { status: 400 });

    const ev = await getEvent(eventId);
    if (!ev) return NextResponse.json({ ok: false, error: "Event not found." }, { status: 404 });
    if (!emailConfigured) return NextResponse.json({ ok: true, sent: 0, configured: false });

    const origin = String(baseUrl || req.headers.get("origin") || "").replace(/\/$/, "");
    const reg = `${origin}/events/${ev.slug}/register`;
    // One QR (of the registration URL) reused for every recipient, embedded inline.
    let qrBuf: Buffer | null = null;
    try { qrBuf = await QRCode.toBuffer(reg, { width: 240, margin: 1, errorCorrectionLevel: "M" }); } catch { qrBuf = null; }

    let sent = 0;
    for (const r of recipients as Recipient[]) {
      if (!r.email) continue;
      const dec = `${origin}/events/${ev.slug}/decline?email=${encodeURIComponent(r.email)}&first=${encodeURIComponent(r.firstName || "")}&last=${encodeURIComponent(r.lastName || "")}`;
      const subject = `You're invited, ${ev.title}`;
      const text = `Hi ${r.firstName || "there"},\n\nYou're invited to ${ev.title}.\n\nRegister, ${reg}\n\nOr scan the QR code in this email.\n\nCan't make it? Decline, ${dec}\n\nThe T360nBeyond team`;
      const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111827">
        <p>Hi ${escapeHtml(r.firstName || "there")},</p>
        <p>You're invited to <strong>${escapeHtml(ev.title)}</strong>.</p>
        <p style="margin:22px 0">
          <a href="${reg}" style="background:#F06C22;color:#fff;font-weight:700;padding:12px 26px;border-radius:999px;text-decoration:none">Register</a>
          &nbsp;&nbsp;
          <a href="${dec}" style="color:#6b7280;text-decoration:underline">Can't make it? Decline</a>
        </p>
        ${qrBuf ? `<p style="margin:18px 0 4px;color:#6b7280;font-size:13px">Or scan to register</p><img src="cid:regqr" alt="Registration QR code" width="150" height="150" style="border:1px solid #e2e8f0;border-radius:8px" />` : ""}
        <p style="color:#6b7280">The T360nBeyond team</p>
      </div>`;
      try {
        await sendEmail({ to: r.email, from: ev.fromEmail || undefined, replyTo: ev.replyToEmail || undefined, subject, text, html, attachments: qrBuf ? [{ filename: "register-qr.png", content: qrBuf, cid: "regqr" }] : undefined });
        sent++;
      } catch { /* skip one, keep going */ }
    }
    return NextResponse.json({ ok: true, sent, configured: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Send failed." }, { status: 500 });
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
