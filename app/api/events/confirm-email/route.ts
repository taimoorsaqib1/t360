import { NextResponse } from "next/server";
import { getEvent, DEFAULT_CONFIRMATION_SUBJECT, DEFAULT_CONFIRMATION_BODY } from "@/lib/events";
import { sendEmail, emailConfigured } from "@/lib/email";

export const runtime = "nodejs";

/* Sends the transactional registration confirmation. Called (fire-and-forget)
   from the public registration flow. Looks the event up server-side so the
   from-address and template can't be spoofed by the client. When SMTP isn't
   configured yet it returns { sent: false } instead of failing. */
export async function POST(req: Request) {
  try {
    const { eventId, firstName = "", lastName = "", email, ticket = "", amount = "" } = await req.json();
    if (!eventId || !email) return NextResponse.json({ ok: false, error: "Missing event or email." }, { status: 400 });
    if (!emailConfigured) return NextResponse.json({ ok: true, sent: false });

    const ev = await getEvent(eventId);
    if (!ev) return NextResponse.json({ ok: true, sent: false });

    const vars: Record<string, string> = { firstName, lastName, eventTitle: ev.title || "", ticket, amount };
    const fill = (s: string) => s.replace(/{{\s*(\w+)\s*}}/g, (_, k) => vars[k] ?? "");
    const subject = fill(ev.confirmationSubject || DEFAULT_CONFIRMATION_SUBJECT);
    const text = fill(ev.confirmationBody || DEFAULT_CONFIRMATION_BODY);

    await sendEmail({
      to: email,
      from: ev.fromEmail || undefined,
      replyTo: ev.replyToEmail || undefined,
      subject,
      text,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111827;white-space:pre-wrap">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`,
    });
    return NextResponse.json({ ok: true, sent: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Send failed." }, { status: 500 });
  }
}
