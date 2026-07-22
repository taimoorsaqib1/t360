"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/core/Button";
import {
  listPostsAll,
  deletePost,
  trashPost,
  restorePost,
  trashExpired,
  trashDaysLeft,
  TRASH_TTL_DAYS,
  type BlogPost,
} from "@/lib/db";
import { firebaseEnabled } from "@/lib/firebase";
import { groupByCategory } from "@/lib/blog-helpers";

export default function DashboardBlogPage() {
  const [posts, setPosts] = React.useState<BlogPost[] | null>(null);
  const [error, setError] = React.useState("");
  const [tab, setTab] = React.useState<"active" | "trash">("active");
  const [open, setOpen] = React.useState<Record<string, boolean>>({});

  const load = React.useCallback(async () => {
    const data = await listPostsAll();
    // Purge anything past the 30-day retention window.
    const expired = data.filter((p) => p.deleted && trashExpired(p.deletedAt));
    if (expired.length) {
      await Promise.all(expired.map((p) => deletePost(p.id).catch(() => {})));
      const dead = new Set(expired.map((p) => p.id));
      return data.filter((p) => !dead.has(p.id));
    }
    return data;
  }, []);

  const reload = React.useCallback(() => {
    load()
      .then(setPosts)
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load.");
        setPosts([]);
      });
  }, [load]);

  React.useEffect(() => {
    reload();
  }, [reload]);

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    }
  };
  const toTrash = (p: BlogPost) => run(() => trashPost(p.id));
  const restore = (p: BlogPost) => run(() => restorePost(p.id));
  const forever = (p: BlogPost) => {
    if (!window.confirm(`Permanently delete “${p.title}”? This cannot be undone.`)) return;
    run(() => deletePost(p.id));
  };

  const active = (posts ?? []).filter((p) => !p.deleted);
  const trash = (posts ?? []).filter((p) => p.deleted);
  const inTrash = tab === "trash";
  const groups = groupByCategory(active);
  const toggle = (c: string) => setOpen((p) => ({ ...p, [c]: !p[c] }));
  const allOpen = groups.length > 0 && groups.every((g) => open[g.category]);
  const setAll = (v: boolean) => setOpen(Object.fromEntries(groups.map((g) => [g.category, v])));

  const renderRow = (p: BlogPost) => {
    const published = p.status ? p.status === "published" : p.published;
    return (
      <div
        key={p.id}
        style={{
          background: "#fff",
          border: "1px solid var(--border-subtle)",
          borderRadius: "var(--radius-md)",
          boxShadow: "var(--shadow-xs)",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ minWidth: 0, display: "flex", alignItems: "center", gap: 14 }}>
          {p.featuredImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.featuredImage} alt="" style={{ width: 64, height: 44, objectFit: "cover", borderRadius: "var(--radius-sm)", flex: "none", border: "1px solid var(--border-subtle)" }} />
          )}
          <div style={{ minWidth: 0 }}>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--gray-900)", margin: 0 }}>
              {p.title || "(untitled)"}
            </p>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "3px 0 0" }}>
              {inTrash ? (
                <>Auto-deletes in {trashDaysLeft(p.deletedAt)} day{trashDaysLeft(p.deletedAt) === 1 ? "" : "s"}</>
              ) : (
                <>
                  <span style={{ color: published ? "#0E8C7E" : "var(--text-muted)", fontWeight: 600 }}>{published ? "Published" : "Draft"}</span>
                  {"  ·  /blog/"}{p.slug}
                  {p.readingTime ? `  ·  ${p.readingTime} min read` : ""}
                </>
              )}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flex: "none" }}>
          {inTrash ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => restore(p)} iconLeft={<i className="fa-solid fa-rotate-left" />}>
                Restore
              </Button>
              <Button variant="ghost" size="sm" onClick={() => forever(p)} style={{ color: "var(--error)", border: "2px solid var(--error)" }}>
                Delete forever
              </Button>
            </>
          ) : (
            <>
              <Link href={`/dashboard/blog/${p.id}/edit`}>
                <Button variant="secondary" size="sm">Edit</Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={() => toTrash(p)} style={{ color: "var(--error)", border: "2px solid var(--error)" }}>
                Delete
              </Button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 8 }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--gray-900)", margin: 0 }}>Blog</h1>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--text-muted)", margin: "6px 0 0" }}>
            Write and manage posts. Published posts appear on the public Blog page.
          </p>
        </div>
        {!inTrash && (
          <Link href="/dashboard/blog/new">
            <Button variant="accent" iconLeft={<i className="fa-solid fa-plus" />}>New post</Button>
          </Link>
        )}
      </div>

      <Tabs tab={tab} onChange={setTab} activeCount={active.length} trashCount={trash.length} />

      {!firebaseEnabled && (
        <Notice>Firestore isn&apos;t configured. Add your keys to .env.local and restart to enable saving.</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}

      {inTrash ? (
        <div style={{ marginTop: 20, display: "grid", gap: 12 }}>
          {posts === null ? (
            <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>
          ) : trash.length === 0 ? (
            <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Trash is empty.</p>
          ) : (
            <>
              <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "0 0 4px" }}>
                <i className="fa-solid fa-circle-info" style={{ marginRight: 6 }} />
                Items in Trash are automatically deleted forever after {TRASH_TTL_DAYS} days.
              </p>
              {trash.map(renderRow)}
            </>
          )}
        </div>
      ) : (
        <div style={{ marginTop: 20, display: "grid", gap: 16 }}>
          {posts === null ? (
            <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>
          ) : active.length === 0 ? (
            <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>
              No posts yet. Click “New post” to write your first one.
            </p>
          ) : (
            <>
              {groups.length > 1 && (
                <button
                  type="button"
                  onClick={() => setAll(!allOpen)}
                  style={{ justifySelf: "end", appearance: "none", border: "none", background: "none", color: "var(--t360-blue)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, cursor: "pointer", padding: 0, marginBottom: -6 }}
                >
                  {allOpen ? "Collapse all" : "Expand all"}
                </button>
              )}
              {groups.map((g) => (
                <CatCard key={g.category} category={g.category} count={g.posts.length} open={!!open[g.category]} onToggle={() => toggle(g.category)}>
                  {g.posts.map(renderRow)}
                </CatCard>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function CatCard({ category, count, open, onToggle, children }: { category: string; count: number; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const [hover, setHover] = React.useState(false);
  return (
    <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)", overflow: "hidden" }}>
      <button
        type="button"
        onClick={onToggle}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        aria-expanded={open}
        style={{
          width: "100%",
          appearance: "none",
          textAlign: "left",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "14px 18px",
          background: hover ? "var(--blue-50)" : "var(--gray-50)",
          border: "none",
          borderBottom: open ? "1px solid var(--border-subtle)" : "none",
          transition: "background var(--dur-fast)",
        }}
      >
        <i className="fa-solid fa-chevron-right" style={{ fontSize: 12, color: "var(--t360-blue)", transform: open ? "rotate(90deg)" : "none", transition: "transform var(--dur-base)" }} />
        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, color: "var(--gray-900)", margin: 0 }}>{category}</h3>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--t360-blue)", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: "var(--radius-pill)", padding: "2px 9px" }}>
          {count}
        </span>
      </button>
      {open && <div style={{ padding: "12px 14px", display: "grid", gap: 10 }}>{children}</div>}
    </div>
  );
}

function Tabs({ tab, onChange, activeCount, trashCount }: { tab: "active" | "trash"; onChange: (t: "active" | "trash") => void; activeCount: number; trashCount: number }) {
  const Tab = ({ id, label, icon, count }: { id: "active" | "trash"; label: string; icon: string; count: number }) => {
    const on = tab === id;
    return (
      <button
        type="button"
        onClick={() => onChange(id)}
        style={{
          appearance: "none",
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "9px 16px",
          borderRadius: "var(--radius-pill)",
          border: `1px solid ${on ? "var(--t360-blue)" : "var(--border-subtle)"}`,
          background: on ? "var(--t360-blue)" : "#fff",
          color: on ? "#fff" : "var(--gray-700)",
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 13.5,
        }}
      >
        <i className={icon} />
        {label}
        <span style={{ fontSize: 12, opacity: on ? 0.9 : 0.6 }}>{count}</span>
      </button>
    );
  };
  return (
    <div style={{ display: "flex", gap: 10, margin: "16px 0 0" }}>
      <Tab id="active" label="Active" icon="fa-solid fa-list" count={activeCount} />
      <Tab id="trash" label="Trash" icon="fa-solid fa-trash" count={trashCount} />
    </div>
  );
}

function Notice({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "error" }) {
  return (
    <p
      style={{
        fontFamily: "var(--font-body)",
        fontSize: 13.5,
        margin: "16px 0 0",
        padding: "12px 16px",
        borderRadius: "var(--radius-md)",
        background: tone === "error" ? "#FDECEA" : "var(--blue-50)",
        color: tone === "error" ? "var(--error)" : "var(--t360-blue)",
        border: `1px solid ${tone === "error" ? "var(--error)" : "var(--blue-100)"}`,
      }}
    >
      {children}
    </p>
  );
}
