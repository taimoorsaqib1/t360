/* Pure helpers for the blog editor + public rendering: text extraction,
   reading time, excerpt, and JSON-LD generation. No React, no Firestore. */
import type { BlogPost, FaqItem } from "./db";

export const SITE_URL = "https://t360nbeyond.com";

/* The blog categories every post can belong to (shown grouped on the public
   blog and in the dashboard). */
export const BLOG_CATEGORIES = [
  "News",
  "Guides",
  "Industry",
  "Certification",
  "Interpreting",
  "Translation",
] as const;

const UNCATEGORIZED = "Uncategorized";

/** Groups posts by category, ordered by BLOG_CATEGORIES (unknowns next,
    Uncategorized last). Empty categories are omitted. */
export function groupByCategory<T extends { category?: string }>(posts: T[]): { category: string; posts: T[] }[] {
  const map = new Map<string, T[]>();
  for (const p of posts) {
    const key = (p.category && p.category.trim()) || UNCATEGORIZED;
    const arr = map.get(key);
    if (arr) arr.push(p);
    else map.set(key, [p]);
  }
  const rank = (c: string) => {
    const i = (BLOG_CATEGORIES as readonly string[]).indexOf(c);
    if (i >= 0) return i;
    return c === UNCATEGORIZED ? 999 : 500;
  };
  return Array.from(map.keys())
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((category) => ({ category, posts: map.get(category)! }));
}

/** Strips HTML tags to plain text (browser-safe; falls back to regex on server). */
export function stripHtml(html: string): string {
  if (!html) return "";
  if (typeof document !== "undefined") {
    const el = document.createElement("div");
    el.innerHTML = html;
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function countWords(html: string): number {
  const text = stripHtml(html);
  return text ? text.split(/\s+/).length : 0;
}

/** Reading time in minutes at ~200 wpm, minimum 1. */
export function readingTime(html: string): number {
  return Math.max(1, Math.ceil(countWords(html) / 200));
}

/** First `max` characters of plain text from the content, trimmed at a word. */
export function excerptFromHtml(html: string, max = 160): string {
  const text = stripHtml(html);
  if (text.length <= max) return text;
  return text.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

export function canonicalFor(slug: string): string {
  return `${SITE_URL}/blog/${slug}`;
}

/** Counter colour for SEO fields: green in range, amber under, red over. */
export function countTone(len: number, min: number, max: number): string {
  if (len === 0) return "var(--text-muted)";
  if (len > max) return "var(--error)";
  if (len < min) return "var(--t360-orange)";
  return "var(--t360-teal)";
}

/* ── JSON-LD ────────────────────────────────────────────────────── */

interface JsonLdNode {
  "@type": string;
  [k: string]: unknown;
}

/** Builds the @graph JSON-LD: BlogPosting always, FAQPage only if FAQs exist. */
export function buildJsonLd(post: Partial<BlogPost>): Record<string, unknown> {
  const graph: JsonLdNode[] = [];

  const description = post.metaDescription || post.excerpt || "";
  const url = post.canonicalUrl || (post.slug ? canonicalFor(post.slug) : SITE_URL);

  const blogPosting: JsonLdNode = {
    "@type": "BlogPosting",
    headline: post.title || "",
    description,
    author: { "@type": "Person", name: post.author || "T360nBeyond" },
    url,
  };
  if (post.featuredImage) blogPosting.image = post.featuredImage;
  if (post.publishedAt) blogPosting.datePublished = post.publishedAt;
  if (post.updatedAt) blogPosting.dateModified = post.updatedAt;
  graph.push(blogPosting);

  const faqs = (post.faqItems ?? []).filter((f) => f.question.trim() && f.answer.trim());
  if (faqs.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs.map((f: FaqItem) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

/** Serialised JSON-LD safe for embedding in a <script> tag. */
export function jsonLdString(post: Partial<BlogPost>): string {
  return JSON.stringify(buildJsonLd(post)).replace(/</g, "\\u003c");
}

/* ── Shared article styling ─────────────────────────────────────── */
/* Applied to both the editor surface and the public article via .t360-article
   so what you write is what readers see. */
export const ARTICLE_CSS = `
.t360-article { font-family: var(--font-body); font-size: 17px; line-height: 1.8; color: var(--text-body); }
.t360-article > :first-child { margin-top: 0; }
.t360-article h2 { font-family: var(--font-display); font-weight: 800; font-size: 28px; line-height: 1.25; color: var(--gray-900); margin: 36px 0 14px; letter-spacing: -.01em; }
.t360-article h3 { font-family: var(--font-display); font-weight: 700; font-size: 22px; line-height: 1.3; color: var(--gray-900); margin: 30px 0 12px; }
.t360-article h4 { font-family: var(--font-display); font-weight: 700; font-size: 18px; color: var(--gray-900); margin: 24px 0 10px; }
.t360-article p { margin: 0 0 18px; }
.t360-article a { color: var(--t360-orange); text-decoration: underline; }
.t360-article ul, .t360-article ol { margin: 0 0 18px; padding-left: 26px; }
.t360-article li { margin: 0 0 8px; }
.t360-article img { max-width: 100%; height: auto; border-radius: var(--radius-md); margin: 12px 0; }
.t360-article blockquote { margin: 22px 0; padding: 14px 22px; border-left: 4px solid var(--t360-orange); background: var(--gray-50); border-radius: 0 var(--radius-md) var(--radius-md) 0; font-style: italic; color: var(--gray-700); }
.t360-article pre { background: var(--gray-900, #0D2A5E); color: #f4f6fb; padding: 16px 18px; border-radius: var(--radius-md); overflow-x: auto; font-family: var(--font-mono, ui-monospace, monospace); font-size: 14px; line-height: 1.6; margin: 0 0 18px; }
.t360-article code { font-family: var(--font-mono, ui-monospace, monospace); font-size: .92em; }
.t360-article hr { border: none; border-top: 2px solid var(--t360-orange); margin: 32px 0; }
.t360-article .callout { display: flex; gap: 12px; padding: 16px 18px; border-radius: var(--radius-md); margin: 0 0 18px; font-size: 15.5px; line-height: 1.6; }
.t360-article .callout-info { background: var(--blue-50, #EAF1FB); border: 1px solid var(--blue-100, #cfe0f7); color: var(--t360-blue); }
.t360-article .callout-tip { background: #E8F8F5; border: 1px solid #bdeee6; color: #0E8C7E; }
.t360-article .callout-warning { background: #FEF4E9; border: 1px solid #fbdcb6; color: #B5651D; }
.t360-article .video-embed { position: relative; width: 100%; aspect-ratio: 16 / 9; margin: 0 0 18px; border-radius: var(--radius-md); overflow: hidden; }
.t360-article .video-embed iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
`;
