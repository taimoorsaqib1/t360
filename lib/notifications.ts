/* Backend-free notification feed. Instead of a server trigger writing events,
   we derive notifications on the client from data we already load (subscribers,
   posts) and track "read" state with a timestamp in localStorage. Good enough
   for an admin dashboard without Cloud Functions. */

import type { Subscriber, BlogPost, ContactListRecord, Course } from "./db";
import type { Registration } from "./events";

export type NotifKind = "subscribe" | "unsubscribe" | "blog-nudge" | "registration" | "refund" | "course-review";

export interface Notif {
  id: string;
  kind: NotifKind;
  title: string;
  detail: string;
  at: number; // epoch ms, for sorting + unread comparison
  href: string; // where clicking the item takes you
  icon: string; // font-awesome class
  tone: "blue" | "orange" | "teal" | "red";
}

const WINDOW_DAYS = 30; // how far back the feed looks
const NUDGE_AFTER_DAYS = 3; // remind to email a post this many days after publishing
const DAY = 24 * 60 * 60 * 1000;

const tsToMs = (ts?: { toDate?: () => Date } | null): number => {
  const d = ts?.toDate?.();
  return d ? d.getTime() : 0;
};

/** Builds the notification list (most recent first) from current data. */
export function buildNotifications(opts: {
  subscribers: Subscriber[];
  posts: BlogPost[];
  lists: ContactListRecord[];
  now: number;
  blogListId?: string;
  registrations?: Registration[];
  eventName?: (eventId: string) => string;
  courses?: Course[];
}): Notif[] {
  const { subscribers, posts, lists, now, blogListId, registrations = [], eventName, courses = [] } = opts;
  const cutoff = now - WINDOW_DAYS * DAY;
  const listName = (id: string) => lists.find((l) => l.id === id)?.name ?? "";
  const out: Notif[] = [];

  // Auto-created course cards awaiting review (hidden + linked to an event).
  for (const c of courses) {
    if (c.deleted || !c.hidden || !c.fromEventId) continue;
    const at = tsToMs(c.createdAt);
    if (at < cutoff) continue;
    out.push({
      id: `course-${c.id}`,
      kind: "course-review",
      title: "Review a course card",
      detail: `"${c.title}" is ready to review and publish`,
      at,
      href: "/dashboard/courses",
      icon: "fa-solid fa-graduation-cap",
      tone: "orange",
    });
  }

  // Event registrations (and refunds) within the window.
  for (const r of registrations) {
    const named = [r.firstName, r.lastName].filter(Boolean).join(" ") || r.email;
    const ev = eventName ? eventName(r.eventId) : "an event";
    const at = tsToMs(r.createdAt);
    if ((r.paymentStatus ?? "free") === "refunded") {
      out.push({
        id: `refund-${r.id}`,
        kind: "refund",
        title: "Registration refunded",
        detail: `${named} · ${ev}`,
        at,
        href: "/dashboard/events",
        icon: "fa-solid fa-rotate-left",
        tone: "red",
      });
    } else if (at >= cutoff) {
      out.push({
        id: `reg-${r.id}`,
        kind: "registration",
        title: "New registration",
        detail: `${named} registered for ${ev}${(r.paymentStatus ?? "free") === "paid" ? ` · paid $${(r.amountPaid ?? 0).toFixed(2)}` : " · free"}`,
        at,
        href: "/dashboard/events",
        icon: "fa-solid fa-clipboard-check",
        tone: "blue",
      });
    }
  }

  for (const s of subscribers) {
    if (s.deleted) continue;
    const isBlog = blogListId ? (s.lists || []).includes(blogListId) : false;
    const where = isBlog ? "blog" : "distribution list";
    const named = [s.firstName, s.lastName].filter(Boolean).join(" ") || s.email;

    // New subscriber (by signup date).
    const createdMs = tsToMs(s.createdAt);
    if (createdMs >= cutoff && (s.status ?? "subscribed") === "subscribed") {
      out.push({
        id: `sub-${s.id}`,
        kind: "subscribe",
        title: `New ${where} subscriber`,
        detail: `${named} joined${(s.lists || []).length ? ` · ${(s.lists || []).map(listName).filter(Boolean).join(", ") || "no list"}` : ""}`,
        at: createdMs,
        href: "/dashboard/contacts",
        icon: "fa-solid fa-user-plus",
        tone: "teal",
      });
    }

    // Unsubscribe (by the stamped time).
    const unsubMs = tsToMs(s.unsubscribedAt);
    if (unsubMs >= cutoff && s.status === "unsubscribed") {
      out.push({
        id: `unsub-${s.id}`,
        kind: "unsubscribe",
        title: `${where === "blog" ? "Blog" : "Distribution list"} unsubscribe`,
        detail: `${named} opted out`,
        at: unsubMs,
        href: "/dashboard/contacts",
        icon: "fa-solid fa-user-minus",
        tone: "red",
      });
    }
  }

  // Blog nudge: published, not yet emailed, older than the nudge window.
  for (const p of posts) {
    if (p.deleted) continue;
    const isPublished = p.published || p.status === "published";
    if (!isPublished || p.announcedAt) continue;
    const pub = p.publishedAt ? Date.parse(p.publishedAt) : 0;
    if (!pub) continue;
    const ageDays = Math.floor((now - pub) / DAY);
    if (ageDays < NUDGE_AFTER_DAYS) continue;
    out.push({
      id: `nudge-${p.id}`,
      kind: "blog-nudge",
      title: "Ready to email subscribers?",
      detail: `"${p.title}" was published ${ageDays} day${ageDays === 1 ? "" : "s"} ago and hasn't been sent yet`,
      at: pub,
      href: `/dashboard/blog/${p.id}/edit`,
      icon: "fa-solid fa-paper-plane",
      tone: "orange",
    });
  }

  return out.sort((a, b) => b.at - a.at);
}

/* ── Read-state (per browser) ── */
const READ_KEY = "t360_notif_last_read";

export function getLastRead(): number {
  try { return Number(localStorage.getItem(READ_KEY)) || 0; } catch { return 0; }
}
export function setLastRead(ms: number): void {
  try { localStorage.setItem(READ_KEY, String(ms)); } catch { /* ignore */ }
}
export function countUnread(notifs: Notif[], lastRead: number): number {
  return notifs.filter((n) => n.at > lastRead).length;
}

export function fmtAgo(ms: number, now: number): string {
  const s = Math.max(1, Math.floor((now - ms) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
