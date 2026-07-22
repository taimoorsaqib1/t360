"use client";

import React from "react";
import type { LandingPageBlock } from "@/lib/events";
import { compressImageToDataUrl } from "@/lib/image";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { blockLabel } from "./blockDefs";

const label: React.CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 12.5, color: "var(--gray-800)", display: "block", marginBottom: 6 };
const input: React.CSSProperties = { width: "100%", fontFamily: "var(--font-body)", fontSize: 13.5, padding: "8px 11px", borderRadius: 8, border: "1.5px solid var(--border-default)", outline: "none", background: "#fff" };

const SYNCED_NOTE: Record<string, string> = {
  title: "This text is pulled live from your Event's Title field. Edit it in Event basics.",
  description: "This text is pulled live from your Event's Description field. Edit it in Event basics.",
  image: "This image is pulled live from your Event's image. Replace it in Event basics.",
  location: "Pulled live from your Event's location.",
  start_date: "Pulled live from your Event's start date.",
  date_time: "Pulled live from your Event's date and time.",
  price: "Calculated live from your Event's active tickets.",
  event_link: "Links to this event's registration page.",
};

/* Inline settings panel that replaces the palette while a block is selected. */
export function BlockSettings({ block, onSettings, onContent, onClose }: {
  block: LandingPageBlock;
  onSettings: (patch: Record<string, unknown>) => void;
  onContent: (html: string) => void;
  onClose: () => void;
}) {
  const g = <T,>(k: string, d: T): T => (block.settings?.[k] ?? d) as T;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--gray-900)", margin: 0 }}>{blockLabel(block.type)} settings</h3>
        <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", fontSize: 15, color: "var(--text-muted)" }}><i className="fa-solid fa-xmark" /></button>
      </div>

      {block.isSynced && SYNCED_NOTE[block.type] && (
        <p style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: 8, padding: "9px 11px", margin: 0, lineHeight: 1.5 }}>
          <i className="fa-solid fa-bolt" style={{ color: "var(--t360-blue)", marginRight: 6 }} />{SYNCED_NOTE[block.type]}
        </p>
      )}

      {/* Alignment (most blocks) */}
      {["title", "description", "image", "location", "start_date", "date_time", "price", "event_link", "standard_image", "button"].includes(block.type) && (
        <Setting name="Alignment"><AlignPicker value={g("align", "left")} onChange={(v) => onSettings({ align: v })} /></Setting>
      )}

      {/* Font size */}
      {["title", "description", "start_date", "price"].includes(block.type) && (
        <Setting name="Font size">
          <input type="number" min={10} max={72} value={g("fontSize", 18)} onChange={(e) => onSettings({ fontSize: Number(e.target.value) || 18 })} style={{ ...input, width: 90 }} />
        </Setting>
      )}

      {/* Color (text-ish synced blocks) */}
      {["title", "description", "start_date", "date_time", "price"].includes(block.type) && (
        <Setting name="Color"><Color value={g("color", "#0f172a")} onChange={(v) => onSettings({ color: v })} /></Setting>
      )}

      {/* Image (synced) width */}
      {block.type === "image" && (
        <Setting name="Max width (px)"><input type="number" min={200} max={1000} value={g("maxWidth", 800)} onChange={(e) => onSettings({ maxWidth: Number(e.target.value) || 800 })} style={{ ...input, width: 110 }} /></Setting>
      )}

      {/* Location */}
      {block.type === "location" && (
        <Toggle checked={g("showMap", true)} onChange={(v) => onSettings({ showMap: v })} label="Show map link" />
      )}

      {/* Start date format */}
      {block.type === "start_date" && (
        <Setting name="Date format">
          <select value={g("dateFormat", "long")} onChange={(e) => onSettings({ dateFormat: e.target.value })} style={{ ...input, cursor: "pointer" }}>
            <option value="short">Jul 07</option>
            <option value="long">July 7, 2026</option>
          </select>
        </Setting>
      )}

      {/* Price */}
      {block.type === "price" && (
        <Toggle checked={g("startingOnly", false)} onChange={(v) => onSettings({ startingOnly: v })} label="Show starting price only" />
      )}

      {/* Event link / Button */}
      {(block.type === "event_link" || block.type === "button") && (
        <>
          <Setting name="Button text">
            <input value={block.type === "event_link" ? g("label", "Register") : (block.content ?? "Button")} onChange={(e) => (block.type === "event_link" ? onSettings({ label: e.target.value }) : onContent(e.target.value))} style={input} />
          </Setting>
          {block.type === "button" && (
            <Setting name="Link URL"><input value={g("url", "https://")} onChange={(e) => onSettings({ url: e.target.value })} style={input} /></Setting>
          )}
          <Setting name="Button color"><Color value={g("color", block.type === "event_link" ? "#F06C22" : "#2554A5")} onChange={(v) => onSettings({ color: v })} /></Setting>
          <Setting name="Size">
            <select value={g("size", "md")} onChange={(e) => onSettings({ size: e.target.value })} style={{ ...input, cursor: "pointer" }}>
              <option value="sm">Small</option><option value="md">Medium</option><option value="lg">Large</option>
            </select>
          </Setting>
        </>
      )}

      {/* Text (rich) */}
      {block.type === "text" && (
        <div>
          <span style={label}>Text</span>
          <RichTextEditor value={block.content ?? ""} onChange={onContent} />
        </div>
      )}

      {/* Standard image */}
      {block.type === "standard_image" && (
        <>
          <ImageUpload value={g("src", "")} onChange={(v) => onSettings({ src: v })} />
          <Setting name="Alt text"><input value={g("alt", "")} onChange={(e) => onSettings({ alt: e.target.value })} style={input} /></Setting>
          <Setting name="Max width (px)"><input type="number" min={200} max={1000} value={g("maxWidth", 800)} onChange={(e) => onSettings({ maxWidth: Number(e.target.value) || 800 })} style={{ ...input, width: 110 }} /></Setting>
          <Setting name="Link URL (optional)"><input value={g("url", "")} onChange={(e) => onSettings({ url: e.target.value })} style={input} placeholder="https://" /></Setting>
        </>
      )}

      {/* Divider */}
      {block.type === "divider" && (
        <>
          <Setting name="Color"><Color value={g("color", "#e2e8f0")} onChange={(v) => onSettings({ color: v })} /></Setting>
          <Setting name="Thickness (px)"><input type="number" min={1} max={12} value={g("thickness", 1)} onChange={(e) => onSettings({ thickness: Number(e.target.value) || 1 })} style={{ ...input, width: 90 }} /></Setting>
          <Setting name="Style">
            <select value={g("style", "solid")} onChange={(e) => onSettings({ style: e.target.value })} style={{ ...input, cursor: "pointer" }}>
              <option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option>
            </select>
          </Setting>
        </>
      )}

      {/* Spacer */}
      {block.type === "spacer" && (
        <Setting name="Height (px)"><input type="number" min={4} max={200} value={g("height", 24)} onChange={(e) => onSettings({ height: Number(e.target.value) || 24 })} style={{ ...input, width: 100 }} /></Setting>
      )}

      {/* Video */}
      {block.type === "video" && (
        <Setting name="Video URL"><input value={g("url", "")} onChange={(e) => onSettings({ url: e.target.value })} style={input} placeholder="YouTube or Vimeo link" /></Setting>
      )}
    </div>
  );
}

