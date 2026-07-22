/* Pure email rendering + helpers. No firebase / browser imports so the server
   send route and the client editor can both use it.

   Model: an email is an ordered list of Rows. Each Row has one or more Columns
   (a structure like 1, 2, 3, 4 equal or 1/3-2/3, etc.), and each Column holds
   an ordered list of Elements (text, image, button, …). This mirrors a
   drag-and-drop builder: Structure = rows/columns, Elements = block content. */

export type BlockType =
  | "heading"
  | "text"
  | "image"
  | "button"
  | "buttons2"
  | "divider"
  | "spacer"
  | "html"
  | "video"
  | "social"
  | "footer"
  | "rss"
  | "countdown"
  | "calendar"
  | "carousel";

export interface SocialLink { network: string; href: string }
export interface LinkItem { title: string; href: string; desc?: string }
export interface ImageItem { src: string; href?: string; alt?: string }

/* One content element. A loose bag of per-type props kept flexible so editor
   and renderer share one shape. (Alias EmailBlock kept for back-compat.) */
export interface EmailElement {
  id: string;
  type: BlockType;
  text?: string;
  html?: string;
  level?: 1 | 2 | 3;
  align?: "left" | "center" | "right";
  color?: string;
  src?: string;
  alt?: string;
  href?: string;
  width?: number;
  label?: string;
  bg?: string;
  height?: number;
  leftLabel?: string;
  leftHref?: string;
  leftBg?: string;
  rightLabel?: string;
  rightHref?: string;
  rightBg?: string;
  // video
  poster?: string;
  // social
  socials?: SocialLink[];
  // footer
  company?: string;
  address?: string;
  // rss
  items?: LinkItem[];
  // countdown / calendar
  date?: string;
  location?: string;
  // carousel
  images?: ImageItem[];
  // spacing (px) — overrides the element defaults
  padTop?: number;
  padBottom?: number;
  padX?: number;
}
export type EmailBlock = EmailElement;

export interface EmailColumn { id: string; ratio: number; elements: EmailElement[] }
export interface EmailRow { id: string; columns: EmailColumn[]; bg?: string; padX?: number; padY?: number; gap?: number }

/* ── Migration: flat blocks → single-column rows ── */
let mSeq = 0;
const mid = (p: string) => `${p}${++mSeq}x`;
export function blocksToRows(blocks: EmailElement[]): EmailRow[] {
  return (blocks || []).map((b) => ({
    id: mid("r"),
    columns: [{ id: mid("c"), ratio: 1, elements: [b] }],
  }));
}
/** Accepts either the new rows model or legacy flat blocks. */
export function normalizeRows(rows?: EmailRow[], blocks?: EmailElement[]): EmailRow[] {
  if (rows && rows.length) return rows;
  if (blocks && blocks.length) return blocksToRows(blocks);
  return [];
}

