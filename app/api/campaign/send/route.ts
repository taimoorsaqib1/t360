import { sendEmail, emailConfigured } from "@/lib/email";
import {
  renderEmailDocument, renderPlainText, personalize, applyUtm, injectTracking, hashRecipient, normalizeRows,
  type EmailBlock, type EmailRow,
} from "@/lib/email-render";

// nodemailer needs the Node runtime (not edge).
export const runtime = "nodejs";

/* Verifies a Firebase ID token via Identity Toolkit (same approach as the
   reply route) so only a signed-in admin can trigger a send. */
async function isSignedIn(token: string): Promise<boolean> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey || !token) return false;
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Array.isArray(data.users) && data.users.length > 0;
  } catch {
    return false;
  }
}

interface Recipient { email: string; firstName?: string; lastName?: string; name?: string }

interface SendBody {
  test?: boolean;
  campaignId: string;
  subject: string;
  preheader?: string;
  rows?: EmailRow[];
  blocks?: EmailBlock[];
  theme?: string;
  background?: string;
  direction?: "ltr" | "rtl";
  width?: number;
  headingFont?: string;
  bodyFont?: string;
  fromName?: string;
  fromEmail?: string;
  replyTo?: string;
  bccAddresses?: string[];
  utmTracking?: boolean;
  process?: "normal" | "chunk" | "predictive";
  recipients: Recipient[];
}

function originFrom(req: Request): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  return host ? `${proto}://${host}` : "";
}

export async function POST(req: Request) {
  const authz = req.headers.get("authorization") || "";
  const token = authz.startsWith("Bearer ") ? authz.slice(7) : "";
  if (!(await isSignedIn(token))) {
    return Response.json({ error: "You must be signed in to send a campaign." }, { status: 401 });
  }
  if (!emailConfigured) {
    return Response.json(
      { error: "Email sending isn't set up yet. Add SMTP settings to the environment, then try again." },
      { status: 503 },
    );
  }

  let body: SendBody;
  try {
    body = (await req.json()) as SendBody;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const recipients = (body.recipients || []).filter((r) => r.email && r.email.includes("@"));
  if (!recipients.length) return Response.json({ error: "No valid recipients." }, { status: 400 });
  if (!body.subject?.trim()) return Response.json({ error: "A subject is required." }, { status: 400 });

  const from = body.fromName && body.fromEmail ? `${body.fromName} <${body.fromEmail}>` : body.fromEmail || undefined;
  const base = originFrom(req);
  const rows = normalizeRows(body.rows, body.blocks);
  const baseHtml = renderEmailDocument({ subject: body.subject, preheader: body.preheader, rows, theme: body.theme, background: body.background, direction: body.direction, width: body.width, headingFont: body.headingFont, bodyFont: body.bodyFont });
  const utmHtml = body.utmTracking ? applyUtm(baseHtml, body.campaignId) : baseHtml;
  const textBase = renderPlainText(rows);

  let sent = 0;
  const failures: string[] = [];

  for (const r of recipients) {
    try {
      const subject = personalize(body.subject, r);
      const withTokens = personalize(utmHtml, r);
      const html = body.test ? withTokens : injectTracking(withTokens, base, body.campaignId, hashRecipient(r.email));
      await sendEmail({
        to: r.email,
        subject,
        text: personalize(textBase, r) || " ",
        html,
        from,
        replyTo: body.replyTo || undefined,
        bcc: body.bccAddresses && body.bccAddresses.length ? body.bccAddresses : undefined,
      });
      sent++;
    } catch (e) {
      failures.push(`${r.email}: ${e instanceof Error ? e.message : "failed"}`);
    }
  }

  if (sent === 0) {
    return Response.json({ error: failures[0] || "Sending failed for all recipients." }, { status: 500 });
  }
  return Response.json({ ok: true, sent, failed: failures.length });
}
