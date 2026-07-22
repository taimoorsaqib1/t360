import { sendEmail, emailConfigured } from "@/lib/email";

// nodemailer needs the Node runtime (not edge).
export const runtime = "nodejs";

/* Verifies a Firebase ID token by looking it up against this project's
   Identity Toolkit using the public web API key. Confirms the caller is a
   signed-in admin without needing the Firebase Admin SDK / a service account. */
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

export async function POST(req: Request) {
  const authz = req.headers.get("authorization") || "";
  const token = authz.startsWith("Bearer ") ? authz.slice(7) : "";
  if (!(await isSignedIn(token))) {
    return Response.json({ error: "You must be signed in to send email." }, { status: 401 });
  }

  if (!emailConfigured) {
    return Response.json(
      { error: "Email sending isn't set up yet. Add SMTP settings to the environment, then try again." },
      { status: 503 },
    );
  }

  let body: { to?: string; subject?: string; text?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const to = String(body.to || "").trim();
  const subject = String(body.subject || "").trim();
  const text = String(body.text || "").trim();
  if (!to || !to.includes("@") || !subject || !text) {
    return Response.json({ error: "A valid recipient, subject, and message are required." }, { status: 400 });
  }

  try {
    await sendEmail({ to, subject, text });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Failed to send email." }, { status: 500 });
  }
}
