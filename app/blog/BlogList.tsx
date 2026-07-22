"use client";

import React from "react";
import Link from "next/link";
import { listPosts, type BlogPost } from "@/lib/db";
import { groupByCategory } from "@/lib/blog-helpers";
import { eyebrow, lead, wrap } from "@/lib/section-styles";

const ALL = "All";

/* Newest first. Falls back to manual order when no publish date is set. */
function sortByRecency(a: BlogPost, b: BlogPost) {
  const da = a.publishedAt ? Date.parse(a.publishedAt) : NaN;
  const db = b.publishedAt ? Date.parse(b.publishedAt) : NaN;
  if (!Number.isNaN(da) && !Number.isNaN(db)) return db - da;
  if (!Number.isNaN(da)) return -1;
  if (!Number.isNaN(db)) return 1;
  return (a.order ?? 0) - (b.order ?? 0);
}

function formatDate(iso?: string) {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  return new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function BlogList() {
  const [posts, setPosts] = React.useState<BlogPost[] | null>(null);
  const [query, setQuery] = React.useState("");
  const [activeCat, setActiveCat] = React.useState<string>(ALL);

  React.useEffect(() => {
    listPosts()
      .then((items) => setPosts(items.filter((p) => (p.status ? p.status === "published" : p.published))))
      .catch(() => setPosts([]));
  }, []);

  const all = posts ?? [];
  // Category chips come from all posts (stable regardless of search/selection).
  const categoryGroups = groupByCategory(all);

  const q = query.trim().toLowerCase();
  const visible = all
    .filter((p) => {
      const cat = (p.category && p.category.trim()) || "Uncategorized";
      if (activeCat !== ALL && cat !== activeCat) return false;
      if (!q) return true;
      const haystack = [p.title, p.excerpt, p.author, p.category, ...(p.tags ?? [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort(sortByRecency);

  const featured = visible[0];
  const rest = visible.slice(1);

  return (
    <div>
      <section style={{ background: "var(--wash-gradient)", padding: "64px 0 48px", textAlign: "center" }}>
        <div style={{ ...wrap, maxWidth: 820 }}>
          <p style={{ ...eyebrow, marginBottom: 12 }}>Blog</p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 46,
              lineHeight: 1.12,
              color: "var(--gray-900)",
              letterSpacing: "-.02em",
              margin: "0 0 18px",
            }}
          >
            From the Blog
          </h1>
          <p style={{ ...lead, fontSize: 19, margin: "0 auto", maxWidth: 720 }}>
            Articles, how-tos, and updates for interpreters and translators.
          </p>
        </div>
      </section>

      <section style={{ background: "#fff", padding: "40px 0 80px" }}>
        <div style={{ ...wrap, maxWidth: 1040 }}>
          {/* Category filter chips */}
          {posts !== null && all.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginBottom: 24 }}>
              <Chip label={ALL} count={all.length} active={activeCat === ALL} onClick={() => setActiveCat(ALL)} />
              {categoryGroups.map((g) => (
                <Chip key={g.category} label={g.category} count={g.posts.length} active={activeCat === g.category} onClick={() => setActiveCat(g.category)} />
              ))}
            </div>
          )}

          {/* Search */}
          <SearchBar value={query} onChange={setQuery} />

          {posts === null ? (
            <p style={{ ...lead, textAlign: "center", marginTop: 40 }}>Loading…</p>
          ) : posts.length === 0 ? (
            <p style={{ ...lead, textAlign: "center", marginTop: 40 }}>No posts published yet. Check back soon.</p>
          ) : visible.length === 0 ? (
            <p style={{ ...lead, textAlign: "center", marginTop: 40 }}>
              No posts {activeCat !== ALL ? `in ${activeCat}` : ""} {q ? `match “${query}”` : ""}. Try another filter.
            </p>
          ) : (
            <div style={{ marginTop: 32, display: "grid", gridTemplateColumns: "minmax(0, 1.55fr) minmax(0, 1fr)", gap: 28, alignItems: "start" }}>
              {/* Most recent post, given prominence */}
              <FeaturedPost post={featured} dateLabel={formatDate(featured.publishedAt)} />

              {/* Older posts, title + date only */}
              <aside>
                <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--t360-blue)", margin: "2px 0 14px" }}>
                  More Articles
                </h2>
                {rest.length === 0 ? (
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: 0 }}>
                    More posts are on the way.
                  </p>
                ) : (
                  <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)", overflow: "hidden" }}>
                    {rest.map((post, i) => (
                      <PostRow key={post.id} post={post} dateLabel={formatDate(post.publishedAt)} first={i === 0} />
                    ))}
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focus, setFocus] = React.useState(false);
  return (
    <div style={{ position: "relative", maxWidth: 520, margin: "0 auto" }}>
      <i
        className="fa-solid fa-magnifying-glass"
        style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 15, pointerEvents: "none" }}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        placeholder="Search posts…"
        style={{
          width: "100%",
          fontFamily: "var(--font-body)",
          fontSize: 15.5,
          color: "var(--gray-900)",
          padding: "13px 16px 13px 44px",
          borderRadius: "var(--radius-pill)",
          border: `1.5px solid ${focus ? "var(--t360-blue)" : "var(--border-default)"}`,
          outline: "none",
          background: "var(--white)",
          boxShadow: focus ? "var(--ring)" : "none",
          transition: "border-color var(--dur-fast), box-shadow var(--dur-fast)",
        }}
      />
    </div>
  );
}

