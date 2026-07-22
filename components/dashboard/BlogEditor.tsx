"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/core/Button";
import { Input } from "@/components/forms/Input";
import { Select } from "@/components/forms/Select";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { FaqEditor } from "@/components/editor/FaqEditor";
import { ImageUploadButton } from "@/components/editor/ImageUploadButton";
import { useAuth } from "@/lib/auth-context";
import {
  getPost,
  createPost,
  updatePost,
  ensureUniqueSlug,
  slugify,
  type BlogPost,
  type FaqItem,
} from "@/lib/db";
import {
  buildJsonLd,
  canonicalFor,
  countTone,
  countWords,
  excerptFromHtml,
  readingTime,
  BLOG_CATEGORIES,
} from "@/lib/blog-helpers";

type Status = "draft" | "published";

interface State {
  title: string;
  slug: string;
  slugTouched: boolean;
  content: string;
  excerpt: string;
  author: string;
  featuredImage: string;
  featuredImageAlt: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  tags: string;
  category: string;
  faqItems: FaqItem[];
  status: Status;
  publishedAt?: string;
}

const BLANK: State = {
  title: "",
  slug: "",
  slugTouched: false,
  content: "",
  excerpt: "",
  author: "",
  featuredImage: "",
  featuredImageAlt: "",
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
  tags: "",
  category: "",
  faqItems: [],
  status: "draft",
};

const CATEGORIES = ["", ...BLOG_CATEGORIES];

