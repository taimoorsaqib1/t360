"use client";

import React from "react";
import { useRouter, usePathname } from "next/navigation";
import { listSubscribers, listPostsAll, listContactListRecords, listCourses } from "@/lib/db";
import { listAllRegistrations, listEvents } from "@/lib/events";
import { buildNotifications, getLastRead, setLastRead, countUnread, fmtAgo, type Notif } from "@/lib/notifications";

const TONE: Record<Notif["tone"], { bg: string; fg: string }> = {
  blue: { bg: "var(--blue-50)", fg: "var(--t360-blue)" },
  orange: { bg: "#fff1e8", fg: "var(--t360-orange)" },
  teal: { bg: "#e6f7f4", fg: "var(--t360-teal)" },
  red: { bg: "#fdeceb", fg: "#b3261e" },
};

export function NotificationBell({ collapsed }: { collapsed?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [notifs, setNotifs] = React.useState<Notif[]>([]);
  const [open, setOpen] = React.useState(false);
  const [lastRead, setLast] = React.useState(0);
  const [now, setNow] = React.useState(0);

  const load = React.useCallback(() => {
    Promise.all([listSubscribers(), listPostsAll(), listContactListRecords(), listAllRegistrations(), listEvents(), listCourses()])
      .then(([subs, posts, lists, registrations, events, courses]) => {
        const blogList = lists.find((l) => /blog/i.test(l.name));
        const eventName = (id: string) => events.find((e) => e.id === id)?.title || "an event";
        const t = Date.now();
        setNow(t);
        setNotifs(buildNotifications({ subscribers: subs, posts, lists, now: t, blogListId: blogList?.id, registrations, eventName, courses }));
      })
      .catch(() => setNotifs([]));
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => { setLast(getLastRead()); }, []);
  // Refresh on mount and whenever navigation lands on a dashboard page.
  React.useEffect(() => { load(); }, [load, pathname]);

  const unread = countUnread(notifs, lastRead);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && notifs.length) {
      // Opening the panel marks everything currently shown as read.
      const newest = notifs[0].at;
      setLastRead(newest);
      setLast(newest);
    }
  }

  const go = (href: string) => { setOpen(false); router.push(href); };

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={toggle}
        title="Notifications"
        aria-label="Notifications"
        style={{
          position: "relative", display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: "50%",
          border: "1px solid var(--border-subtle)", background: open ? "var(--blue-50)" : "#fff", cursor: "pointer",
          color: open ? "var(--t360-blue)" : "var(--gray-800)", boxShadow: "var(--shadow-sm)",
          transition: "background var(--dur-fast), color var(--dur-fast)",
        }}
      >
        <i className="fa-solid fa-bell" style={{ fontSize: 16 }} />
        {unread > 0 && (
          <span style={{ position: "absolute", top: -3, right: -3, minWidth: 18, height: 18, padding: "0 5px", borderRadius: 999, background: "var(--t360-orange)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 11, display: "inline-flex", alignItems: "center", justifyContent: "center", border: "2px solid #fff" }}>
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 60 }} />
          <div style={{ position: "absolute", top: "calc(100% + 10px)", right: 0, zIndex: 61, width: 360, maxWidth: "90vw", background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-lg)", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 16px", borderBottom: "1px solid var(--border-subtle)" }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--gray-900)" }}>Notifications</span>
              <span style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)" }}>{notifs.length} recent</span>
            </div>
            <div style={{ maxHeight: 420, overflowY: "auto" }}>
              {notifs.length === 0 ? (
                <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-body)", fontSize: 13.5 }}>
                  <i className="fa-solid fa-bell-slash" style={{ fontSize: 22, opacity: 0.4, display: "block", marginBottom: 10 }} />
                  You&apos;re all caught up.
                </div>
              ) : (
                notifs.map((n) => (
                  <button key={n.id} onClick={() => go(n.href)} style={{ display: "flex", gap: 12, width: "100%", textAlign: "left", padding: "12px 16px", border: "none", borderTop: "1px solid var(--border-subtle)", background: n.at > lastRead ? "var(--blue-50)" : "#fff", cursor: "pointer" }}>
                    <span style={{ flex: "none", display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: "50%", background: TONE[n.tone].bg, color: TONE[n.tone].fg }}>
                      <i className={n.icon} style={{ fontSize: 14 }} />
                    </span>
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span style={{ display: "block", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--gray-900)" }}>{n.title}</span>
                      <span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", lineHeight: 1.4, marginTop: 2 }}>{n.detail}</span>
                      <span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--text-muted)", marginTop: 3 }}>{fmtAgo(n.at, now)}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
