"use client";

import React from "react";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { ImageUploadButton } from "@/components/editor/ImageUploadButton";
import { TextInput, ColorField } from "./ui";
import type { EmailElement } from "@/lib/email-render";

const miniLabel: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, color: "var(--gray-800)", display: "block", marginBottom: 5 };
const selStyle: React.CSSProperties = { fontFamily: "var(--font-body)", fontSize: 13, padding: "7px 10px", borderRadius: 7, border: "1.5px solid var(--border-default)", background: "#fff" };
const monoInput: React.CSSProperties = { width: "100%", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12.5, padding: "10px 12px", borderRadius: 8, border: "1.5px solid var(--border-default)", outline: "none", resize: "vertical" };

/* Per-element spacing controls (top / bottom / side padding in px). */
function Spacing({ el: b, onPatch }: { el: EmailElement; onPatch: (d: Partial<EmailElement>) => void }) {
  const dpt = b.type === "footer" ? 14 : b.type === "buttons2" ? 6 : 8;
  const dpx = b.type === "buttons2" ? 8 : 16;
  const num = (v: number | undefined, d: number) => (v === undefined ? d : v);
  return (
    <div style={{ borderTop: "1px dashed var(--border-subtle)", paddingTop: 10 }}>
      <span style={miniLabel}>Spacing (px)</span>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <PadNum label="Top" value={num(b.padTop, dpt)} onChange={(v) => onPatch({ padTop: v })} />
        <PadNum label="Bottom" value={num(b.padBottom, dpt)} onChange={(v) => onPatch({ padBottom: v })} />
        <PadNum label="Sides" value={num(b.padX, dpx)} onChange={(v) => onPatch({ padX: v })} />
      </div>
    </div>
  );
}
function PadNum({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, color: "var(--text-muted)" }}>
      {label}
      <input type="number" min={0} max={80} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} style={{ width: 62, fontFamily: "var(--font-body)", fontSize: 13, padding: "6px 8px", borderRadius: 7, border: "1.5px solid var(--border-default)" }} />
    </label>
  );
}

function AlignRow({ val, on }: { val?: string; on: (v: "left" | "center" | "right") => void }) {
  return (
    <div style={{ display: "inline-flex", gap: 4 }}>
      {(["left", "center", "right"] as const).map((a) => (
        <button key={a} type="button" onClick={() => on(a)} style={{ width: 30, height: 28, borderRadius: 6, cursor: "pointer", border: `1.5px solid ${val === a ? "var(--t360-blue)" : "var(--border-default)"}`, background: val === a ? "var(--blue-50)" : "#fff", color: val === a ? "var(--t360-blue)" : "var(--text-muted)" }}>
          <i className={`fa-solid fa-align-${a}`} style={{ fontSize: 11 }} />
        </button>
      ))}
    </div>
  );
}

export function ElementEditor({ el, onPatch }: { el: EmailElement; onPatch: (d: Partial<EmailElement>) => void }) {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <ElementBody el={el} onPatch={onPatch} />
      {el.type !== "spacer" && <Spacing el={el} onPatch={onPatch} />}
    </div>
  );
}