export function BlogEditor({ postId }: { postId?: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [id, setId] = React.useState<string | undefined>(postId);
  const [s, setS] = React.useState<State>(BLANK);
  const [loading, setLoading] = React.useState(Boolean(postId));
  const [saving, setSaving] = React.useState(false);
  const [savedAt, setSavedAt] = React.useState<string>("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [toast, setToast] = React.useState<{ kind: "ok" | "err"; msg: string } | null>(null);

  const set = <K extends keyof State>(key: K, val: State[K]) =>
    setS((p) => ({ ...p, [key]: val }));

  /* ── Load existing post ──────────────────────────────────────── */
  React.useEffect(() => {
    if (!postId) return;
    let active = true;
    getPost(postId)
      .then((p) => {
        if (!active) return;
        if (p) {
          setS({
            title: p.title ?? "",
            slug: p.slug ?? "",
            slugTouched: true,
            content: p.content ?? "",
            excerpt: p.excerpt ?? "",
            author: p.author ?? "",
            featuredImage: p.featuredImage ?? "",
            featuredImageAlt: p.featuredImageAlt ?? "",
            metaTitle: p.metaTitle ?? "",
            metaDescription: p.metaDescription ?? "",
            canonicalUrl: p.canonicalUrl ?? "",
            tags: (p.tags ?? []).join(", "),
            category: p.category ?? "",
            faqItems: p.faqItems ?? [],
            status: (p.status as Status) ?? (p.published ? "published" : "draft"),
            publishedAt: p.publishedAt,
          });
        }
        setLoading(false);
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [postId]);

  // Default author to the signed-in user once known (new posts only).
  React.useEffect(() => {
    if (!postId && user?.email && !s.author) set("author", user.email.split("@")[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, postId]);

  // Auto-slug from title until the user edits the slug directly.
  React.useEffect(() => {
    if (!s.slugTouched) set("slug", slugify(s.title));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.title]);

  const words = countWords(s.content);
  const mins = readingTime(s.content);

  /* ── Build the Firestore payload ─────────────────────────────── */
  const buildPayload = (status: Status): Omit<BlogPost, "id"> => {
    const nowIso = new Date().toISOString();
    const tags = s.tags.split(",").map((t) => t.trim()).filter(Boolean);
    const publishedAt = status === "published" ? s.publishedAt || nowIso : s.publishedAt;
    return {
      title: s.title.trim(),
      slug: s.slug || slugify(s.title),
      content: s.content,
      excerpt: s.excerpt.trim() || excerptFromHtml(s.content),
      author: s.author.trim() || undefined,
      published: status === "published",
      status,
      featuredImage: s.featuredImage.trim() || undefined,
      featuredImageAlt: s.featuredImageAlt.trim() || undefined,
      metaTitle: s.metaTitle.trim() || undefined,
      metaDescription: s.metaDescription.trim() || undefined,
      canonicalUrl: s.canonicalUrl.trim() || undefined,
      tags: tags.length ? tags : undefined,
      category: s.category || undefined,
      faqItems: s.faqItems.filter((f) => f.question.trim() && f.answer.trim()),
      readingTime: mins,
      wordCount: words,
      publishedAt,
      updatedAt: nowIso,
    };
  };

  /* ── Save / publish ──────────────────────────────────────────── */
  const persist = async (status: Status, silent = false): Promise<boolean> => {
    setSaving(true);
    try {
      const payload = buildPayload(status);
      // Keep slug unique across posts.
      payload.slug = await ensureUniqueSlug(payload.slug, id);
      if (payload.slug !== s.slug) set("slug", payload.slug);
      if (id) {
        await updatePost(id, payload);
      } else {
        const newId = await createPost(payload);
        setId(newId);
        // Move to the edit route so refreshes keep the post.
        window.history.replaceState(null, "", `/dashboard/blog/${newId}/edit`);
      }
      set("status", status);
      if (status === "published") set("publishedAt", payload.publishedAt);
      setSavedAt(timeLabel());
      if (!silent) setToast({ kind: "ok", msg: status === "published" ? "Post published!" : "Draft saved" });
      return true;
    } catch (e) {
      setToast({ kind: "err", msg: e instanceof Error ? e.message : "Save failed." });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!s.title.trim()) next.title = "A title is required.";
    if (!(s.metaDescription.trim() || s.excerpt.trim())) next.metaDescription = "Add a meta description or excerpt.";
    if (s.featuredImage.trim() && !s.featuredImageAlt.trim()) next.featuredImageAlt = "Alt text is required when a featured image is set.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSaveDraft = () => persist("draft");
  const onPublish = async () => {
    if (!validate()) {
      setToast({ kind: "err", msg: "Fix the highlighted fields before publishing." });
      return;
    }
    await persist("published");
  };
  const onPreview = async () => {
    await persist(s.status, true);
    const slug = s.slug || slugify(s.title);
    window.open(`/blog/${slug}?preview=true`, "_blank", "noopener,noreferrer");
  };

  /* ── Auto-save (debounced, existing posts only) ──────────────── */
  const snapshot = JSON.stringify(s);
  React.useEffect(() => {
    if (!id || loading) return;
    const t = setTimeout(() => { void persist(s.status, true); }, 30000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot]);

  /* ── Keyboard shortcuts ──────────────────────────────────────── */
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && !e.shiftKey) {
        e.preventDefault();
        void onSaveDraft();
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        void onPublish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, id]);

  // Auto-dismiss toast.
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const jsonLd = JSON.stringify(buildJsonLd({ ...buildPayloadPreview(s, mins, words) }), null, 2);

  if (loading) {
    return <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)", padding: 40 }}>Loading post…</p>;
  }

  const canonical = s.canonicalUrl || canonicalFor(s.slug || "your-post");

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* ── Sticky toolbar ─────────────────────────────────────── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          background: "rgba(255,255,255,.92)",
          backdropFilter: "blur(8px)",
          borderBottom: "1px solid var(--border-subtle)",
          margin: "0 0 24px",
          padding: "12px 0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Button variant="ghost" size="sm" type="button" onClick={() => router.push("/dashboard/blog")} iconLeft={<i className="fa-solid fa-arrow-left" />}>
            Back to posts
          </Button>
          <StatusBadge status={s.status} />
          <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>
            {saving ? "Saving…" : savedAt ? `Saved ${savedAt}` : "Not saved yet"}
          </span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="secondary" size="sm" type="button" onClick={onSaveDraft} disabled={saving}>
            Save draft
          </Button>
          <Button variant="ghost" size="sm" type="button" onClick={onPreview} disabled={saving}>
            Preview
          </Button>
          <Button variant="accent" size="sm" type="button" onClick={onPublish} disabled={saving}>
            {s.status === "published" ? "Update" : "Publish"}
          </Button>
        </div>
      </div>

      {/* ── Two-column body ────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 360px", gap: 28, alignItems: "start" }}>
        {/* MAIN */}
        <div style={{ display: "flex", flexDirection: "column", gap: 22, minWidth: 0 }}>
          {/* Title + slug */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input
              value={s.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Post title"
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 34,
                color: "var(--gray-900)",
                border: "none",
                outline: "none",
                background: "transparent",
                width: "100%",
                letterSpacing: "-.02em",
              }}
            />
            {errors.title && <FieldError>{errors.title}</FieldError>}
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)" }}>
              <span>/blog/</span>
              <input
                value={s.slug}
                onChange={(e) => { set("slug", slugify(e.target.value)); set("slugTouched", true); }}
                placeholder="post-slug"
                style={{
                  fontFamily: "var(--font-mono, monospace)",
                  fontSize: 13.5,
                  color: "var(--t360-blue)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-sm)",
                  padding: "4px 8px",
                  outline: "none",
                  flex: 1,
                  background: "#fff",
                }}
              />
            </div>
          </div>

          {/* Featured image */}
          <Card title="Featured image">
            {s.featuredImage ? (
              <div style={{ position: "relative", marginBottom: 12 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.featuredImage} alt={s.featuredImageAlt} style={{ width: "100%", maxHeight: 260, objectFit: "cover", borderRadius: "var(--radius-md)", border: "1px solid var(--border-subtle)" }} />
                <button
                  type="button"
                  onClick={() => set("featuredImage", "")}
                  title="Remove image"
                  style={{ position: "absolute", top: 10, right: 10, width: 30, height: 30, borderRadius: "50%", border: "none", background: "rgba(13,42,94,.78)", color: "#fff", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
            ) : (
              <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: "0 0 12px" }}>
                Upload from your computer, or paste a public image URL. Used as the Open Graph + Twitter card image.
              </p>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <ImageUploadButton
                label={s.featuredImage ? "Replace image" : "Upload image"}
                onPicked={(url) => set("featuredImage", url)}
                onError={(msg) => setToast({ kind: "err", msg })}
              />
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>or paste a URL below</span>
            </div>
            <Input
              label="Image URL"
              placeholder="https://… banner image"
              value={s.featuredImage.startsWith("data:") ? "" : s.featuredImage}
              onChange={(e) => set("featuredImage", e.target.value)}
              helper={s.featuredImage.startsWith("data:") ? "An uploaded image is set." : undefined}
            />
            <div style={{ height: 12 }} />
            <Input
              label="Alt text"
              placeholder="Describe the image (required to publish with an image)"
              value={s.featuredImageAlt}
              onChange={(e) => set("featuredImageAlt", e.target.value)}
              error={errors.featuredImageAlt}
            />
          </Card>

          {/* Rich editor — toolbar sticks below the page's sticky header bar. */}
          <RichTextEditor value={s.content} onChange={(html) => set("content", html)} stickyOffset={62} />
          <div style={{ display: "flex", gap: 16, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>
            <span>{words} words</span>
            <span>{mins} min read</span>
          </div>

          {/* FAQ */}
          <Card title="FAQ section" hint="Generates FAQ rich results (FAQPage schema) on Google.">
            <FaqEditor items={s.faqItems} onChange={(items) => set("faqItems", items)} />
          </Card>

          {/* Meta footer */}
          <Card title="Article details">
            <div style={{ display: "grid", gap: 14 }}>
              <Input label="Tags (comma separated)" placeholder="legal, certification, exam prep" value={s.tags} onChange={(e) => set("tags", e.target.value)} />
              <Select label="Category" options={CATEGORIES.map((c) => ({ value: c, label: c || "— None —" }))} value={s.category} onChange={(e) => set("category", e.target.value)} />
              <Input label="Author" placeholder="Author name" value={s.author} onChange={(e) => set("author", e.target.value)} />
            </div>
          </Card>
        </div>

        {/* SIDEBAR */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Panel id="seo" title="SEO">
            <Counter label="SEO title" value={s.metaTitle} min={50} max={60} />
            <Input placeholder={s.title || "Search engine title"} value={s.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} />
            <div style={{ height: 14 }} />
            <Counter label="Meta description" value={s.metaDescription} min={140} max={160} />
            <textarea
              placeholder={s.excerpt || "Description shown in search results"}
              value={s.metaDescription}
              onChange={(e) => set("metaDescription", e.target.value)}
              rows={3}
              style={taStyle}
            />
            {errors.metaDescription && <FieldError>{errors.metaDescription}</FieldError>}

            {/* SERP preview */}
            <div style={{ marginTop: 16, padding: 14, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", background: "#fff" }}>
              <p style={{ margin: 0, fontSize: 12, color: "#5f6368", fontFamily: "arial, sans-serif" }}>{canonical.replace(/^https?:\/\//, "")}</p>
              <p style={{ margin: "2px 0 3px", fontSize: 18, color: "#1a0dab", fontFamily: "arial, sans-serif", lineHeight: 1.3 }}>
                {s.metaTitle || s.title || "Your post title"}
              </p>
              <p style={{ margin: 0, fontSize: 13, color: "#4d5156", fontFamily: "arial, sans-serif", lineHeight: 1.5 }}>
                {s.metaDescription || s.excerpt || excerptFromHtml(s.content) || "Your meta description preview appears here."}
              </p>
            </div>
            <div style={{ height: 14 }} />
            <Input label="Canonical URL" value={s.canonicalUrl} placeholder={canonicalFor(s.slug || "your-post")} onChange={(e) => set("canonicalUrl", e.target.value)} />
          </Panel>

          <Panel id="excerpt" title="Excerpt">
            <Counter label="Excerpt" value={s.excerpt} min={0} max={160} />
            <textarea
              placeholder="Short summary for blog cards and search."
              value={s.excerpt}
              onChange={(e) => set("excerpt", e.target.value)}
              rows={4}
              style={taStyle}
            />
            <div style={{ marginTop: 10 }}>
              <Button variant="secondary" size="sm" type="button" onClick={() => set("excerpt", excerptFromHtml(s.content))}>
                Auto-fill from content
              </Button>
            </div>
          </Panel>

          <Panel id="schema" title="Schema preview">
            <pre style={{ margin: 0, padding: 12, background: "var(--gray-50)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)", fontSize: 11.5, lineHeight: 1.5, overflowX: "auto", maxHeight: 240, color: "var(--gray-700)" }}>
              {jsonLd}
            </pre>
            <div style={{ marginTop: 10 }}>
              <Button variant="ghost" size="sm" type="button" onClick={() => { void navigator.clipboard?.writeText(jsonLd); setToast({ kind: "ok", msg: "JSON-LD copied" }); }}>
                Copy JSON-LD
              </Button>
            </div>
          </Panel>

          <Panel id="publish" title="Publish settings">
            <Select
              label="Status"
              options={[{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }]}
              value={s.status}
              onChange={(e) => set("status", e.target.value as Status)}
            />
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "12px 0 0" }}>
              {s.publishedAt ? `First published ${new Date(s.publishedAt).toLocaleDateString()}` : "Not published yet."}
            </p>
            <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
              <Button variant="primary" size="sm" type="button" onClick={onSaveDraft} disabled={saving} fullWidth>
                Save draft
              </Button>
              <Button variant="accent" size="sm" type="button" onClick={onPublish} disabled={saving} fullWidth>
                {s.status === "published" ? "Update" : "Publish"}
              </Button>
            </div>
          </Panel>
        </div>
      </div>

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 50,
            padding: "13px 20px",
            borderRadius: "var(--radius-md)",
            background: toast.kind === "ok" ? "var(--t360-blue)" : "var(--error)",
            color: "#fff",
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: 14,
            boxShadow: "var(--shadow-lg)",
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

/* ── Small local helpers ──────────────────────────────────────── */

function buildPayloadPreview(s: State, mins: number, words: number): Partial<BlogPost> {
  return {
    title: s.title,
    slug: s.slug,
    excerpt: s.excerpt || excerptFromHtml(s.content),
    author: s.author,
    featuredImage: s.featuredImage || undefined,
    metaDescription: s.metaDescription || undefined,
    canonicalUrl: s.canonicalUrl || undefined,
    faqItems: s.faqItems,
    readingTime: mins,
    wordCount: words,
    publishedAt: s.publishedAt,
  };
}

function timeLabel(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const taStyle: React.CSSProperties = {
  fontFamily: "var(--font-body)",
  fontSize: 14.5,
  color: "var(--gray-900)",
  padding: "10px 13px",
  borderRadius: "var(--radius-md)",
  border: "1.5px solid var(--border-default)",
  outline: "none",
  background: "#fff",
  width: "100%",
  resize: "vertical",
};

function StatusBadge({ status }: { status: Status }) {
  const published = status === "published";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 12px",
        borderRadius: "var(--radius-pill)",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: 12,
        background: published ? "#E8F8F5" : "var(--gray-100, #eef0f4)",
        color: published ? "#0E8C7E" : "var(--gray-600, #5b6472)",
      }}
    >
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: published ? "#16b39c" : "#9aa3b2" }} />
      {published ? "Published" : "Draft"}
    </span>
  );
}

function Counter({ label, value, min, max }: { label: string; value: string; min: number; max: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
      <label style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14, color: "var(--gray-800)" }}>{label}</label>
      <span style={{ fontFamily: "var(--font-body)", fontSize: 12.5, fontWeight: 600, color: countTone(value.length, min, max) }}>
        {value.length}{max ? `/${max}` : ""}
      </span>
    </div>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-xs)", padding: 20 }}>
      <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--gray-900)", margin: "0 0 4px" }}>{title}</h3>
      {hint && <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "0 0 14px" }}>{hint}</p>}
      {!hint && <div style={{ height: 14 }} />}
      {children}
    </section>
  );
}

function Panel({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(true);
  // Restore collapsed state from localStorage.
  React.useEffect(() => {
    const v = window.localStorage.getItem(`blogpanel:${id}`);
    if (v === "0") setOpen(false);
  }, [id]);
  const toggle = () => {
    setOpen((o) => {
      window.localStorage.setItem(`blogpanel:${id}`, o ? "0" : "1");
      return !o;
    });
  };
  return (
    <section style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-xs)", overflow: "hidden" }}>
      <button
        type="button"
        onClick={toggle}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 18px",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 14.5,
          color: "var(--gray-900)",
        }}
      >
        {title}
        <i className={`fa-solid fa-chevron-${open ? "up" : "down"}`} style={{ fontSize: 12, color: "var(--text-muted)" }} />
      </button>
      {open && <div style={{ padding: "0 18px 18px" }}>{children}</div>}
    </section>
  );
}

function FieldError({ children }: { children: React.ReactNode }) {
  return <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--error)", margin: "2px 0 0" }}>{children}</p>;
}
