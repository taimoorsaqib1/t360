"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getEvent, listEvents, listTickets, getLandingPage, saveLandingPage, defaultLandingBlocks,
  type EventRecord, type Ticket, type LandingPageBlock, type BlockType,
} from "@/lib/events";
import { BlockView } from "@/components/events/BlockRenderer";
import { BlockSettings } from "./BlockSettings";
import { EVENT_BLOCKS, STANDARD_BLOCKS, newBlock, blockLabel, type PaletteItem } from "./blockDefs";

const CANVAS_W = 720;

export function LandingBuilder({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [event, setEvent] = React.useState<EventRecord | null>(null);
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [allEvents, setAllEvents] = React.useState<EventRecord[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  const [blocks, setBlocks] = React.useState<LandingPageBlock[]>([]);
  const [title, setTitle] = React.useState("");
  const [status, setStatus] = React.useState<"draft" | "active">("draft");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  // Undo / redo history of block snapshots.
  const [past, setPast] = React.useState<LandingPageBlock[][]>([]);
  const [future, setFuture] = React.useState<LandingPageBlock[][]>([]);

  // Drag state.
  const drag = React.useRef<{ kind: "new" | "move"; type?: BlockType; id?: string } | null>(null);
  const [dropIndex, setDropIndex] = React.useState<number | null>(null);
  const [changeOpen, setChangeOpen] = React.useState(false);

  const revRef = React.useRef(0);
  const [rev, setRev] = React.useState(0);
  const bump = () => { revRef.current += 1; setRev(revRef.current); };

  // ── Load ──
  React.useEffect(() => {
    let active = true;
    (async () => {
      const [ev, tk, lp, all] = await Promise.all([
        getEvent(eventId), listTickets(eventId).catch(() => []), getLandingPage(eventId), listEvents().catch(() => []),
      ]);
      if (!active) return;
      setEvent(ev);
      setTickets(tk);
      setAllEvents(all);
      if (lp) {
        setBlocks(lp.blocks || []);
        setTitle(lp.title || defaultTitle());
        setStatus(lp.status || "draft");
      } else {
        setBlocks(defaultLandingBlocks());
        setTitle(defaultTitle());
      }
      setLoaded(true);
    })().catch(() => setLoaded(true));
    return () => { active = false; };
  }, [eventId]);

  // ── Autosave (debounced) on any real change ──
  React.useEffect(() => {
    if (rev === 0) return;
    const t = setTimeout(async () => {
      try { await saveLandingPage(eventId, { title, blocks, status }); setSaved(true); setTimeout(() => setSaved(false), 1800); } catch { /* ignore */ }
    }, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev]);

  // ── Mutations (all go through commit for undo/redo) ──
  function commit(next: LandingPageBlock[]) {
    setPast((p) => [...p, blocks]);
    setFuture([]);
    setBlocks(next.map((b, i) => ({ ...b, order: i })));
    bump();
  }
  function undo() {
    setPast((p) => {
      if (!p.length) return p;
      const prev = p[p.length - 1];
      setFuture((f) => [blocks, ...f]);
      setBlocks(prev);
      bump();
      return p.slice(0, -1);
    });
  }
  function redo() {
    setFuture((f) => {
      if (!f.length) return f;
      const nx = f[0];
      setPast((p) => [...p, blocks]);
      setBlocks(nx);
      bump();
      return f.slice(1);
    });
  }

  const updateBlock = (id: string, patch: Partial<LandingPageBlock>) => commit(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const setBlockSettings = (id: string, sp: Record<string, unknown>) => {
    const b = blocks.find((x) => x.id === id);
    if (b) updateBlock(id, { settings: { ...b.settings, ...sp } });
  };
  const duplicateBlock = (id: string) => {
    const i = blocks.findIndex((b) => b.id === id);
    if (i < 0) return;
    const copy = { ...blocks[i], id: crypto.randomUUID().slice(0, 10), settings: { ...blocks[i].settings } };
    commit([...blocks.slice(0, i + 1), copy, ...blocks.slice(i + 1)]);
  };
  const deleteBlock = (id: string) => { commit(blocks.filter((b) => b.id !== id)); if (selected === id) { setSelected(null); setSettingsOpen(false); } };

  // ── Drag & drop ──
  function performDrop() {
    const d = drag.current;
    const at = dropIndex ?? blocks.length;
    if (d?.kind === "new" && d.type) {
      const nb = newBlock(d.type, at);
      commit([...blocks.slice(0, at), nb, ...blocks.slice(at)]);
    } else if (d?.kind === "move" && d.id) {
      const from = blocks.findIndex((b) => b.id === d.id);
      if (from >= 0) {
        const without = blocks.filter((b) => b.id !== d.id);
        const insert = at > from ? at - 1 : at;
        commit([...without.slice(0, insert), blocks[from], ...without.slice(insert)]);
      }
    }
    drag.current = null;
    setDropIndex(null);
  }
  function overBlock(e: React.DragEvent, i: number) {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    setDropIndex(e.clientY < r.top + r.height / 2 ? i : i + 1);
  }

  if (!loaded) return <div style={{ padding: 40, fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading...</div>;
  if (!event) return <div style={{ padding: 40, fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Event not found.</div>;

  const selBlock = blocks.find((b) => b.id === selected) || null;

  return (
    <div style={{ margin: "-8px 0" }}>
      {/* ── Top bar ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", paddingBottom: 14, borderBottom: "1px solid var(--border-subtle)" }}>
        <input value={title} onChange={(e) => { setTitle(e.target.value); bump(); }} aria-label="Page title" style={{ flex: 1, minWidth: 200, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--gray-900)", border: "1.5px solid transparent", borderRadius: 8, padding: "6px 10px", background: "transparent", outline: "none" }} onFocus={(e) => (e.currentTarget.style.borderColor = "var(--border-default)")} onBlur={(e) => (e.currentTarget.style.borderColor = "transparent")} />
        <span style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: saved ? "#1a7f52" : "var(--text-muted)", minWidth: 62, transition: "color .3s" }}>{saved ? "Saved ✓" : ""}</span>
        <IconBtn label="Undo" icon="fa-rotate-left" onClick={undo} disabled={!past.length} />
        <IconBtn label="Redo" icon="fa-rotate-right" onClick={redo} disabled={!future.length} />
        <a href={`/events/${event.slug}?preview=true`} target="_blank" rel="noreferrer" style={outlineBtn}>Preview</a>
        <button type="button" onClick={() => { setStatus("active"); bump(); }} style={filledBtn}>Save and activate</button>
        <Link href="/dashboard/events" style={{ ...iconOnly }} aria-label="Close"><i className="fa-solid fa-xmark" /></Link>
      </div>

      <div style={{ display: "flex", gap: 20, alignItems: "flex-start", paddingTop: 18 }}>
        {/* ── Left panel ── */}
        <div style={{ flex: "0 0 340px", maxWidth: 340, position: "sticky", top: 12 }}>
          <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", padding: 16, maxHeight: "calc(100vh - 150px)", overflowY: "auto" }}>
            {settingsOpen && selBlock ? (
              <BlockSettings
                block={selBlock}
                onSettings={(sp) => setBlockSettings(selBlock.id, sp)}
                onContent={(html) => updateBlock(selBlock.id, { content: html })}
                onClose={() => setSettingsOpen(false)}
              />
            ) : (
              <>
                <Link href={`/dashboard/events/${eventId}/edit`} style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--t360-blue)", textDecoration: "none" }}>
                  <i className="fa-solid fa-arrow-left" style={{ marginRight: 7, fontSize: 11 }} />Event Settings
                </Link>

                {/* Event summary */}
                <div style={{ display: "flex", gap: 11, alignItems: "center", margin: "14px 0", padding: "10px", background: "var(--gray-50)", borderRadius: "var(--radius-md)" }}>
                  <div style={{ width: 48, height: 48, borderRadius: 8, overflow: "hidden", flex: "none", background: "var(--blue-50)", display: "grid", placeItems: "center" }}>
                    {event.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={event.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : <i className="fa-solid fa-image" style={{ color: "var(--blue-100)" }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--gray-900)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{event.title || "Untitled Event"}</p>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10.5, padding: "2px 8px", borderRadius: "var(--radius-pill)", textTransform: "capitalize", ...(event.status === "active" ? { background: "#e6f6ef", color: "#1a7f52" } : { background: "var(--gray-100)", color: "var(--gray-800)" }) }}>{event.status}</span>
                  </div>
                </div>

                {/* Change event */}
                <div style={{ position: "relative", marginBottom: 16 }}>
                  <button type="button" onClick={() => setChangeOpen((o) => !o)} style={{ ...outlineBtn, width: "100%", justifyContent: "center", display: "flex" }}>Change event <i className="fa-solid fa-chevron-down" style={{ fontSize: 10, marginLeft: 6 }} /></button>
                  {changeOpen && (
                    <>
                      <div onClick={() => setChangeOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
                      <div style={{ position: "absolute", top: "108%", left: 0, right: 0, zIndex: 21, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", maxHeight: 240, overflowY: "auto" }}>
                        {allEvents.filter((e) => e.id !== eventId).map((e) => (
                          <button key={e.id} type="button" onClick={() => { setChangeOpen(false); router.push(`/dashboard/events/${e.id}/landing-page`); }} style={{ width: "100%", textAlign: "left", padding: "9px 12px", border: "none", background: "#fff", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13 }}>{e.title || "Untitled Event"}</button>
                        ))}
                        {allEvents.filter((e) => e.id !== eventId).length === 0 && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", padding: "10px 12px", margin: 0 }}>No other events.</p>}
                      </div>
                    </>
                  )}
                </div>

                <Palette title="Event blocks (synced)" items={EVENT_BLOCKS} onDragStart={(t) => (drag.current = { kind: "new", type: t })} />
                <Palette title="Standard" items={STANDARD_BLOCKS} onDragStart={(t) => (drag.current = { kind: "new", type: t })} />
              </>
            )}
          </div>
        </div>

        {/* ── Canvas ── */}
        <div style={{ flex: 1, minWidth: 0, display: "flex", justifyContent: "center" }}>
          <div
            onDragOver={(e) => { e.preventDefault(); if (dropIndex === null) setDropIndex(blocks.length); }}
            onDrop={performDrop}
            onClick={() => { setSelected(null); setSettingsOpen(false); }}
            style={{ width: CANVAS_W, maxWidth: "100%", minHeight: "calc(100vh - 160px)", background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)", padding: "40px 44px" }}
          >
            {blocks.length === 0 && (
              <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)", fontFamily: "var(--font-body)", fontSize: 14 }}>
                Drag blocks from the left to build your page.
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              {blocks.map((b, i) => (
                <React.Fragment key={b.id}>
                  {dropIndex === i && <DropLine />}
                  <div
                    onDragOver={(e) => overBlock(e, i)}
                    onClick={(e) => { e.stopPropagation(); setSelected(b.id); }}
                    style={{ position: "relative", padding: "10px 0" }}
                  >
                    {selected === b.id && (
                      <Toolbar
                        onMoveStart={() => (drag.current = { kind: "move", id: b.id })}
                        onMoveEnd={() => { drag.current = null; setDropIndex(null); }}
                        onSettings={() => setSettingsOpen(true)}
                        onDuplicate={() => duplicateBlock(b.id)}
                        onDelete={() => deleteBlock(b.id)}
                      />
                    )}
                    <div style={{ outline: selected === b.id ? "2px dashed var(--t360-blue)" : "2px dashed transparent", outlineOffset: 4, borderRadius: 4 }}>
                      <BlockView block={b} event={event} tickets={tickets} />
                    </div>
                  </div>
                </React.Fragment>
              ))}
              {dropIndex === blocks.length && <DropLine />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function defaultTitle(): string {
  return `Default Landing Page for Event created at ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`;
}

function DropLine() {
  return <div style={{ height: 3, background: "var(--t360-blue)", borderRadius: 2, margin: "2px 0" }} />;
}

function Toolbar({ onMoveStart, onMoveEnd, onSettings, onDuplicate, onDelete }: { onMoveStart: () => void; onMoveEnd: () => void; onSettings: () => void; onDuplicate: () => void; onDelete: () => void }) {
  return (
    <div style={{ position: "absolute", top: -14, right: 0, zIndex: 5, display: "flex", gap: 2, background: "var(--t360-blue)", borderRadius: 8, padding: 3, boxShadow: "var(--shadow-md)" }} onClick={(e) => e.stopPropagation()}>
      <button draggable onDragStart={onMoveStart} onDragEnd={onMoveEnd} title="Move" style={tbBtn}><i className="fa-solid fa-up-down-left-right" /></button>
      <button onClick={onSettings} title="Settings" style={tbBtn}><i className="fa-solid fa-gear" /></button>
      <button onClick={onDuplicate} title="Duplicate" style={tbBtn}><i className="fa-solid fa-clone" /></button>
      <button onClick={onDelete} title="Delete" style={tbBtn}><i className="fa-solid fa-trash" /></button>
    </div>
  );
}
const tbBtn: React.CSSProperties = { width: 26, height: 26, border: "none", background: "transparent", color: "#fff", cursor: "pointer", fontSize: 11, borderRadius: 5 };

function Palette({ title, items, onDragStart }: { title: string; items: PaletteItem[]; onDragStart: (t: BlockType) => void }) {
  return (
    <div style={{ marginTop: 8 }}>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 8px" }}>{title}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 14 }}>
        {items.map((it) => (
          <div
            key={it.type}
            draggable
            onDragStart={() => onDragStart(it.type)}
            title={`${blockLabel(it.type)} (drag onto the canvas)`}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: "12px 4px", borderRadius: 8, border: "1.5px solid var(--border-subtle)", background: "#fff", cursor: "grab", textAlign: "center" }}
          >
            <i className={`fa-solid ${it.icon}`} style={{ fontSize: 15, color: "var(--t360-blue)" }} />
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 10.5, color: "var(--gray-800)", lineHeight: 1.15 }}>{it.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function IconBtn({ label, icon, onClick, disabled }: { label: string; icon: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={label} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#fff", border: "1.5px solid var(--border-default)", borderRadius: "var(--radius-pill)", padding: "8px 13px", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.4 : 1, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, color: "var(--gray-800)" }}>
      <i className={`fa-solid ${icon}`} style={{ fontSize: 12 }} />{label}
    </button>
  );
}

const outlineBtn: React.CSSProperties = { display: "inline-flex", alignItems: "center", appearance: "none", cursor: "pointer", background: "#fff", border: "1.5px solid var(--border-default)", color: "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, padding: "9px 16px", borderRadius: "var(--radius-pill)", textDecoration: "none" };
const filledBtn: React.CSSProperties = { appearance: "none", border: "none", cursor: "pointer", background: "var(--t360-blue)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, padding: "10px 18px", borderRadius: "var(--radius-pill)" };
const iconOnly: React.CSSProperties = { display: "grid", placeItems: "center", width: 38, height: 38, borderRadius: "50%", border: "1.5px solid var(--border-default)", background: "#fff", color: "var(--gray-800)", cursor: "pointer", textDecoration: "none" };