function ElementBody({ el: b, onPatch }: { el: EmailElement; onPatch: (d: Partial<EmailElement>) => void }) {
  const [err, setErr] = React.useState("");
  switch (b.type) {
    case "heading":
      return (
        <div style={{ display: "grid", gap: 10 }}>
          <TextInput value={b.text || ""} onChange={(e) => onPatch({ text: e.target.value })} placeholder="Heading text" />
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <div><span style={miniLabel}>Size</span>
              <select value={b.level || 2} onChange={(e) => onPatch({ level: Number(e.target.value) as 1 | 2 | 3 })} style={selStyle}>
                <option value={1}>Large</option><option value={2}>Medium</option><option value={3}>Small</option>
              </select>
            </div>
            <div><span style={miniLabel}>Align</span><AlignRow val={b.align} on={(v) => onPatch({ align: v })} /></div>
            <div><span style={miniLabel}>Color</span><ColorField value={b.color || "#1b2430"} onChange={(v) => onPatch({ color: v })} /></div>
          </div>
        </div>
      );
    case "text":
      return (
        <div>
          <RichTextEditor value={b.html || ""} onChange={(html) => onPatch({ html })} />
          <div style={{ marginTop: 8 }}><span style={miniLabel}>Align</span><AlignRow val={b.align} on={(v) => onPatch({ align: v })} /></div>
        </div>
      );
    case "image":
      return (
        <div style={{ display: "grid", gap: 10 }}>
          {b.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.src} alt="" style={{ maxWidth: "100%", maxHeight: 140, borderRadius: 8, border: "1px solid var(--border-subtle)" }} />
          ) : (
            <div style={{ padding: 18, textAlign: "center", border: "1px dashed var(--border-default)", borderRadius: 8, color: "var(--text-muted)", fontSize: 13 }}>No image yet</div>
          )}
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <ImageUploadButton onPicked={(src) => onPatch({ src })} onError={setErr} compressOpts={{ maxBytes: 700 * 1024 }} label={b.src ? "Replace" : "Upload image"} />
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>or URL:</span>
          </div>
          <TextInput value={b.src?.startsWith("data:") ? "" : b.src || ""} onChange={(e) => onPatch({ src: e.target.value })} placeholder="https://image-url" />
          <TextInput value={b.href || ""} onChange={(e) => onPatch({ href: e.target.value })} placeholder="Link when clicked (optional)" />
          <TextInput value={b.alt || ""} onChange={(e) => onPatch({ alt: e.target.value })} placeholder="Alt text" />
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <div><span style={miniLabel}>Width {b.width || 100}%</span><input type="range" min={20} max={100} value={b.width || 100} onChange={(e) => onPatch({ width: Number(e.target.value) })} /></div>
            <div><span style={miniLabel}>Align</span><AlignRow val={b.align} on={(v) => onPatch({ align: v })} /></div>
          </div>
          {err && <span style={{ color: "#b3261e", fontSize: 12 }}>{err}</span>}
        </div>
      );
    case "button":
      return (
        <div style={{ display: "grid", gap: 10 }}>
          <TextInput value={b.label || ""} onChange={(e) => onPatch({ label: e.target.value })} placeholder="Button label" />
          <TextInput value={b.href || ""} onChange={(e) => onPatch({ href: e.target.value })} placeholder="https://link" />
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <div><span style={miniLabel}>Color</span><ColorField value={b.bg || "#2554A5"} onChange={(v) => onPatch({ bg: v })} /></div>
            <div><span style={miniLabel}>Align</span><AlignRow val={b.align} on={(v) => onPatch({ align: v })} /></div>
          </div>
        </div>
      );
    case "buttons2":
      return (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div style={{ display: "grid", gap: 8 }}>
            <span style={miniLabel}>Left button</span>
            <TextInput value={b.leftLabel || ""} onChange={(e) => onPatch({ leftLabel: e.target.value })} placeholder="Label" />
            <TextInput value={b.leftHref || ""} onChange={(e) => onPatch({ leftHref: e.target.value })} placeholder="Link" />
            <ColorField value={b.leftBg || "#2554A5"} onChange={(v) => onPatch({ leftBg: v })} />
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            <span style={miniLabel}>Right button</span>
            <TextInput value={b.rightLabel || ""} onChange={(e) => onPatch({ rightLabel: e.target.value })} placeholder="Label" />
            <TextInput value={b.rightHref || ""} onChange={(e) => onPatch({ rightHref: e.target.value })} placeholder="Link" />
            <ColorField value={b.rightBg || "#F06C22"} onChange={(v) => onPatch({ rightBg: v })} />
          </div>
        </div>
      );
    case "divider":
      return <div><span style={miniLabel}>Line color</span><ColorField value={b.color || "#e6e9ef"} onChange={(v) => onPatch({ color: v })} /></div>;
    case "spacer":
      return <div><span style={miniLabel}>Height {b.height || 24}px</span><input type="range" min={8} max={80} value={b.height || 24} onChange={(e) => onPatch({ height: Number(e.target.value) })} /></div>;
    case "html":
      return <textarea value={b.html || ""} onChange={(e) => onPatch({ html: e.target.value })} rows={6} style={monoInput} placeholder="<div>Your HTML</div>" />;
    case "video":
      return (
        <div style={{ display: "grid", gap: 10 }}>
          <TextInput value={b.href || ""} onChange={(e) => onPatch({ href: e.target.value })} placeholder="Video link (YouTube, Vimeo…)" />
          {b.poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.poster} alt="" style={{ maxWidth: "100%", maxHeight: 120, borderRadius: 8, border: "1px solid var(--border-subtle)" }} />
          ) : null}
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <ImageUploadButton onPicked={(poster) => onPatch({ poster })} onError={setErr} compressOpts={{ maxBytes: 500 * 1024 }} label="Upload thumbnail" />
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>or URL:</span>
          </div>
          <TextInput value={b.poster?.startsWith("data:") ? "" : b.poster || ""} onChange={(e) => onPatch({ poster: e.target.value })} placeholder="https://thumbnail-url" />
          <div><span style={miniLabel}>Align</span><AlignRow val={b.align} on={(v) => onPatch({ align: v })} /></div>
          {err && <span style={{ color: "#b3261e", fontSize: 12 }}>{err}</span>}
        </div>
      );
    case "social":
      return (
        <div style={{ display: "grid", gap: 8 }}>
          {(b.socials || []).map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input value={s.network} onChange={(e) => { const next = [...(b.socials || [])]; next[i] = { ...s, network: e.target.value }; onPatch({ socials: next }); }} placeholder="Network" style={{ ...selStyle, width: 110 }} />
              <TextInput value={s.href} onChange={(e) => { const next = [...(b.socials || [])]; next[i] = { ...s, href: e.target.value }; onPatch({ socials: next }); }} placeholder="https://link" />
              <button onClick={() => onPatch({ socials: (b.socials || []).filter((_, j) => j !== i) })} style={{ border: "none", background: "transparent", cursor: "pointer", color: "#b3261e" }}><i className="fa-solid fa-xmark" /></button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <button onClick={() => onPatch({ socials: [...(b.socials || []), { network: "Website", href: "https://" }] })} style={{ ...selStyle, cursor: "pointer" }}>+ Add network</button>
            <div><span style={miniLabel}>Align</span><AlignRow val={b.align} on={(v) => onPatch({ align: v })} /></div>
          </div>
        </div>
      );
    case "footer":
      return (
        <div style={{ display: "grid", gap: 10 }}>
          <TextInput value={b.company || ""} onChange={(e) => onPatch({ company: e.target.value })} placeholder="Company name" />
          <TextInput value={b.address || ""} onChange={(e) => onPatch({ address: e.target.value })} placeholder="Mailing address" />
          <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)" }}>An unsubscribe link is added automatically.</p>
        </div>
      );
    case "rss":
      return (
        <div style={{ display: "grid", gap: 8 }}>
          <TextInput value={b.text || ""} onChange={(e) => onPatch({ text: e.target.value })} placeholder="Section title" />
          {(b.items || []).map((it, i) => (
            <div key={i} style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <TextInput value={it.title} onChange={(e) => { const next = [...(b.items || [])]; next[i] = { ...it, title: e.target.value }; onPatch({ items: next }); }} placeholder="Title" />
              <TextInput value={it.href || ""} onChange={(e) => { const next = [...(b.items || [])]; next[i] = { ...it, href: e.target.value }; onPatch({ items: next }); }} placeholder="Link" />
              <button onClick={() => onPatch({ items: (b.items || []).filter((_, j) => j !== i) })} style={{ border: "none", background: "transparent", cursor: "pointer", color: "#b3261e" }}><i className="fa-solid fa-xmark" /></button>
            </div>
          ))}
          <button onClick={() => onPatch({ items: [...(b.items || []), { title: "New item", href: "https://" }] })} style={{ ...selStyle, cursor: "pointer", width: "fit-content" }}>+ Add item</button>
        </div>
      );
    case "countdown":
      return (
        <div style={{ display: "grid", gap: 10 }}>
          <TextInput value={b.text || ""} onChange={(e) => onPatch({ text: e.target.value })} placeholder="Label (e.g. Offer ends)" />
          <div><span style={miniLabel}>Target date & time</span><input type="datetime-local" value={toLocal(b.date)} onChange={(e) => onPatch({ date: e.target.value ? new Date(e.target.value).toISOString() : "" })} style={{ ...selStyle }} /></div>
          <div><span style={miniLabel}>Background</span><ColorField value={b.bg || "#0f1a2b"} onChange={(v) => onPatch({ bg: v })} /></div>
          <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)" }}>Email clients cannot run a live timer, so the target date is shown.</p>
        </div>
      );
    case "calendar":
      return (
        <div style={{ display: "grid", gap: 10 }}>
          <TextInput value={b.text || ""} onChange={(e) => onPatch({ text: e.target.value })} placeholder="Event name" />
          <div><span style={miniLabel}>Date & time</span><input type="datetime-local" value={toLocal(b.date)} onChange={(e) => onPatch({ date: e.target.value ? new Date(e.target.value).toISOString() : "" })} style={{ ...selStyle }} /></div>
          <TextInput value={b.location || ""} onChange={(e) => onPatch({ location: e.target.value })} placeholder="Location (optional)" />
          <div><span style={miniLabel}>Align</span><AlignRow val={b.align} on={(v) => onPatch({ align: v })} /></div>
        </div>
      );
    case "carousel":
      return (
        <div style={{ display: "grid", gap: 8 }}>
          {(b.images || []).map((im, i) => (
            <div key={i} style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <ImageUploadButton onPicked={(src) => { const next = [...(b.images || [])]; next[i] = { ...im, src }; onPatch({ images: next }); }} onError={setErr} compressOpts={{ maxBytes: 500 * 1024 }} label={im.src ? "Replace" : "Upload"} />
              <TextInput value={im.href || ""} onChange={(e) => { const next = [...(b.images || [])]; next[i] = { ...im, href: e.target.value }; onPatch({ images: next }); }} placeholder="Link (optional)" />
              <button onClick={() => onPatch({ images: (b.images || []).filter((_, j) => j !== i) })} style={{ border: "none", background: "transparent", cursor: "pointer", color: "#b3261e" }}><i className="fa-solid fa-xmark" /></button>
            </div>
          ))}
          <button onClick={() => onPatch({ images: [...(b.images || []), { src: "", href: "" }] })} style={{ ...selStyle, cursor: "pointer", width: "fit-content" }}>+ Add image</button>
          <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)" }}>Images stack vertically for email compatibility.</p>
          {err && <span style={{ color: "#b3261e", fontSize: 12 }}>{err}</span>}
        </div>
      );
    default:
      return null;
  }
}

function toLocal(iso?: string): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
