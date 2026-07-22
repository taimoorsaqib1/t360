"use client";

import React from "react";
import { Button } from "@/components/core/Button";
import { ARTICLE_CSS } from "@/lib/blog-helpers";
import { compressImageToDataUrl } from "@/lib/image";

/* A lightweight, dependency-free rich-text editor built on a contentEditable
   surface. Outputs HTML that renders identically on the public article via the
   shared .t360-article styles. Toolbar covers headings, inline formatting,
   lists, quote, code, link, image, divider, callouts, and video embeds. */

interface Props {
  value: string;
  onChange: (html: string) => void;
  /** Distance (px) from the top the sticky toolbar should stop at, e.g. to clear
      a page header bar above it. Defaults to 0. */
  stickyOffset?: number;
}

function toEmbed(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

// Tags we keep when pasting; everything else is unwrapped to plain content so
// pasted text inherits the editor's own styling (no stray font sizes/colors).
const ALLOWED_TAGS = new Set([
  "P", "BR", "H2", "H3", "H4", "B", "STRONG", "I", "EM", "U", "S", "STRIKE",
  "A", "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "CODE", "IMG", "HR",
]);
const HEADING_MAP: Record<string, string> = { H1: "h2", H2: "h2", H3: "h3", H4: "h4", H5: "h4", H6: "h4" };

function renameTag(el: HTMLElement, tag: string): HTMLElement {
  const next = el.ownerDocument.createElement(tag);
  while (el.firstChild) next.appendChild(el.firstChild);
  el.replaceWith(next);
  return next;
}
function unwrap(el: HTMLElement) {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

/** Preset swatches for the text-colour picker (brand palette + common colours). */
const TEXT_COLORS = [
  "#1b2430", "#4b5563", "#8a94a6", "#ffffff", "#2554A5", "#1CBAA9",
  "#F06C22", "#b3261e", "#1a7f52", "#7c3aed", "#d97706", "#0ea5e9",
];

/** Strips inline styles, classes, and unknown tags from pasted HTML. */
function sanitizePastedHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");

  const walk = (node: Node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        let el = child as HTMLElement;
        walk(el); // depth-first so children are clean before we decide on el
        if (HEADING_MAP[el.tagName]) el = renameTag(el, HEADING_MAP[el.tagName]);
        // Drop every attribute except the few we explicitly allow.
        Array.from(el.attributes).forEach((a) => {
          const keep =
            (el.tagName === "A" && a.name === "href") ||
            (el.tagName === "IMG" && (a.name === "src" || a.name === "alt"));
          if (!keep) el.removeAttribute(a.name);
        });
        if (!ALLOWED_TAGS.has(el.tagName)) unwrap(el);
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.parentNode?.removeChild(child);
      }
    });
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

