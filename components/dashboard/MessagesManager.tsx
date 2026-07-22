"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/core/Button";
import { Input } from "@/components/forms/Input";
import { auth, firebaseEnabled } from "@/lib/firebase";
import {
  listMessages,
  markMessageRead,
  trashMessage,
  restoreMessage,
  deleteMessageForever,
  formatReceived,
  trashExpired,
  trashDaysLeft,
  TRASH_TTL_DAYS,
  type ContactMessage,
} from "@/lib/db";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export function MessagesManager() {
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("id");

  const [items, setItems] = React.useState<ContactMessage[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [tab, setTab] = React.useState<"inbox" | "trash">("inbox");

  // Load, and auto-purge any trash older than the retention window.
  React.useEffect(() => {
    let active = true;
    listMessages()
      .then(async (data) => {
        const expired = data.filter((m) => m.deleted && trashExpired(m.deletedAt));
        if (expired.length) {
          await Promise.all(expired.map((m) => deleteMessageForever(m.id).catch(() => {})));
          data = data.filter((m) => !expired.includes(m));
        }
        if (active) {
          setItems(data);
          setLoading(false);
        }
      })
      .catch((e) => active && (setError(msg(e)), setLoading(false)));
    return () => {
      active = false;
    };
  }, []);

  const reload = async () => {
    try {
      setItems(await listMessages());
      setError("");
    } catch (e) {
      setError(msg(e));
    }
  };

  const open = (m: ContactMessage) => router.push(`/dashboard/messages?id=${m.id}`);
  const back = () => router.push("/dashboard/messages");

  React.useEffect(() => {
    if (!openId) return;
    const m = items.find((x) => x.id === openId);
    if (!m || m.read) return;
    setItems((prev) => prev.map((x) => (x.id === openId ? { ...x, read: true } : x)));
    markMessageRead(openId).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, loading]);

  const act = async (fn: () => Promise<void>) => {
    try {
      await fn();
      if (openId) back();
      await reload();
    } catch (e) {
      setError(msg(e));
    }
  };
  const toTrash = (id: string) => act(() => trashMessage(id));
  const restore = (id: string) => act(() => restoreMessage(id));
  const forever = (id: string) => {
    if (!window.confirm("Permanently delete this message? This cannot be undone.")) return;
    act(() => deleteMessageForever(id));
  };

  const switchTab = (t: "inbox" | "trash") => {
    setTab(t);
    if (openId) back();
  };

  const inbox = items.filter((m) => !m.deleted);
  const trash = items.filter((m) => m.deleted);
  const unread = inbox.filter((m) => !m.read).length;
  const active = items.find((m) => m.id === openId) ?? null;
  const list = tab === "inbox" ? inbox : trash;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 14 }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--gray-900)", margin: 0 }}>
            Contact Messages
          </h1>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--text-muted)", margin: "6px 0 0" }}>
            Messages submitted through the Contact form on the site.
            {unread > 0 && <span style={{ color: "var(--t360-orange)", fontWeight: 700 }}> {unread} new</span>}
          </p>
        </div>
        {active && (
          <Button variant="secondary" size="sm" onClick={back} iconLeft={<i className="fa-solid fa-arrow-left" />}>
            Back to all
          </Button>
        )}
      </div>

      {!active && (
        <Tabs
          tab={tab}
          onChange={switchTab}
          inboxCount={inbox.length}
          trashCount={trash.length}
        />
      )}

      {!firebaseEnabled && <Notice>Firestore isn&apos;t configured, so messages can&apos;t load.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      {active ? (
        <MessageDetail
          message={active}
          onTrash={() => toTrash(active.id)}
          onRestore={() => restore(active.id)}
          onForever={() => forever(active.id)}
        />
      ) : (
        <div style={{ marginTop: 16 }}>
          {tab === "trash" && trash.length > 0 && (
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "0 0 12px" }}>
              <i className="fa-solid fa-circle-info" style={{ marginRight: 6 }} />
              Items in Trash are automatically deleted forever after {TRASH_TTL_DAYS} days.
            </p>
          )}
          {loading ? (
            <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>
          ) : list.length === 0 ? (
            <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>
              {tab === "inbox"
                ? "No messages yet. New submissions from the Contact form will appear here."
                : "Trash is empty."}
            </p>
          ) : (
            <div
              style={{
                background: "#fff",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-lg)",
                boxShadow: "var(--shadow-sm)",
                overflow: "hidden",
              }}
            >
              {list.map((m, i) => (
                <Row
                  key={m.id}
                  message={m}
                  first={i === 0}
                  mode={tab}
                  onClick={() => open(m)}
                  onTrash={() => toTrash(m.id)}
                  onRestore={() => restore(m.id)}
                  onForever={() => forever(m.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── tabs ────────────────────────────────────────────────────────── */

function Tabs({ tab, onChange, inboxCount, trashCount }: { tab: "inbox" | "trash"; onChange: (t: "inbox" | "trash") => void; inboxCount: number; trashCount: number }) {
  const TabBtn = ({ id, label, icon, count }: { id: "inbox" | "trash"; label: string; icon: string; count: number }) => {
    const on = tab === id;
    return (
      <button
        type="button"
        onClick={() => onChange(id)}
        style={{
          appearance: "none",
          border: "none",
          background: "none",
          cursor: "pointer",
          padding: "10px 4px",
          marginRight: 24,
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 14.5,
          color: on ? "var(--t360-blue)" : "var(--text-muted)",
          borderBottom: `2.5px solid ${on ? "var(--t360-blue)" : "transparent"}`,
        }}
      >
        <i className={icon} style={{ marginRight: 7 }} />
        {label}
        <span style={{ marginLeft: 7, color: on ? "var(--t360-blue)" : "var(--gray-400)" }}>{count}</span>
      </button>
    );
  };
  return (
    <div style={{ display: "flex", borderBottom: "1px solid var(--border-subtle)", marginBottom: 4 }}>
      <TabBtn id="inbox" label="Inbox" icon="fa-solid fa-inbox" count={inboxCount} />
      <TabBtn id="trash" label="Trash" icon="fa-solid fa-trash" count={trashCount} />
    </div>
  );
}

/* ── list row ───────────────────────────────────────────────────── */

function Row({
  message: m,
  first,
  mode,
  onClick,
  onTrash,
  onRestore,
  onForever,
}: {
  message: ContactMessage;
  first: boolean;
  mode: "inbox" | "trash";
  onClick: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onForever: () => void;
}) {
  const [hover, setHover] = React.useState(false);
  const isTrash = mode === "trash";
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "grid",
        gridTemplateColumns: "18px 1.3fr 1.6fr 1.4fr 1.2fr auto",
        alignItems: "center",
        gap: 14,
        padding: "14px 18px",
        borderTop: first ? "none" : "1px solid var(--border-subtle)",
        background: hover ? "var(--gray-50)" : !isTrash && !m.read ? "var(--blue-50)" : "#fff",
        cursor: "pointer",
      }}
    >
      <span aria-hidden style={{ display: "inline-flex", justifyContent: "center" }}>
        {!isTrash && !m.read && <span style={{ width: 9, height: 9, borderRadius: "50%", background: "var(--t360-orange)" }} />}
      </span>

      <Cell strong={!isTrash && !m.read} title={m.name || "(no name)"} />
      <Cell muted title={m.email} />
      <Cell strong={!isTrash && !m.read} title={m.subject} />
      <Cell muted small title={isTrash ? `${trashDaysLeft(m.deletedAt)}d left` : formatReceived(m.createdAt)} />

      <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
        {isTrash ? (
          <>
            <IconBtn icon="fa-solid fa-rotate-left" label="Restore" onClick={onRestore} />
            <IconBtn icon="fa-solid fa-fire" label="Delete forever" danger onClick={onForever} />
          </>
        ) : (
          <>
            <StatusBadge read={m.read} />
            <IconBtn icon="fa-solid fa-trash" label="Move to trash" onClick={onTrash} />
          </>
        )}
      </div>
    </div>
  );
}

function IconBtn({ icon, label, onClick, danger }: { icon: string; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{
        appearance: "none",
        border: "none",
        background: "transparent",
        color: danger ? "var(--error)" : "var(--gray-400)",
        cursor: "pointer",
        fontSize: 15,
        padding: 6,
      }}
    >
      <i className={icon} />
    </button>
  );
}

function Cell({ title, strong, muted, small }: { title: string; strong?: boolean; muted?: boolean; small?: boolean }) {
  return (
    <span
      style={{
        fontFamily: strong ? "var(--font-display)" : "var(--font-body)",
        fontWeight: strong ? 700 : 500,
        fontSize: small ? 13 : 14.5,
        color: muted ? "var(--text-muted)" : "var(--gray-900)",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      }}
    >
      {title}
    </span>
  );
}

function StatusBadge({ read }: { read: boolean }) {
  return (
    <span
      style={{
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: 11.5,
        letterSpacing: ".03em",
        textTransform: "uppercase",
        padding: "4px 10px",
        borderRadius: "var(--radius-pill)",
        background: read ? "var(--gray-100)" : "rgba(240,108,34,.14)",
        color: read ? "var(--gray-600)" : "var(--t360-orange)",
        whiteSpace: "nowrap",
      }}
    >
      {read ? "Read" : "New"}
    </span>
  );
}

/* ── detail view ────────────────────────────────────────────────── */

function MessageDetail({ message: m, onTrash, onRestore, onForever }: { message: ContactMessage; onTrash: () => void; onRestore: () => void; onForever: () => void }) {
  const isTrash = Boolean(m.deleted);
  const [replying, setReplying] = React.useState(false);
  return (
    <div
      style={{
        marginTop: 16,
        background: "#fff",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-sm)",
        padding: 28,
      }}
    >
      {isTrash && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#FDECEA", border: "1px solid var(--error)", borderRadius: "var(--radius-md)", padding: "10px 14px", marginBottom: 20 }}>
          <i className="fa-solid fa-trash" style={{ color: "var(--error)" }} />
          <span style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--error)" }}>
            In Trash — auto-deletes in {trashDaysLeft(m.deletedAt)} day{trashDaysLeft(m.deletedAt) === 1 ? "" : "s"}.
          </span>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 22 }}>
        <div>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, color: "var(--gray-900)", margin: "0 0 6px" }}>
            {m.subject}
          </h2>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: 0 }}>
            Received {formatReceived(m.createdAt)}
          </p>
        </div>
        {!isTrash && <StatusBadge read={m.read} />}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16, marginBottom: 22 }}>
        <Detail label="Name" value={m.name || "—"} />
        <Detail label="Email" value={<a href={`mailto:${m.email}`} style={{ color: "var(--t360-blue)" }}>{m.email}</a>} />
        <Detail label="Phone" value={m.phone || "Not provided"} />
        <Detail label="Specialization" value={m.specialization || "—"} />
      </div>

      <Detail label="Message" value={<span style={{ whiteSpace: "pre-wrap", lineHeight: 1.65 }}>{m.message}</span>} />

      {replying && !isTrash && <ReplyComposer message={m} onClose={() => setReplying(false)} />}

      <div style={{ display: "flex", gap: 12, marginTop: 28, flexWrap: "wrap" }}>
        {isTrash ? (
          <>
            <Button variant="accent" onClick={onRestore} iconLeft={<i className="fa-solid fa-rotate-left" />}>
              Restore
            </Button>
            <Button variant="ghost" onClick={onForever} style={{ color: "var(--error)", border: "2px solid var(--error)" }} iconLeft={<i className="fa-solid fa-fire" />}>
              Delete forever
            </Button>
          </>
        ) : (
          <>
            <Button variant="accent" onClick={() => setReplying((r) => !r)} iconLeft={<i className="fa-solid fa-reply" />}>
              {replying ? "Hide reply" : "Reply"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => { window.location.href = `mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`; }}
              iconLeft={<i className="fa-solid fa-envelope" />}
            >
              Open in mail app
            </Button>
            <Button variant="ghost" onClick={onTrash} style={{ color: "var(--error)", border: "2px solid var(--error)" }} iconLeft={<i className="fa-solid fa-trash" />}>
              Move to trash
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/* ── in-app reply composer ──────────────────────────────────────── */

function ReplyComposer({ message: m, onClose }: { message: ContactMessage; onClose: () => void }) {
  const [subject, setSubject] = React.useState(`Re: ${m.subject}`);
  const [bodyText, setBodyText] = React.useState(`Hi ${m.firstName || "there"},\n\n\n\n— T360nBeyond`);
  const [status, setStatus] = React.useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = React.useState("");

  const send = async () => {
    if (!subject.trim() || !bodyText.trim()) {
      setError("Subject and message are required.");
      setStatus("error");
      return;
    }
    setStatus("sending");
    setError("");
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` },
        body: JSON.stringify({ to: m.email, subject, text: bodyText }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to send email.");
      setStatus("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send email.");
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div style={{ marginTop: 24, display: "flex", gap: 12, alignItems: "center", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: "var(--radius-md)", padding: "14px 18px" }}>
        <i className="fa-solid fa-circle-check" style={{ color: "var(--t360-teal)", fontSize: 20 }} />
        <span style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--gray-900)" }}>
          Reply sent to {m.email}.
        </span>
        <button type="button" onClick={onClose} style={{ marginLeft: "auto", appearance: "none", border: "none", background: "none", color: "var(--t360-blue)", fontWeight: 600, cursor: "pointer", font: "inherit" }}>
          Done
        </button>
      </div>
    );
  }

  return (
    <div style={{ marginTop: 24, border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", padding: 18, background: "var(--gray-50)", display: "grid", gap: 14 }}>
      <Input label="To" value={m.email} readOnly />
      <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <label style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14, color: "var(--gray-800)" }}>Message</label>
        <textarea
          value={bodyText}
          onChange={(e) => setBodyText(e.target.value)}
          rows={8}
          style={{
            fontFamily: "var(--font-body)",
            fontSize: 15,
            color: "var(--gray-900)",
            padding: "12px 15px",
            borderRadius: "var(--radius-md)",
            border: "1.5px solid var(--border-default)",
            outline: "none",
            background: "#fff",
            width: "100%",
            resize: "vertical",
          }}
        />
      </div>
      {status === "error" && <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--error)", margin: 0 }}>{error}</p>}
      <div style={{ display: "flex", gap: 12 }}>
        <Button variant="primary" onClick={send} disabled={status === "sending"} iconLeft={<i className="fa-solid fa-paper-plane" />}>
          {status === "sending" ? "Sending…" : "Send reply"}
        </Button>
        <Button variant="secondary" onClick={onClose} disabled={status === "sending"}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, letterSpacing: ".05em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 5px" }}>
        {label}
      </p>
      <div style={{ fontFamily: "var(--font-body)", fontSize: 15.5, color: "var(--gray-900)", margin: 0 }}>{value}</div>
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