/* ── Personalization tokens ── */
export function personalize(input: string, sub: { firstName?: string; lastName?: string; name?: string; email?: string }): string {
  return input
    .replace(/\[#FIRSTNAME#\]/gi, sub.firstName || "there")
    .replace(/\[#LASTNAME#\]/gi, sub.lastName || "")
    .replace(/\[#NAME#\]/gi, sub.name || sub.firstName || "there")
    .replace(/\[#EMAIL#\]/gi, sub.email || "");
}
export const PERSONALIZATION_TOKENS = [
  { token: "[#FIRSTNAME#]", label: "First name" },
  { token: "[#LASTNAME#]", label: "Last name" },
  { token: "[#NAME#]", label: "Full name" },
  { token: "[#EMAIL#]", label: "Email" },
] as const;

/* ── Element → HTML (block-level, sits inside a column <td>) ── */
function esc(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
const HEADING_SIZE: Record<number, number> = { 1: 30, 2: 23, 3: 18 };
const SOCIAL_BG: Record<string, string> = {
  facebook: "#1877F2", x: "#000000", twitter: "#000000", instagram: "#E4405F",
  linkedin: "#0A66C2", youtube: "#FF0000", website: "#2554A5", email: "#F06C22",
};

interface RenderCtx { theme: string; headingFont: string; bodyFont: string }
const DEFAULT_HEADING_FONT = "Arial, Helvetica, sans-serif";
const DEFAULT_BODY_FONT = "Arial, Helvetica, sans-serif";

function padFor(b: EmailElement): string {
  const dpt = b.type === "footer" ? 14 : b.type === "buttons2" ? 6 : 8;
  const dpx = b.type === "buttons2" ? 8 : 16;
  const pt = b.padTop ?? dpt;
  const pb = b.padBottom ?? dpt;
  const px = b.padX ?? dpx;
  return `${pt}px ${px}px ${pb}px ${px}px`;
}

function renderElement(b: EmailElement, ctx: RenderCtx): string {
  const align = b.align || "left";
  const HF = ctx.headingFont, BF = ctx.bodyFont, theme = ctx.theme;
  const pad = (inner: string) => `<div style="padding:${padFor(b)}">${inner}</div>`;
  switch (b.type) {
    case "heading":
      return pad(`<div style="font-family:${HF};font-weight:800;font-size:${HEADING_SIZE[b.level || 2]}px;line-height:1.25;color:${b.color || "#1b2430"};text-align:${align}">${esc(b.text || "")}</div>`);
    case "text":
      return pad(`<div style="font-family:${BF};font-size:15px;line-height:1.6;color:#3a4453;text-align:${align}">${b.html || ""}</div>`);
    case "image": {
      const img = `<img src="${b.src || ""}" alt="${esc(b.alt || "")}" style="display:block;border:0;max-width:100%;width:${b.width || 100}%;height:auto;margin:${align === "center" ? "0 auto" : align === "right" ? "0 0 0 auto" : "0"}" />`;
      return pad(`<div style="text-align:${align}">${b.href ? `<a href="${b.href}" target="_blank">${img}</a>` : img}</div>`);
    }
    case "button": {
      const bg = b.bg || theme;
      return pad(`<div style="text-align:${align}"><a href="${b.href || "#"}" target="_blank" style="display:inline-block;background:${bg};color:${b.color || "#ffffff"};font-family:${HF};font-weight:700;font-size:15px;text-decoration:none;padding:13px 26px;border-radius:999px">${esc(b.label || "Button")}</a></div>`);
    }
    case "buttons2":
      return pad(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td width="50%" style="padding:6px 8px;text-align:center"><a href="${b.leftHref || "#"}" target="_blank" style="display:inline-block;background:${b.leftBg || theme};color:#fff;font-family:${HF};font-weight:700;font-size:14px;text-decoration:none;padding:12px 20px;border-radius:999px">${esc(b.leftLabel || "Option 1")}</a></td>
        <td width="50%" style="padding:6px 8px;text-align:center"><a href="${b.rightHref || "#"}" target="_blank" style="display:inline-block;background:${b.rightBg || "#F06C22"};color:#fff;font-family:${HF};font-weight:700;font-size:14px;text-decoration:none;padding:12px 20px;border-radius:999px">${esc(b.rightLabel || "Option 2")}</a></td>
      </tr></table>`);
    case "divider":
      return pad(`<div style="border-top:1px solid ${b.color || "#e6e9ef"}"></div>`);
    case "spacer":
      return `<div style="height:${b.height || 24}px;line-height:${b.height || 24}px;font-size:0">&nbsp;</div>`;
    case "html":
      return pad(b.html || "");
    case "video": {
      const poster = b.poster || b.src || "";
      const play = `<div style="position:relative;display:inline-block"><img src="${poster}" alt="${esc(b.alt || "Watch video")}" style="display:block;max-width:100%;width:${b.width || 100}%;height:auto;border-radius:8px" /><span style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:54px;height:54px;background:rgba(0,0,0,.6);border-radius:50%;color:#fff;font-size:22px;line-height:54px;text-align:center">&#9658;</span></div>`;
      return pad(`<div style="text-align:${align}"><a href="${b.href || "#"}" target="_blank" style="text-decoration:none">${play}</a></div>`);
    }
    case "social": {
      const items = (b.socials || []).filter((s) => s.href);
      if (!items.length) return "";
      const chips = items.map((s) => {
        const key = (s.network || "").toLowerCase();
        const bg = SOCIAL_BG[key] || theme;
        const label = (s.network || "?").charAt(0).toUpperCase();
        return `<a href="${s.href}" target="_blank" style="display:inline-block;width:34px;height:34px;line-height:34px;text-align:center;background:${bg};color:#fff;border-radius:50%;font-family:${BF};font-weight:700;font-size:14px;text-decoration:none;margin:0 4px">${label}</a>`;
      }).join("");
      return pad(`<div style="text-align:${align || "center"}">${chips}</div>`);
    }
    case "footer":
      return pad(`<div style="font-family:${BF};font-size:12px;line-height:1.6;color:#8a94a6;text-align:center">
        ${b.company ? `<div style="font-weight:700;color:#5b6472">${esc(b.company)}</div>` : ""}
        ${b.address ? `<div>${esc(b.address)}</div>` : ""}
        <div style="margin-top:6px">You are receiving this because you subscribed. <a href="{{unsubscribe}}" style="color:#8a94a6">Unsubscribe</a></div>
      </div>`);
    case "rss": {
      const items = (b.items || []).filter((i) => i.title);
      const list = items.map((i) => `<div style="padding:8px 0;border-bottom:1px solid #eef1f5"><a href="${i.href || "#"}" target="_blank" style="font-family:${HF};font-weight:700;font-size:15px;color:#1b2430;text-decoration:none">${esc(i.title)}</a>${i.desc ? `<div style="font-family:${BF};font-size:13px;color:#6b7280;margin-top:3px">${esc(i.desc)}</div>` : ""}</a></div>`).join("");
      return pad(`${b.text ? `<div style="font-family:${HF};font-weight:800;font-size:18px;color:#1b2430;margin-bottom:6px">${esc(b.text)}</div>` : ""}${list}`);
    }
    case "countdown":
      return pad(`<div style="text-align:center;background:${b.bg || "#0f1a2b"};color:#fff;border-radius:10px;padding:22px 16px">
        ${b.text ? `<div style="font-family:${HF};font-weight:700;font-size:14px;opacity:.85">${esc(b.text)}</div>` : ""}
        <div style="font-family:${HF};font-weight:800;font-size:26px;margin-top:6px">${esc(formatDeadline(b.date))}</div>
      </div>`);
    case "calendar": {
      const g = googleCalUrl(b.text || "Event", b.date, b.location);
      return pad(`<div style="text-align:${align || "center"};border:1px solid #e6e9ef;border-radius:10px;padding:16px">
        <div style="font-family:${HF};font-weight:800;font-size:17px;color:#1b2430">${esc(b.text || "Event")}</div>
        <div style="font-family:${BF};font-size:13px;color:#6b7280;margin:4px 0 12px">${esc(formatDeadline(b.date))}${b.location ? ` · ${esc(b.location)}` : ""}</div>
        <a href="${g}" target="_blank" style="display:inline-block;background:${theme};color:#fff;font-family:${HF};font-weight:700;font-size:13px;text-decoration:none;padding:10px 18px;border-radius:999px">Add to calendar</a>
      </div>`);
    }
    case "carousel": {
      const imgs = (b.images || []).filter((i) => i.src);
      const stacked = imgs.map((i) => `<div style="margin-bottom:8px">${i.href ? `<a href="${i.href}" target="_blank">` : ""}<img src="${i.src}" alt="${esc(i.alt || "")}" style="display:block;width:100%;height:auto;border-radius:8px" />${i.href ? "</a>" : ""}</div>`).join("");
      return pad(stacked);
    }
    default:
      return "";
  }
}

function formatDeadline(iso?: string): string {
  if (!iso) return "Date to be announced";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  return new Date(t).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function googleCalUrl(title: string, iso?: string, location?: string): string {
  const base = "https://calendar.google.com/calendar/render?action=TEMPLATE";
  const parts = [`text=${encodeURIComponent(title)}`];
  if (iso) {
    const t = Date.parse(iso);
    if (!Number.isNaN(t)) {
      const start = new Date(t), end = new Date(t + 60 * 60 * 1000);
      const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
      parts.push(`dates=${fmt(start)}/${fmt(end)}`);
    }
  }
  if (location) parts.push(`location=${encodeURIComponent(location)}`);
  return `${base}&${parts.join("&")}`;
}

/** Renders a single element to HTML (used by the WYSIWYG canvas). */
export function renderElementHtml(el: EmailElement, opts?: { theme?: string; headingFont?: string; bodyFont?: string }): string {
  return renderElement(el, {
    theme: opts?.theme || "#2554A5",
    headingFont: opts?.headingFont || DEFAULT_HEADING_FONT,
    bodyFont: opts?.bodyFont || DEFAULT_BODY_FONT,
  });
}

function renderRow(row: EmailRow, ctx: RenderCtx): string {
  const cols = row.columns.length ? row.columns : [{ id: "c", ratio: 1, elements: [] }];
  const total = cols.reduce((s, c) => s + (c.ratio || 1), 0);
  const gap = row.gap ?? 0;
  const tds = cols.map((c) => {
    const pct = Math.round(((c.ratio || 1) / total) * 100);
    const inner = c.elements.map((e) => renderElement(e, ctx)).join("") || `<div style="padding:8px 16px">&nbsp;</div>`;
    const cpad = gap ? `padding:0 ${Math.round(gap / 2)}px;` : "";
    return `<td class="col" width="${pct}%" valign="top" style="width:${pct}%;vertical-align:top;${cpad}">${inner}</td>`;
  }).join("");
  const bg = row.bg ? `background:${row.bg};` : "";
  const outerPad = (row.padY || row.padX) ? `padding:${row.padY ?? 0}px ${row.padX ?? 0}px;` : "";
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${tds}</tr></table>`;
  return (bg || outerPad) ? `<div style="${bg}${outerPad}">${table}</div>` : table;
}

/** Full, email-client-safe HTML document. Accepts rows (preferred) or legacy
    flat blocks. `direction` and `background` mirror the builder toolbar. */
export function renderEmailDocument(opts: {
  subject?: string;
  preheader?: string;
  rows?: EmailRow[];
  blocks?: EmailElement[];
  theme?: string;
  background?: string;
  direction?: "ltr" | "rtl";
  width?: number;
  headingFont?: string;
  bodyFont?: string;
}): string {
  const theme = opts.theme || "#2554A5";
  const bg = opts.background || "#f2f4f8";
  const dir = opts.direction || "ltr";
  const width = opts.width || 600;
  const ctx: RenderCtx = { theme, headingFont: opts.headingFont || DEFAULT_HEADING_FONT, bodyFont: opts.bodyFont || DEFAULT_BODY_FONT };
  const rows = normalizeRows(opts.rows, opts.blocks);
  const body = rows.map((r) => renderRow(r, ctx)).join("");
  const preheader = opts.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(opts.preheader)}</div>`
    : "";
  return `<!DOCTYPE html><html dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(opts.subject || "")}</title>
<style>
@media only screen and (max-width:600px){
  .col{display:block!important;width:100%!important}
  .shell{width:100%!important}
}
</style></head>
<body style="margin:0;padding:0;background:${bg}">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="shell" width="${width}" cellpadding="0" cellspacing="0" style="width:${width}px;max-width:${width}px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td>
${body || `<div style="padding:48px 24px;text-align:center;color:#9aa4b2;font-family:Arial,Helvetica,sans-serif">Your email is empty. Add a structure and elements in the designer.</div>`}
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export function renderPlainText(rowsOrBlocks: EmailRow[] | EmailElement[] | undefined): string {
  if (!rowsOrBlocks || !rowsOrBlocks.length) return "";
  // Accept either rows or a flat block list.
  const isRows = (rowsOrBlocks as EmailRow[])[0] && "columns" in (rowsOrBlocks as EmailRow[])[0];
  const elements: EmailElement[] = isRows
    ? (rowsOrBlocks as EmailRow[]).flatMap((r) => r.columns.flatMap((c) => c.elements))
    : (rowsOrBlocks as EmailElement[]);
  return elements
    .map((b) => {
      if (b.type === "heading") return b.text || "";
      if (b.type === "text" || b.type === "html") return (b.html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (b.type === "button") return `${b.label || "Button"}: ${b.href || ""}`;
      if (b.type === "buttons2") return `${b.leftLabel || ""}: ${b.leftHref || ""}\n${b.rightLabel || ""}: ${b.rightHref || ""}`;
      if (b.type === "video") return `Watch: ${b.href || ""}`;
      if (b.type === "rss") return (b.items || []).map((i) => `${i.title}: ${i.href || ""}`).join("\n");
      return "";
    })
    .filter(Boolean)
    .join("\n\n");
}

/* ── Spam keyword check ── */
const SPAM_WORDS = [
  "free", "winner", "cash", "click here", "buy now", "act now", "limited time",
  "guarantee", "no cost", "risk free", "urgent", "congratulations", "100%",
  "cheap", "credit card", "earn money", "$$$", "double your", "extra income",
];
export function spamCheck(text: string): string[] {
  const hay = text.toLowerCase();
  return SPAM_WORDS.filter((w) => hay.includes(w));
}

export function utmSlug(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "campaign";
}
export function applyUtm(html: string, campaign: string): string {
  return html.replace(/href="(https?:\/\/[^"]+)"/gi, (_m, url: string) => {
    const sep = url.includes("?") ? "&" : "?";
    return `href="${url}${sep}utm_source=email&utm_medium=campaign&utm_campaign=${encodeURIComponent(utmSlug(campaign))}"`;
  });
}
export function injectTracking(html: string, base: string, campaignId: string, recipientHash: string): string {
  const withClicks = html.replace(/href="(https?:\/\/[^"]+)"/gi, (_m, url: string) => {
    const tracked = `${base}/api/track/click?c=${encodeURIComponent(campaignId)}&r=${encodeURIComponent(recipientHash)}&u=${encodeURIComponent(url)}`;
    return `href="${tracked}"`;
  });
  const pixel = `<img src="${base}/api/track/open?c=${encodeURIComponent(campaignId)}&r=${encodeURIComponent(recipientHash)}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0" />`;
  return withClicks.includes("</body>") ? withClicks.replace("</body>", `${pixel}</body>`) : withClicks + pixel;
}

/* ── Analytics helpers ── */
export function computeRates(events: { type: string; recipient: string }[], totalSent: number): { openRate: number; clickRate: number } {
  if (!totalSent) return { openRate: 0, clickRate: 0 };
  const opens = new Set<string>();
  const clicks = new Set<string>();
  for (const e of events) {
    if (e.type === "open") opens.add(e.recipient);
    if (e.type === "click") clicks.add(e.recipient);
  }
  return { openRate: opens.size / totalSent, clickRate: clicks.size / totalSent };
}
export function fmtDateTime(iso?: string): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  const date = d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${date} ${time}`;
}
export function hashRecipient(email: string): string {
  let h = 0;
  const s = email.toLowerCase();
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