export function RichTextEditor({ value, onChange, stickyOffset = 0 }: Props) {
  const ref = React.useRef<HTMLDivElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const savedRange = React.useRef<Range | null>(null);
  const editRef = React.useRef<HTMLElement | null>(null); // embed being edited, if any
  const [uploading, setUploading] = React.useState(false);
  const [htmlOpen, setHtmlOpen] = React.useState(false);
  const [htmlDraft, setHtmlDraft] = React.useState("");
  const [colorOpen, setColorOpen] = React.useState(false);
  const [lastColor, setLastColor] = React.useState("#2554A5");

  // Live formatting state of the current selection so toolbar buttons can show
  // what's already applied (and block buttons know whether to toggle off).
  const [fmt, setFmt] = React.useState({
    block: "p", bold: false, italic: false, underline: false, strike: false, ul: false, ol: false,
  });

  const refreshFmt = React.useCallback(() => {
    const el = ref.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return;
    try {
      setFmt({
        block: (document.queryCommandValue("formatBlock") || "p").toLowerCase(),
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strike: document.queryCommandState("strikeThrough"),
        ul: document.queryCommandState("insertUnorderedList"),
        ol: document.queryCommandState("insertOrderedList"),
      });
    } catch {
      /* queryCommand can throw if focus is elsewhere; ignore */
    }
  }, []);

  React.useEffect(() => {
    document.addEventListener("selectionchange", refreshFmt);
    return () => document.removeEventListener("selectionchange", refreshFmt);
  }, [refreshFmt]);

  // Sync external value in (e.g. loading an existing post) without clobbering
  // the caret while the user is actively typing.
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerHTML !== value) {
      el.innerHTML = value || "";
      // Treat HTML embeds as single non-editable blocks so a click edits the
      // source (below) instead of letting the caret mangle the rendered output.
      el.querySelectorAll(".html-embed").forEach((n) => ((n as HTMLElement).contentEditable = "false"));
    }
  }, [value]);

  const emit = () => onChange(ref.current?.innerHTML ?? "");

  const exec = (command: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    emit();
    refreshFmt();
  };
  const insert = (html: string) => {
    ref.current?.focus();
    document.execCommand("insertHTML", false, html);
    emit();
    refreshFmt();
  };

  // Toggle: applying the block you're already in reverts to a normal paragraph.
  const block = (tag: string) => exec("formatBlock", fmt.block === tag ? "p" : tag);

  // Font size in px. execCommand("fontSize") only supports legacy 1–7, so we
  // tag the selection with size 7, then rewrite those <font> nodes to spans
  // carrying an inline px font-size (which renders the same on the public page).
  const applyFontSize = (px: number) => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const range = savedRange.current;
    // Restore a saved selection if focus/the dropdown collapsed the live one.
    if (range && el.contains(range.commonAncestorContainer) && (!sel || sel.isCollapsed)) {
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    document.execCommand("styleWithCSS", false, "false");
    document.execCommand("fontSize", false, "7");
    el.querySelectorAll('font[size="7"]').forEach((f) => {
      const span = document.createElement("span");
      span.style.fontSize = `${px}px`;
      while (f.firstChild) span.appendChild(f.firstChild);
      f.replaceWith(span);
    });
    emit();
  };
  // Colour the current selection. styleWithCSS makes execCommand emit an inline
  // `style="color:…"` span (safe for the public page) instead of a <font> tag.
  // Passing null clears the colour back to the default (inherit).
  const applyColor = (color: string | null) => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const range = savedRange.current;
    if (range && el.contains(range.commonAncestorContainer) && (!sel || sel.isCollapsed)) {
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand("foreColor", false, color ?? "inherit");
    document.execCommand("styleWithCSS", false, "false");
    emit();
    refreshFmt();
  };
  const currentFontSize = (): number => {
    const sel = window.getSelection();
    const node = sel?.anchorNode;
    const elx = node ? (node.nodeType === 3 ? node.parentElement : (node as HTMLElement)) : null;
    return elx ? Math.round(parseFloat(getComputedStyle(elx).fontSize)) || 16 : 16;
  };
  const stepFontSize = (delta: number) => applyFontSize(Math.max(8, Math.min(96, currentFontSize() + delta)));

  // Strip formatting from the selection and make it a normal paragraph.
  const clearFormatting = () => {
    ref.current?.focus();
    document.execCommand("removeFormat");
    document.execCommand("formatBlock", false, "p");
    emit();
    refreshFmt();
  };

  // Clean styles off anything pasted in so it matches the editor.
  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const html = e.clipboardData.getData("text/html");
    const text = e.clipboardData.getData("text/plain");
    e.preventDefault();
    if (html) {
      document.execCommand("insertHTML", false, sanitizePastedHtml(html));
    } else {
      document.execCommand("insertText", false, text);
    }
    emit();
  };

  const addLink = () => {
    const url = window.prompt("Link URL");
    if (url) exec("createLink", url);
  };
  const addImage = () => {
    const url = window.prompt("Image URL (paste a public link)");
    if (url) insert(`<img src="${url}" alt="" />`);
  };

  // Remember where the caret is before the file dialog steals focus.
  const captureSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && ref.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0).cloneRange();
    } else {
      savedRange.current = null;
    }
  };
  const uploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      // Inline images live inside the post's HTML, so keep them lean.
      const url = await compressImageToDataUrl(file, { maxWidth: 1100, maxBytes: 420_000 });
      const el = ref.current;
      const img = document.createElement("img");
      img.src = url;
      img.alt = "";
      const range = savedRange.current;
      if (el && range && el.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        range.insertNode(img);
        range.setStartAfter(img);
        range.collapse(true);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      } else if (el) {
        el.appendChild(img);
      }
      emit();
    } catch (ex) {
      window.alert(ex instanceof Error ? ex.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  const addVideo = () => {
    const url = window.prompt("YouTube or Vimeo URL");
    if (!url) return;
    const embed = toEmbed(url);
    if (!embed) {
      window.alert("Couldn't read that as a YouTube or Vimeo link.");
      return;
    }
    insert(`<div class="video-embed"><iframe src="${embed}" allowfullscreen loading="lazy"></iframe></div><p><br/></p>`);
  };
  const addCallout = (variant: "info" | "tip" | "warning") => {
    const icon = variant === "warning" ? "⚠️" : variant === "tip" ? "💡" : "ℹ️";
    insert(`<div class="callout callout-${variant}"><span>${icon}</span><span>Write your ${variant} here…</span></div><p><br/></p>`);
  };

  // Open a new (blank) embed from the toolbar.
  const openNewEmbed = () => {
    editRef.current = null;
    setHtmlDraft("");
    setHtmlOpen(true);
  };

  // Click an existing embed to edit its source instead of the rendered output.
  const onEditorClick = (e: React.MouseEvent) => {
    const embed = (e.target as HTMLElement).closest?.(".html-embed") as HTMLElement | null;
    if (embed && ref.current?.contains(embed)) {
      editRef.current = embed;
      setHtmlDraft(embed.innerHTML);
      setHtmlOpen(true);
    }
  };

  const closeEmbed = () => {
    editRef.current = null;
    setHtmlDraft("");
    setHtmlOpen(false);
  };

  // Insert a new embed or update the one being edited. Renders live here and
  // on the public page. Saving an empty box while editing removes the block.
  const saveHtmlEmbed = () => {
    const code = htmlDraft.trim();
    const editing = editRef.current;

    if (editing) {
      if (code) {
        editing.innerHTML = code;
        editing.contentEditable = "false";
      } else {
        editing.remove();
      }
      emit();
      closeEmbed();
      return;
    }

    if (!code) {
      closeEmbed();
      return;
    }

    const el = ref.current;
    if (el) {
      el.focus();
      const sel = window.getSelection();
      const range = savedRange.current;
      if (range && el.contains(range.commonAncestorContainer)) {
        sel?.removeAllRanges();
        sel?.addRange(range);
      } else {
        const end = document.createRange();
        end.selectNodeContents(el);
        end.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(end);
      }
      document.execCommand("insertHTML", false, `<div class="html-embed" contenteditable="false">${code}</div><p><br/></p>`);
      emit();
    }
    closeEmbed();
  };

  return (
    <div style={{ border: "1.5px solid var(--border-default)", borderRadius: "var(--radius-lg)", background: "#fff" }}>
      <style>{ARTICLE_CSS}</style>
      <input ref={fileRef} type="file" accept="image/*" onChange={uploadImage} style={{ display: "none" }} />

      {/* Toolbar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 4,
          padding: "8px 10px",
          borderBottom: "1px solid var(--border-subtle)",
          borderTopLeftRadius: "var(--radius-lg)",
          borderTopRightRadius: "var(--radius-lg)",
          background: "var(--gray-50)",
          position: "sticky",
          top: stickyOffset,
          zIndex: 5,
        }}
      >
        <Group>
          <Tool label="Paragraph" active={["p", "div", ""].includes(fmt.block)} onClick={() => block("p")}>¶</Tool>
          <Tool label="Heading 2" active={fmt.block === "h2"} onClick={() => block("h2")}>H2</Tool>
          <Tool label="Heading 3" active={fmt.block === "h3"} onClick={() => block("h3")}>H3</Tool>
          <Tool label="Heading 4" active={fmt.block === "h4"} onClick={() => block("h4")}>H4</Tool>
        </Group>
        <Divider />
        <Group>
          <Tool label="Decrease text size" onMouseDown={captureSelection} onClick={() => stepFontSize(-1)}>
            <span style={{ fontSize: 11 }}>A</span><i className="fa-solid fa-minus" style={{ fontSize: 9, marginLeft: 1 }} />
          </Tool>
          <select
            title="Text size (px)"
            value=""
            onMouseDown={captureSelection}
            onChange={(e) => {
              if (e.target.value) applyFontSize(Number(e.target.value));
              e.currentTarget.selectedIndex = 0;
            }}
            style={{
              height: 32,
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
              background: "#fff",
              color: "var(--gray-800)",
              fontFamily: "var(--font-display)",
              fontWeight: 600,
              fontSize: 13,
              padding: "0 6px",
              cursor: "pointer",
            }}
          >
            <option value="">Size</option>
            {[12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64].map((s) => (
              <option key={s} value={s}>{s}px</option>
            ))}
          </select>
          <Tool label="Increase text size" onMouseDown={captureSelection} onClick={() => stepFontSize(1)}>
            <span style={{ fontSize: 15 }}>A</span><i className="fa-solid fa-plus" style={{ fontSize: 9, marginLeft: 1 }} />
          </Tool>
        </Group>
        <Divider />
        <Group>
          <Tool label="Bold" active={fmt.bold} onClick={() => exec("bold")}><b>B</b></Tool>
          <Tool label="Italic" active={fmt.italic} onClick={() => exec("italic")}><i>I</i></Tool>
          <Tool label="Underline" active={fmt.underline} onClick={() => exec("underline")}><u>U</u></Tool>
          <Tool label="Strikethrough" active={fmt.strike} onClick={() => exec("strikeThrough")}><s>S</s></Tool>
          <span style={{ position: "relative", display: "inline-flex" }}>
            <Tool
              label="Text color"
              onMouseDown={captureSelection}
              onClick={() => setColorOpen((o) => !o)}
            >
              <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1 }}>
                <span style={{ fontWeight: 800, fontSize: 13 }}>A</span>
                <span style={{ width: 16, height: 3, borderRadius: 2, background: lastColor, marginTop: 2 }} />
              </span>
            </Tool>
            {colorOpen && (
              <>
                <div onMouseDown={() => setColorOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
                <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 21, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", padding: 10, width: 176 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        title={c}
                        onMouseDown={(e) => { e.preventDefault(); applyColor(c); setLastColor(c); setColorOpen(false); }}
                        style={{ width: 22, height: 22, borderRadius: 5, background: c, border: "1px solid rgba(0,0,0,.12)", cursor: "pointer", padding: 0 }}
                      />
                    ))}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--border-subtle)" }}>
                    <label title="Custom color" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 12, color: "var(--gray-800)" }}>
                      <input type="color" value={lastColor} onMouseDown={captureSelection} onChange={(e) => { applyColor(e.target.value); setLastColor(e.target.value); }} style={{ width: 26, height: 26, padding: 0, border: "1px solid var(--border-subtle)", borderRadius: 5, background: "#fff", cursor: "pointer" }} />
                      Custom
                    </label>
                    <button type="button" onMouseDown={(e) => { e.preventDefault(); applyColor(null); setColorOpen(false); }} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--t360-blue)" }}>
                      Reset
                    </button>
                  </div>
                </div>
              </>
            )}
          </span>
          <Tool label="Clear formatting (make normal text)" onClick={clearFormatting}><i className="fa-solid fa-text-slash" /></Tool>
        </Group>
        <Divider />
        <Group>
          <Tool label="Bullet list" active={fmt.ul} onClick={() => exec("insertUnorderedList")}><i className="fa-solid fa-list-ul" /></Tool>
          <Tool label="Numbered list" active={fmt.ol} onClick={() => exec("insertOrderedList")}><i className="fa-solid fa-list-ol" /></Tool>
          <Tool label="Quote" active={fmt.block === "blockquote"} onClick={() => block("blockquote")}><i className="fa-solid fa-quote-right" /></Tool>
          <Tool label="Code block" active={fmt.block === "pre"} onClick={() => block("pre")}><i className="fa-solid fa-code" /></Tool>
        </Group>
        <Divider />
        <Group>
          <Tool label="Link" onClick={addLink}><i className="fa-solid fa-link" /></Tool>
          <Tool
            label={uploading ? "Uploading…" : "Upload image"}
            onMouseDown={captureSelection}
            onClick={() => fileRef.current?.click()}
          >
            <i className={uploading ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-arrow-up-from-bracket"} />
          </Tool>
          <Tool label="Image by URL" onClick={addImage}><i className="fa-solid fa-image" /></Tool>
          <Tool label="Video embed" onClick={addVideo}><i className="fa-solid fa-video" /></Tool>
          <Tool
            label="Embed HTML (renders as output)"
            onMouseDown={captureSelection}
            onClick={openNewEmbed}
          >
            <i className="fa-solid fa-laptop-code" />
          </Tool>
          <Tool label="Divider" onClick={() => insert("<hr/>")}><i className="fa-solid fa-minus" /></Tool>
        </Group>
        <Divider />
        <Group>
          <Tool label="Info callout" onClick={() => addCallout("info")}>ℹ️</Tool>
          <Tool label="Tip callout" onClick={() => addCallout("tip")}>💡</Tool>
          <Tool label="Warning callout" onClick={() => addCallout("warning")}>⚠️</Tool>
        </Group>
      </div>

      {/* Editable surface */}
      <div
        ref={ref}
        className="t360-article"
        contentEditable
        suppressContentEditableWarning
        onInput={emit}
        onBlur={emit}
        onPaste={onPaste}
        onClick={onEditorClick}
        data-placeholder="Start writing your post…  Use the toolbar to add headings, images, callouts, and more."
        style={{
          minHeight: 360,
          padding: "24px 26px",
          outline: "none",
        }}
      />
      <style>{`
        .t360-article[contenteditable]:empty:before { content: attr(data-placeholder); color: var(--text-muted); }
        .t360-article[contenteditable] { caret-color: var(--t360-blue); }
        .t360-article[contenteditable] .html-embed { position: relative; cursor: pointer; border-radius: 8px; outline: 2px solid transparent; outline-offset: 2px; transition: outline-color var(--dur-fast); }
        .t360-article[contenteditable] .html-embed:hover { outline-color: var(--t360-blue); }
        .t360-article[contenteditable] .html-embed:hover::after { content: "✎ Click to edit HTML"; position: absolute; top: 6px; right: 6px; background: var(--t360-blue); color: #fff; font-family: var(--font-display); font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 6px; pointer-events: none; z-index: 1; }
      `}</style>

      {htmlOpen && (
        <HtmlEmbedModal
          value={htmlDraft}
          editing={Boolean(editRef.current)}
          onChange={setHtmlDraft}
          onInsert={saveHtmlEmbed}
          onCancel={closeEmbed}
        />
      )}
    </div>
  );
}

function HtmlEmbedModal({
  value,
  editing,
  onChange,
  onInsert,
  onCancel,
}: {
  value: string;
  editing: boolean;
  onChange: (v: string) => void;
  onInsert: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      onMouseDown={onCancel}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(13,42,94,.45)",
        display: "grid",
        placeItems: "center",
        padding: 20,
      }}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          width: "min(720px, 100%)",
          maxHeight: "90vh",
          background: "#fff",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-lg)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Scrollable body */}
        <div style={{ padding: "24px 24px 8px", overflowY: "auto", display: "grid", gap: 14 }}>
          <div>
            <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 19, color: "var(--gray-900)", margin: 0 }}>
              {editing ? "Edit HTML" : "Embed HTML"}
            </h3>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-muted)", margin: "6px 0 0" }}>
              {editing
                ? "Edit the HTML/CSS below. Clearing the box and saving removes this block."
                : "Paste raw HTML/CSS. It will render as output in the article, not show as code."}
            </p>
          </div>
          <textarea
            autoFocus
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={'<div style="background:#F5F5F5;border-left:4px solid #F06C22;padding:16px">\n  <p>Thank you.</p>\n</div>'}
            spellCheck={false}
            rows={8}
            style={{
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 13.5,
              lineHeight: 1.6,
              color: "var(--gray-900)",
              padding: "14px 16px",
              borderRadius: "var(--radius-md)",
              border: "1.5px solid var(--border-default)",
              outline: "none",
              background: "var(--gray-50)",
              width: "100%",
              resize: "vertical",
            }}
          />
          {value.trim() && (
            <div>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, letterSpacing: ".05em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 6px" }}>
                Live preview
              </p>
              <div
                style={{
                  border: "1px dashed var(--border-default)",
                  borderRadius: "var(--radius-md)",
                  padding: 16,
                  background: "#fff",
                  maxHeight: 180,
                  overflow: "auto",
                }}
                dangerouslySetInnerHTML={{ __html: value }}
              />
            </div>
          )}
        </div>
        {/* Sticky action bar — always visible, never scrolls away */}
        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", padding: "14px 24px", borderTop: "1px solid var(--border-subtle)", background: "#fff", flex: "none" }}>
          <Button variant="secondary" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" type="button" onClick={onInsert} disabled={!editing && !value.trim()}>
            {editing ? "Save changes" : "Insert"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Tool({ label, onClick, onMouseDown, active = false, children }: { label: string; onClick: () => void; onMouseDown?: () => void; active?: boolean; children: React.ReactNode }) {
  const [hover, setHover] = React.useState(false);
  // Active = this formatting is applied at the cursor. Hover previews the same
  // highlight; active keeps it lit so the toolbar mirrors the selection.
  const lit = hover || active;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      // preventDefault on mousedown keeps the editor's text selection intact
      onMouseDown={(e) => { e.preventDefault(); onMouseDown?.(); }}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        minWidth: 32,
        height: 32,
        padding: "0 8px",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--font-display)",
        fontSize: 14,
        fontWeight: 600,
        color: lit ? "#fff" : "var(--gray-800)",
        background: active ? "var(--t360-blue)" : hover ? "var(--blue-400)" : "transparent",
        border: `1px solid ${active ? "var(--t360-blue)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-sm)",
        cursor: "pointer",
        transition: "background var(--dur-fast), color var(--dur-fast), border-color var(--dur-fast)",
      }}
    >
      {children}
    </button>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "inline-flex", gap: 4 }}>{children}</div>;
}

function Divider() {
  return <span style={{ width: 1, alignSelf: "stretch", background: "var(--border-subtle)", margin: "2px 4px" }} />;
}