function Setting({ name, children }: { name: string; children: React.ReactNode }) {
  return <div><span style={label}>{name}</span>{children}</div>;
}
function AlignPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: "inline-flex", gap: 4, background: "var(--gray-100)", borderRadius: 8, padding: 3 }}>
      {(["left", "center", "right"] as const).map((a) => (
        <button key={a} type="button" onClick={() => onChange(a)} title={a} style={{ width: 34, height: 30, border: "none", cursor: "pointer", borderRadius: 6, background: value === a ? "#fff" : "transparent", color: value === a ? "var(--t360-blue)" : "var(--text-muted)", boxShadow: value === a ? "var(--shadow-sm)" : "none" }}>
          <i className={`fa-solid fa-align-${a}`} style={{ fontSize: 12 }} />
        </button>
      ))}
    </div>
  );
}
function Color({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <input type="color" value={value.startsWith("#") ? value : "#0f172a"} onChange={(e) => onChange(e.target.value)} style={{ width: 40, height: 32, border: "1.5px solid var(--border-default)", borderRadius: 8, cursor: "pointer", background: "#fff" }} />
      <span style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)" }}>{value}</span>
    </div>
  );
}
function Toggle({ checked, onChange, label: lbl }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--gray-800)" }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ width: 16, height: 16, accentColor: "var(--t360-blue)" }} />{lbl}
    </label>
  );
}
function ImageUpload({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    try { onChange(await compressImageToDataUrl(file, { maxWidth: 1200, maxBytes: 800_000 })); } catch { /* ignore */ } finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  }
  return (
    <div>
      <span style={label}>Image</span>
      <input ref={ref} type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} style={{ display: "none" }} />
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" style={{ width: "100%", borderRadius: 8, marginBottom: 8, display: "block" }} />
      )}
      <button type="button" onClick={() => ref.current?.click()} style={{ ...input, cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--t360-blue)", textAlign: "center" }}>
        <i className="fa-solid fa-upload" style={{ marginRight: 7 }} />{busy ? "Processing..." : value ? "Replace image" : "Upload image"}
      </button>
    </div>
  );
}
