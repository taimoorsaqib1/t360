"use client";

import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { listPosts, type BlogPost } from "@/lib/db";
import { lead, wrap } from "@/lib/section-styles";
import { ARTICLE_CSS, excerptFromHtml, jsonLdString } from "@/lib/blog-helpers";
import { BlogSubscribeBox } from "@/components/blog/BlogSubscribeBox";

export function BlogPostView({ slug }: { slug: string }) {
  const params = useSearchParams();
  const preview = params.get("preview") === "true";
  // undefined = loading, null = not found
  const [post, setPost] = React.useState<BlogPost | null | undefined>(undefined);

  React.useEffect(() => {
    listPosts()
      .then((items) => {
        const isLive = (p: BlogPost) => (p.status ? p.status === "published" : p.published);
        const found = items.find((p) => p.slug === slug && (preview || isLive(p)));
        setPost(found ?? null);
      })
      .catch(() => setPost(null));
  }, [slug, preview]);

  if (post === undefined) {
    return (
      <section style={{ background: "#fff", padding: "80px 0", textAlign: "center" }}>
        <p style={{ ...lead }}>Loading…</p>
      </section>
    );
  }

  if (post === null) {
    return (
      <section style={{ background: "#fff", padding: "80px 0", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 640 }}>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 32, color: "var(--gray-900)", margin: "0 0 12px" }}>
            Post not found
          </h1>
          <p style={{ ...lead, marginBottom: 24 }}>This post may have been unpublished or moved.</p>
          <Link href="/blog" style={{ color: "var(--t360-orange)", fontFamily: "var(--font-display)", fontWeight: 700 }}>
            ← Back to the blog
          </Link>
        </div>
      </section>
    );
  }

  const isDraft = post.status ? post.status !== "published" : !post.published;
  const faqs = (post.faqItems ?? []).filter((f) => f.question.trim() && f.answer.trim());

  return (
    <article style={{ background: "#fff", padding: "0 0 80px" }}>
      <style>{ARTICLE_CSS}</style>
      {/* JSON-LD for BlogPosting (+ FAQPage). Google reads this anywhere in the DOM. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(post) }} />

      {preview && isDraft && (
        <div style={{ background: "var(--t360-orange)", color: "#fff", textAlign: "center", padding: "8px 0", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13 }}>
          Draft preview — not visible to the public
        </div>
      )}

      {post.featuredImage && (
        <div style={{ width: "100%", maxHeight: 420, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.featuredImage} alt={post.featuredImageAlt ?? ""} style={{ width: "100%", maxHeight: 420, objectFit: "cover", display: "block" }} />
        </div>
      )}

      {/* Two-column: article (left) + sticky subscribe box (right). Wraps on narrow screens. */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 44, alignItems: "flex-start", maxWidth: 1200, margin: "0 auto", padding: "48px 32px 0" }}>
        <div style={{ flex: "1 1 560px", minWidth: 0 }}>
        <Link href="/blog" style={{ color: "var(--t360-orange)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14 }}>
          ← Back to the blog
        </Link>

        {post.category && (
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--t360-teal)", margin: "20px 0 8px" }}>
            {post.category}
          </p>
        )}

        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: 40,
            lineHeight: 1.15,
            color: "var(--gray-900)",
            letterSpacing: "-.02em",
            margin: post.category ? "0 0 12px" : "20px 0 12px",
          }}
        >
          {post.title}
        </h1>

        <div style={{ display: "flex", gap: 14, alignItems: "center", fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--text-muted)", margin: "0 0 32px" }}>
          {post.author && <span style={{ color: "var(--t360-blue)", fontWeight: 600 }}>By {post.author}</span>}
          {post.publishedAt && <span>{new Date(post.publishedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</span>}
          {post.readingTime ? <span>{post.readingTime} min read</span> : null}
        </div>

        {/* Rich content */}
        <div className="t360-article" dangerouslySetInnerHTML={{ __html: post.content || `<p>${excerptFromHtml(post.excerpt || "")}</p>` }} />

        {/* FAQ */}
        {faqs.length > 0 && (
          <section style={{ marginTop: 48 }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, color: "var(--gray-900)", margin: "0 0 20px" }}>
              Frequently Asked Questions
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {faqs.map((f, i) => (
                <FaqRow key={i} q={f.question} a={f.answer} />
              ))}
            </div>
          </section>
        )}

        {post.tags && post.tags.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 40 }}>
            {post.tags.map((t) => (
              <span key={t} style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 12.5, color: "var(--t360-blue)", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: "var(--radius-pill)", padding: "4px 12px" }}>
                #{t}
              </span>
            ))}
          </div>
        )}
        </div>

        {/* Right rail */}
        <div style={{ flex: "1 1 300px", maxWidth: 340, width: "100%" }}>
          <BlogSubscribeBox />
        </div>
      </div>
    </article>
  );
}

function FaqRow({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div style={{ border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", overflow: "hidden" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "16px 20px",
          background: open ? "var(--gray-50)" : "#fff",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 16,
          color: "var(--gray-900)",
        }}
      >
        {q}
        <i className={`fa-solid fa-chevron-${open ? "up" : "down"}`} style={{ fontSize: 13, color: "var(--t360-orange)" }} />
      </button>
      {open && (
        <p style={{ fontFamily: "var(--font-body)", fontSize: 15.5, lineHeight: 1.7, color: "var(--text-body)", margin: 0, padding: "0 20px 18px", whiteSpace: "pre-wrap" }}>
          {a}
        </p>
      )}
    </div>
  );
}
