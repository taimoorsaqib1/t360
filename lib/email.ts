/* Server-only email sending via SMTP (nodemailer). Configuration comes from
   environment variables so the sender can be set up later without code changes:

     SMTP_HOST       e.g. smtp.gmail.com
     SMTP_PORT       e.g. 465 (SSL) or 587 (STARTTLS)
     SMTP_USER       SMTP username / login
     SMTP_PASS       SMTP password / app password
     EMAIL_FROM      the "from" address, e.g. "T360nBeyond <info@t360nbeyond.com>"
                     (falls back to SMTP_USER)

   Until these are set, emailConfigured is false and the API route returns a
   clear "not configured yet" message instead of failing silently. */
import nodemailer from "nodemailer";

const HOST = process.env.SMTP_HOST;
const PORT = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 465;
const USER = process.env.SMTP_USER;
const PASS = process.env.SMTP_PASS;
const FROM = process.env.EMAIL_FROM || USER;

export const emailConfigured = Boolean(HOST && USER && PASS);

export interface SendAttachment {
  filename: string;
  content: Buffer;
  cid?: string; // reference inline via <img src="cid:...">
}
export interface SendArgs {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  /** Overrides EMAIL_FROM for this message (e.g. a campaign's From address). */
  from?: string;
  bcc?: string[];
  attachments?: SendAttachment[];
}

export async function sendEmail({ to, subject, text, html, replyTo, from, bcc, attachments }: SendArgs): Promise<void> {
  if (!emailConfigured) {
    throw new Error("Email sending isn't configured yet. Add SMTP settings to the environment.");
  }
  const transporter = nodemailer.createTransport({
    host: HOST,
    port: PORT,
    secure: PORT === 465, // SSL on 465, STARTTLS otherwise
    auth: { user: USER, pass: PASS },
  });
  await transporter.sendMail({
    from: from || FROM,
    to,
    subject,
    text,
    html,
    replyTo,
    bcc,
    attachments,
  });
}
