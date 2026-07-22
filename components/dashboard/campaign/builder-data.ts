import type { EmailElement, EmailColumn, EmailRow, BlockType } from "@/lib/email-render";

/* Unique-id helper (Date.now avoided for SSR safety). */
let seq = 0;
export function uid(prefix = "x"): string {
  return `${prefix}${++seq}${Math.round(performance.now())}`;
}

/* Email-safe font stacks (plus brand webfonts that degrade gracefully). */
export const EMAIL_FONTS: { label: string; value: string }[] = [
  { label: "Default (Arial)", value: "" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Helvetica", value: "Helvetica, Arial, sans-serif" },
  { label: "Georgia", value: "Georgia, 'Times New Roman', serif" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Tahoma", value: "Tahoma, Geneva, sans-serif" },
  { label: "Trebuchet MS", value: "'Trebuchet MS', Helvetica, sans-serif" },
  { label: "Courier New", value: "'Courier New', Courier, monospace" },
  { label: "Montserrat (brand)", value: "'Montserrat', 'Trebuchet MS', Arial, sans-serif" },
  { label: "Open Sans (brand)", value: "'Open Sans', 'Segoe UI', Arial, sans-serif" },
];

/* ── Element palette (Elements tab) ── */
export const ELEMENTS: { type: BlockType; label: string; icon: string }[] = [
  { type: "text", label: "Text", icon: "fa-solid fa-font" },
  { type: "image", label: "Image", icon: "fa-solid fa-image" },
  { type: "button", label: "Button", icon: "fa-solid fa-hand-pointer" },
  { type: "spacer", label: "Spacer", icon: "fa-solid fa-arrows-up-down" },
  { type: "divider", label: "Divider", icon: "fa-solid fa-minus" },
  { type: "video", label: "Video", icon: "fa-solid fa-play" },
  { type: "footer", label: "Footer", icon: "fa-solid fa-shoe-prints" },
  { type: "social", label: "Social", icon: "fa-solid fa-share-nodes" },
  { type: "html", label: "HTML Code", icon: "fa-solid fa-code" },
  { type: "rss", label: "RSS", icon: "fa-solid fa-rss" },
  { type: "countdown", label: "Countdown", icon: "fa-solid fa-stopwatch" },
  { type: "calendar", label: "Calendar", icon: "fa-solid fa-calendar-day" },
  { type: "carousel", label: "Carousel", icon: "fa-solid fa-images" },
  { type: "heading", label: "Heading", icon: "fa-solid fa-heading" },
];

export function makeElement(type: BlockType): EmailElement {
  const base: EmailElement = { id: uid("e"), type, align: "left" };
  switch (type) {
    case "heading": return { ...base, text: "Your heading here", level: 2, align: "center", color: "#1b2430" };
    case "text": return { ...base, html: "<p>Write your message here. Use [#FIRSTNAME#] to personalize.</p>" };
    case "image": return { ...base, src: "", alt: "", width: 100, align: "center" };
    case "button": return { ...base, label: "Visit Our Website", href: "https://", align: "center" };
    case "buttons2": return { ...base, leftLabel: "Request Translator", leftHref: "https://", rightLabel: "Request Interpreter", rightHref: "https://" };
    case "divider": return { ...base, color: "#e6e9ef" };
    case "spacer": return { ...base, height: 24 };
    case "html": return { ...base, html: "<!-- paste HTML here -->" };
    case "video": return { ...base, href: "https://", poster: "", width: 100, align: "center" };
    case "social": return { ...base, align: "center", socials: [{ network: "Facebook", href: "https://" }, { network: "Instagram", href: "https://" }, { network: "LinkedIn", href: "https://" }] };
    case "footer": return { ...base, company: "T360nBeyond", address: "Denver, Colorado" };
    case "rss": return { ...base, text: "Latest posts", items: [{ title: "First article", href: "https://" }, { title: "Second article", href: "https://" }] };
    case "countdown": return { ...base, text: "Offer ends", date: "", bg: "#0f1a2b" };
    case "calendar": return { ...base, text: "Event name", date: "", location: "", align: "center" };
    case "carousel": return { ...base, images: [{ src: "", href: "" }] };
    default: return base;
  }
}

/* ── Structures (Structure tab) ── */
export interface StructureDef { key: string; label: string; sub?: string; ratios: number[] }
export const STRUCTURES: StructureDef[] = [
  { key: "1", label: "1", ratios: [1] },
  { key: "2", label: "2", ratios: [1, 1] },
  { key: "3", label: "3", ratios: [1, 1, 1] },
  { key: "4", label: "4", ratios: [1, 1, 1, 1] },
  { key: "13-23", label: "2", sub: "1/3 - 2/3", ratios: [1, 2] },
  { key: "23-13", label: "2", sub: "2/3 - 1/3", ratios: [2, 1] },
  { key: "14-14-12", label: "3", sub: "1/4 - 1/4 - 1/2", ratios: [1, 1, 2] },
  { key: "12-14-14", label: "3", sub: "1/2 - 1/4 - 1/4", ratios: [2, 1, 1] },
  { key: "14-12-14", label: "3", sub: "1/4 - 1/2 - 1/4", ratios: [1, 2, 1] },
];

export function makeRow(ratios: number[]): EmailRow {
  const columns: EmailColumn[] = ratios.map((r) => ({ id: uid("c"), ratio: r, elements: [] }));
  return { id: uid("r"), columns };
}

/* ── Predesigned sections (Sections tab) ── */
function col(ratio: number, elements: EmailElement[]): EmailColumn {
  return { id: uid("c"), ratio, elements };
}
function row(columns: EmailColumn[], bg?: string): EmailRow {
  return { id: uid("r"), columns, bg };
}
function el(type: BlockType, props: Partial<EmailElement>): EmailElement {
  return { ...makeElement(type), ...props, id: uid("e") };
}

export interface SectionDef { name: string; build: () => EmailRow[] }
export interface SectionCategory { category: string; sections: SectionDef[] }

export const SECTION_CATEGORIES: SectionCategory[] = [
  {
    category: "Headers",
    sections: [
      { name: "Logo + tagline", build: () => [row([col(1, [el("image", { src: "", alt: "Logo", width: 40, align: "center" }), el("text", { html: "<p style='text-align:center;color:#6b7280'>Interpreter & Translator Training</p>", align: "center" })])], "#ffffff")] },
      { name: "Logo + menu", build: () => [row([col(2, [el("heading", { text: "T360nBeyond", level: 3, align: "left" })]), col(1, [el("text", { html: "<p style='text-align:right'>Courses · Blog</p>", align: "right" })])])] },
    ],
  },
  {
    category: "Heros",
    sections: [
      { name: "Title + button", build: () => [row([col(1, [el("heading", { text: "Welcome to our newsletter", level: 1, align: "center" }), el("text", { html: "<p style='text-align:center'>Everything you need this month, in one place.</p>", align: "center" }), el("button", { label: "Read more", align: "center" })])])] },
      { name: "Image + text", build: () => [row([col(1, [el("image", { src: "", width: 100, align: "center" })]), col(1, [el("heading", { text: "Big announcement", level: 2 }), el("text", { html: "<p>Share the details of your news here.</p>" }), el("button", { label: "Learn more" })])])] },
    ],
  },
  {
    category: "Features",
    sections: [
      { name: "3 features", build: () => [row([col(1, [el("heading", { text: "Feature one", level: 3, align: "center" }), el("text", { html: "<p style='text-align:center'>Short description.</p>", align: "center" })]), col(1, [el("heading", { text: "Feature two", level: 3, align: "center" }), el("text", { html: "<p style='text-align:center'>Short description.</p>", align: "center" })]), col(1, [el("heading", { text: "Feature three", level: 3, align: "center" }), el("text", { html: "<p style='text-align:center'>Short description.</p>", align: "center" })])])] },
    ],
  },
  {
    category: "Team",
    sections: [
      { name: "2 people", build: () => [row([col(1, [el("image", { src: "", width: 70, align: "center" }), el("heading", { text: "Name", level: 3, align: "center" }), el("text", { html: "<p style='text-align:center;color:#6b7280'>Role</p>", align: "center" })]), col(1, [el("image", { src: "", width: 70, align: "center" }), el("heading", { text: "Name", level: 3, align: "center" }), el("text", { html: "<p style='text-align:center;color:#6b7280'>Role</p>", align: "center" })])])] },
    ],
  },
  {
    category: "Testimonials",
    sections: [
      { name: "Quote", build: () => [row([col(1, [el("text", { html: "<p style='text-align:center;font-size:18px;font-style:italic'>“This training changed how I work.”</p>", align: "center" }), el("text", { html: "<p style='text-align:center;color:#6b7280'>— Happy client</p>", align: "center" })])], "#f6f8fc")] },
    ],
  },
  {
    category: "Blog Feed",
    sections: [
      { name: "Latest posts", build: () => [row([col(1, [el("rss", { text: "From the blog", items: [{ title: "Article title one", href: "https://" }, { title: "Article title two", href: "https://" }, { title: "Article title three", href: "https://" }] })])])] },
    ],
  },
  {
    category: "Footers",
    sections: [
      { name: "Social + address", build: () => [row([col(1, [el("social", { align: "center" }), el("footer", { company: "T360nBeyond", address: "Denver, Colorado" })])], "#f6f8fc")] },
    ],
  },
  {
    category: "Other",
    sections: [
      { name: "Two buttons", build: () => [row([col(1, [el("buttons2", {})])])] },
      { name: "Countdown", build: () => [row([col(1, [el("countdown", { text: "Registration closes in" })])])] },
    ],
  },
];