function Chip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  const [hover, setHover] = React.useState(false);
  const on = active;
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        appearance: "none",
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 16px",
        borderRadius: "var(--radius-pill)",
        border: `1.5px solid ${on ? "var(--t360-blue)" : hover ? "var(--t360-blue)" : "var(--border-default)"}`,
        background: on ? "var(--t360-blue)" : "#fff",
        color: on ? "#fff" : "var(--gray-800)",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: 14,
        transition: "background var(--dur-fast), border-color var(--dur-fast), color var(--dur-fast)",
      }}
    >
      {label}
      <span style={{ fontSize: 12, opacity: on ? 0.9 : 0.55 }}>{count}</span>
    </button>
  );
}

/* The most recent post, shown large with its featured image. */
function FeaturedPost({ post, dateLabel }: { post: BlogPost; dateLabel: string }) {
  const [hover, setHover] = React.useState(false);
  const cat = (post.category && post.category.trim()) || "";
  return (
    <Link
      href={`/blog/${post.slug}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "block",
        background: "#fff",
        border: `1.5px solid ${hover ? "var(--t360-blue)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-lg)",
        boxShadow: hover ? "var(--shadow-md)" : "var(--shadow-sm)",
        overflow: "hidden",
        transition: "border-color var(--dur-base), box-shadow var(--dur-base)",
      }}
    >
      {post.featuredImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.featuredImage}
          alt={post.featuredImageAlt ?? ""}
          style={{ width: "100%", height: 300, objectFit: "cover", display: "block" }}
        />
      ) : (
        <div style={{ width: "100%", height: 220, background: "var(--wash-gradient)", display: "grid", placeItems: "center", color: "var(--t360-blue)" }}>
          <i className="fa-solid fa-pen-nib" style={{ fontSize: 34, opacity: 0.5 }} />
        </div>
      )}

      <div style={{ padding: "24px 26px 26px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 11.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--t360-orange)" }}>
            Latest
          </span>
          {cat && (
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--t360-blue)", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: "var(--radius-pill)", padding: "2px 10px" }}>
              {cat}
            </span>
          )}
          {dateLabel && (
            <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>{dateLabel}</span>
          )}
        </div>

        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: 26,
            lineHeight: 1.22,
            color: hover ? "var(--t360-blue)" : "var(--gray-900)",
            margin: "0 0 10px",
            transition: "color var(--dur-fast)",
          }}
        >
          {post.title}
        </h2>

        {post.excerpt && (
          <p style={{ fontFamily: "var(--font-body)", fontSize: 15.5, lineHeight: 1.6, color: "var(--text-body)", margin: "0 0 16px" }}>
            {post.excerpt}
          </p>
        )}

        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14.5, color: "var(--t360-blue)" }}>
          Read article
          <i className="fa-solid fa-arrow-right" style={{ fontSize: 12, transform: hover ? "translateX(3px)" : "none", transition: "transform var(--dur-base)" }} />
        </span>
      </div>
    </Link>
  );
}

/* Older post in the side list: title + publication date only. */
function PostRow({ post, dateLabel, first }: { post: BlogPost; dateLabel: string; first: boolean }) {
  const [hover, setHover] = React.useState(false);
  return (
    <Link
      href={`/blog/${post.slug}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "block",
        padding: "14px 16px",
        borderTop: first ? "none" : "1px solid var(--border-subtle)",
        background: hover ? "var(--gray-50)" : "#fff",
        transition: "background var(--dur-fast)",
      }}
    >
      <h3
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 15,
          lineHeight: 1.34,
          color: hover ? "var(--t360-blue)" : "var(--gray-900)",
          margin: "0 0 4px",
          transition: "color var(--dur-fast)",
        }}
      >
        {post.title}
      </h3>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)" }}>
        {dateLabel || "Recently"}
        <i className="fa-solid fa-chevron-right" style={{ fontSize: 10, color: "var(--t360-orange)", transform: hover ? "translateX(2px)" : "none", transition: "transform var(--dur-base)" }} />
      </span>
    </Link>
  );
}
