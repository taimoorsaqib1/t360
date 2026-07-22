"use client";

import React from "react";
import { renderElementHtml, type EmailElement, type EmailRow, type BlockType } from "@/lib/email-render";
import {
  listEmailTemplates, createEmailTemplate, deleteEmailTemplate, type EmailTemplate,
  listEmailBrands, createEmailBrand, updateEmailBrand, deleteEmailBrand, DEFAULT_BRAND, type EmailBrand,
} from "@/lib/campaigns";
import { ELEMENTS, STRUCTURES, SECTION_CATEGORIES, EMAIL_FONTS, makeElement, makeRow, uid } from "./builder-data";
import { ElementEditor } from "./ElementEditor";
import { ColorField, BrandSwatchContext, TextInput } from "./ui";
import { ImageUploadButton } from "@/components/editor/ImageUploadButton";

export interface BuilderSettings { theme: string; background: string; direction: "ltr" | "rtl"; width: number; headingFont: string; bodyFont: string }

const SAVED_SECTIONS_KEY = "t360_email_sections";
type SavedSection = { name: string; rows: EmailRow[] };

function loadSavedSections(): SavedSection[] {
  try { return JSON.parse(localStorage.getItem(SAVED_SECTIONS_KEY) || "[]"); } catch { return []; }
}
function storeSavedSections(list: SavedSection[]) {
  try { localStorage.setItem(SAVED_SECTIONS_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}
/* Fresh ids for cloned rows so appended sections/templates don't collide. */
function cloneRows(rows: EmailRow[]): EmailRow[] {
  return rows.map((r) => ({ ...r, id: uid("r"), columns: r.columns.map((c) => ({ ...c, id: uid("c"), elements: c.elements.map((e) => ({ ...e, id: uid("e") })) })) }));
}

export function EmailBuilder({ rows, settings, onRows, onSettings }: {
  rows: EmailRow[];
  settings: BuilderSettings;
  onRows: (r: EmailRow[]) => void;
  onSettings: (s: Partial<BuilderSettings>) => void;
}) {
  const [tab, setTab] = React.useState<"elements" | "structure" | "sections" | "templates" | "brand">("structure");
  const [device, setDevice] = React.useState<"desktop" | "mobile">("desktop");
  const [targetCol, setTargetCol] = React.useState<string | null>(null);
  const [openEl, setOpenEl] = React.useState<string | null>(null);
  const [selectedRow, setSelectedRow] = React.useState<string | null>(null);

  const past = React.useRef<EmailRow[][]>([]);
  const future = React.useRef<EmailRow[][]>([]);

  const commit = React.useCallback((next: EmailRow[]) => {
    past.current.push(rows);
    if (past.current.length > 50) past.current.shift();
    future.current = [];
    onRows(next);
  }, [rows, onRows]);
  function undo() { const p = past.current.pop(); if (p) { future.current.push(rows); onRows(p); } }
  function redo() { const f = future.current.pop(); if (f) { past.current.push(rows); onRows(f); } }

  /* ── mutation helpers ── */
  const allCols = rows.flatMap((r) => r.columns);
  function addElement(type: BlockType) {
    const el = makeElement(type);
    let colId = targetCol && allCols.some((c) => c.id === targetCol) ? targetCol : allCols[allCols.length - 1]?.id;
    let next: EmailRow[];
    if (!colId) {
      const r = makeRow([1]);
      r.columns[0].elements.push(el);
      colId = r.columns[0].id;
      next = [...rows, r];
    } else {
      next = rows.map((r) => ({ ...r, columns: r.columns.map((c) => c.id === colId ? { ...c, elements: [...c.elements, el] } : c) }));
    }
    setTargetCol(colId);
    setOpenEl(el.id);
    commit(next);
  }
  function patchElement(elId: string, d: Partial<EmailElement>) {
    onRows(rows.map((r) => ({ ...r, columns: r.columns.map((c) => ({ ...c, elements: c.elements.map((e) => e.id === elId ? { ...e, ...d } : e) })) })));
  }
  function removeElement(elId: string) {
    commit(rows.map((r) => ({ ...r, columns: r.columns.map((c) => ({ ...c, elements: c.elements.filter((e) => e.id !== elId) })) })));
  }
  function duplicateElement(colId: string, elId: string) {
    commit(rows.map((r) => ({ ...r, columns: r.columns.map((c) => {
      if (c.id !== colId) return c;
      const i = c.elements.findIndex((e) => e.id === elId);
      if (i < 0) return c;
      const copy = { ...c.elements[i], id: uid("e") };
      return { ...c, elements: [...c.elements.slice(0, i + 1), copy, ...c.elements.slice(i + 1)] };
    }) })));
  }
  function moveElement(colId: string, elId: string, dir: -1 | 1) {
    commit(rows.map((r) => ({ ...r, columns: r.columns.map((c) => {
      if (c.id !== colId) return c;
      const i = c.elements.findIndex((e) => e.id === elId);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= c.elements.length) return c;
      const arr = [...c.elements];
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...c, elements: arr };
    }) })));
  }
  function addRow(ratios: number[]) {
    const r = makeRow(ratios);
    setTargetCol(r.columns[0].id);
    setSelectedRow(r.id);
    commit([...rows, r]);
  }
  function appendRows(newRows: EmailRow[]) {
    const cloned = cloneRows(newRows);
    commit([...rows, ...cloned]);
  }
  function removeRow(rowId: string) { commit(rows.filter((r) => r.id !== rowId)); }
  function duplicateRow(rowId: string) {
    const i = rows.findIndex((r) => r.id === rowId);
    if (i < 0) return;
    commit([...rows.slice(0, i + 1), ...cloneRows([rows[i]]), ...rows.slice(i + 1)]);
  }
  function moveRow(rowId: string, dir: -1 | 1) {
    const i = rows.findIndex((r) => r.id === rowId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= rows.length) return;
    const arr = [...rows];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    commit(arr);
  }

  /* ── drag & drop ── */
  const dragRef = React.useRef<{ kind: "row" | "el" | "new"; rowId?: string; colId?: string; elId?: string; newType?: BlockType } | null>(null);
  const [overRow, setOverRow] = React.useState<string | null>(null);
  const [dragNew, setDragNew] = React.useState(false);
  function reorderRows(fromId: string, toId: string) {
    if (fromId === toId) return;
    const arr = [...rows];
    const from = arr.findIndex((r) => r.id === fromId);
    if (from < 0) return;
    const [m] = arr.splice(from, 1);
    const to = arr.findIndex((r) => r.id === toId);
    arr.splice(to < 0 ? arr.length : to, 0, m);
    commit(arr);
  }
  /* Drop a brand-new element (dragged from the palette) into a column. */
  function insertNewElement(type: BlockType, toColId: string, beforeElId?: string) {
    const el = makeElement(type);
    const next = rows.map((r) => ({ ...r, columns: r.columns.map((c) => {
      if (c.id !== toColId) return c;
      const arr = [...c.elements];
      const at = beforeElId ? arr.findIndex((e) => e.id === beforeElId) : arr.length;
      arr.splice(at < 0 ? arr.length : at, 0, el);
      return { ...c, elements: arr };
    }) }));
    setTargetCol(toColId);
    setOpenEl(el.id);
    commit(next);
  }
  /* Dropping a palette element on the empty canvas / gap makes it its own row. */
  function insertNewElementRow(type: BlockType) {
    const el = makeElement(type);
    const r = makeRow([1]);
    r.columns[0].elements.push(el);
    setTargetCol(r.columns[0].id);
    setOpenEl(el.id);
    commit([...rows, r]);
  }
  function endDrag() { dragRef.current = null; setOverRow(null); setDragNew(false); }
  function moveElementTo(elId: string, toColId: string, beforeElId?: string) {
    let moved: EmailElement | null = null;
    let next = rows.map((r) => ({ ...r, columns: r.columns.map((c) => {
      const i = c.elements.findIndex((e) => e.id === elId);
      if (i < 0) return c;
      moved = c.elements[i];
      return { ...c, elements: c.elements.filter((e) => e.id !== elId) };
    }) }));
    if (!moved) return;
    next = next.map((r) => ({ ...r, columns: r.columns.map((c) => {
      if (c.id !== toColId) return c;
      const arr = [...c.elements];
      const at = beforeElId ? arr.findIndex((e) => e.id === beforeElId) : arr.length;
      arr.splice(at < 0 ? arr.length : at, 0, moved!);
      return { ...c, elements: arr };
    }) }));
    commit(next);
  }
  function onDropRow(targetRowId: string) {
    const d = dragRef.current;
    if (d?.kind === "row" && d.rowId) reorderRows(d.rowId, targetRowId);
    endDrag();
  }
  function onDropColumn(toColId: string) {
    const d = dragRef.current;
    if (d?.kind === "el" && d.elId) moveElementTo(d.elId, toColId);
    else if (d?.kind === "new" && d.newType) insertNewElement(d.newType, toColId);
    endDrag();
  }
  function onDropElement(toColId: string, beforeElId: string) {
    const d = dragRef.current;
    if (d?.kind === "el" && d.elId && d.elId !== beforeElId) moveElementTo(d.elId, toColId, beforeElId);
    else if (d?.kind === "new" && d.newType) insertNewElement(d.newType, toColId, beforeElId);
    endDrag();
  }

  function setRowProps(rowId: string, d: Partial<EmailRow>) { commit(rows.map((r) => (r.id === rowId ? { ...r, ...d } : r))); }
  /* Insert the brand logo as a centered image at the top of the email. */
  function insertLogo(src: string) {
    const el = makeElement("image");
    el.src = src; el.width = 40; el.align = "center";
    const firstCol = rows.flatMap((r) => r.columns)[0];
    if (!firstCol) {
      const rr = makeRow([1]);
      rr.columns[0].elements.push(el);
      commit([rr, ...rows]);
    } else {
      commit(rows.map((r, i) => (i === 0 ? { ...r, columns: r.columns.map((c, ci) => (ci === 0 ? { ...c, elements: [el, ...c.elements] } : c)) } : r)));
    }
  }

  const selEl = openEl ? rows.flatMap((r) => r.columns).flatMap((c) => c.elements).find((e) => e.id === openEl) || null : null;
  const selRowObj = selectedRow ? rows.find((r) => r.id === selectedRow) || null : null;

  const brandSwatches = [settings.theme, ...(DEFAULT_BRAND.colorPrimary ? [DEFAULT_BRAND.colorPrimary, DEFAULT_BRAND.colorSecondary!, DEFAULT_BRAND.colorAccent!, DEFAULT_BRAND.colorText!] : [])].filter(Boolean) as string[];

  return (
    <BrandSwatchContext.Provider value={brandSwatches}>
      <Toolbar
        settings={settings} onSettings={onSettings}
        device={device} setDevice={setDevice}
        onUndo={undo} onRedo={redo}
        canUndo={past.current.length > 0} canRedo={future.current.length > 0}
      />

      <div style={{ display: "grid", gridTemplateColumns: "200px 1fr 264px", gap: 14, alignItems: "start", marginTop: 14 }}>
        {/* Panel */}
        <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", position: "sticky", top: 12, overflow: "hidden" }}>
          <div style={{ display: "flex", borderBottom: "1px solid var(--border-subtle)" }}>
            {(["elements", "structure", "sections", "templates", "brand"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: "11px 1px", border: "none", cursor: "pointer", background: "transparent", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10.5, letterSpacing: "-.2px", whiteSpace: "nowrap", textTransform: "capitalize", color: tab === t ? "var(--t360-teal)" : "var(--text-muted)", borderBottom: `2px solid ${tab === t ? "var(--t360-teal)" : "transparent"}` }}>
                {t}
              </button>
            ))}
          </div>
          <div style={{ padding: 12, maxHeight: "calc(100vh - 240px)", overflow: "auto" }}>
            {tab === "elements" && <ElementsTab onAdd={addElement} targetSet={!!targetCol}
              onDragStartNew={(t) => { dragRef.current = { kind: "new", newType: t }; setDragNew(true); }}
              onDragEndNew={endDrag} />}
            {tab === "structure" && <StructureTab onAdd={addRow} />}
            {tab === "sections" && <SectionsTab onInsert={appendRows} selectedRow={rows.find((r) => r.id === selectedRow) || null} />}
            {tab === "templates" && <TemplatesTab rows={rows} settings={settings} onLoad={(r, s) => { commit(cloneRows(r)); onSettings(s); }} />}
            {tab === "brand" && <BrandTab onApply={(s) => onSettings(s)} onInsertLogo={insertLogo} />}
          </div>
        </div>

        {/* WYSIWYG canvas — edit the real email in place */}
        <div
          onClick={() => { setOpenEl(null); setSelectedRow(null); setTargetCol(null); }}
          onDragOver={(e) => { if (dragRef.current?.kind === "new") e.preventDefault(); }}
          onDrop={(e) => { const d = dragRef.current; if (d?.kind === "new" && d.newType) { e.preventDefault(); insertNewElementRow(d.newType); } endDrag(); }}
          style={{ background: "#e9edf2", border: `1px solid ${dragNew ? "var(--t360-teal)" : "var(--border-subtle)"}`, borderRadius: "var(--radius-lg)", padding: "34px 24px", minHeight: "calc(100vh - 180px)", overflow: "auto" }}
        >
          {rows.length === 0 ? (
            <div style={{ textAlign: "center", padding: "70px 16px", color: dragNew ? "var(--t360-teal)" : "var(--text-muted)", fontFamily: "var(--font-body)", fontSize: 14, border: dragNew ? "2px dashed var(--t360-teal)" : "2px dashed transparent", borderRadius: 12 }}>
              <i className="fa-solid fa-table-cells-large" style={{ fontSize: 28, opacity: 0.4, display: "block", marginBottom: 12 }} />
              {dragNew ? "Drop here to add it as a new row." : <>Drag an <strong>Element</strong> here, add a <strong>Structure</strong> row, or start from a <strong>Section</strong> or <strong>Template</strong>.</>}
            </div>
          ) : (
            <DeviceFrame device={device} width={settings.width} background={settings.background}>
              <div style={{ background: "#fff", direction: settings.direction }}>
                {rows.map((r, i) => (
                  <WRow
                    key={r.id} row={r} index={i} total={rows.length}
                    ctx={{ theme: settings.theme, headingFont: settings.headingFont, bodyFont: settings.bodyFont }}
                    mobile={device === "mobile"} dragNew={dragNew}
                    selEl={openEl} selRow={selectedRow} targetCol={targetCol} over={overRow === r.id}
                    onSelectRow={() => { setSelectedRow(r.id); setOpenEl(null); }}
                    onSelectCol={(cid) => { setTargetCol(cid); setSelectedRow(r.id); }}
                    onSelectEl={(eid) => { setOpenEl(eid); setSelectedRow(r.id); }}
                    onMoveEl={moveElement} onDupEl={duplicateElement} onRemoveEl={removeElement}
                    onMoveRow={(d) => moveRow(r.id, d)} onDupRow={() => duplicateRow(r.id)} onRemoveRow={() => removeRow(r.id)}
                    onRowDragStart={() => { dragRef.current = { kind: "row", rowId: r.id }; }}
                    onRowOver={() => setOverRow(r.id)} onRowLeave={() => setOverRow((v) => (v === r.id ? null : v))} onRowDrop={() => onDropRow(r.id)}
                    onElDragStart={(cid, eid) => { dragRef.current = { kind: "el", colId: cid, elId: eid }; }}
                    onColDrop={onDropColumn} onElDrop={onDropElement}
                    onDragEnd={endDrag}
                  />
                ))}
              </div>
            </DeviceFrame>
          )}
        </div>

        {/* Contextual settings panel */}
        <div style={{ position: "sticky", top: 12 }}>
          <SettingsPanel
            selEl={selEl} selRow={selRowObj}
            onPatchEl={(d) => openEl && patchElement(openEl, d)}
            onRemoveEl={() => { if (openEl) { removeElement(openEl); setOpenEl(null); } }}
            onRowPatch={(d) => selectedRow && setRowProps(selectedRow, d)}
          />
        </div>
      </div>
    </BrandSwatchContext.Provider>
  );
}

/* ── Toolbar ── */
function Toolbar({ settings, onSettings, device, setDevice, onUndo, onRedo, canUndo, canRedo }: {
  settings: BuilderSettings; onSettings: (s: Partial<BuilderSettings>) => void;
  device: "desktop" | "mobile"; setDevice: (d: "desktop" | "mobile") => void;
  onUndo: () => void; onRedo: () => void; canUndo: boolean; canRedo: boolean;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", padding: "9px 14px" }}>
      <TB onClick={onUndo} disabled={!canUndo} icon="fa-solid fa-rotate-left" title="Undo" />
      <TB onClick={onRedo} disabled={!canRedo} icon="fa-solid fa-rotate-right" title="Redo" />
      <Sep />
      <StylesMenu settings={settings} onSettings={onSettings} />
      <Sep />
      <TbLabel label="Width">
        <input type="number" min={320} max={800} value={settings.width} onChange={(e) => onSettings({ width: Number(e.target.value) || 600 })} style={{ width: 58, fontFamily: "var(--font-body)", fontSize: 13, padding: "6px 8px", borderRadius: 7, border: "1.5px solid var(--border-default)" }} />
      </TbLabel>
      <button onClick={() => onSettings({ direction: settings.direction === "ltr" ? "rtl" : "ltr" })} style={{ ...tbBtn, width: "auto", padding: "0 10px", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12 }} title="Text direction">
        {settings.direction.toUpperCase()}
      </button>
      <div style={{ flex: 1 }} />
      <TB onClick={() => setDevice("desktop")} active={device === "desktop"} icon="fa-solid fa-desktop" title="Desktop" />
      <TB onClick={() => setDevice("mobile")} active={device === "mobile"} icon="fa-solid fa-mobile-screen" title="Mobile" />
    </div>
  );
}

/* Collapses theme/background colors and heading/body fonts into one tidy
   dropdown so the toolbar stays clean (all options retained inside). */
function StylesMenu({ settings, onSettings }: { settings: BuilderSettings; onSettings: (s: Partial<BuilderSettings>) => void }) {
  const [open, setOpen] = React.useState(false);
  const row = (label: string, node: React.ReactNode) => (
    <div style={{ display: "grid", gap: 5 }}>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--gray-800)" }}>{label}</span>
      {node}
    </div>
  );
  return (
    <span style={{ position: "relative" }}>
      <button onClick={() => setOpen((v) => !v)} style={{ ...tbBtn, width: "auto", gap: 8, padding: "0 12px", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, color: open ? "var(--t360-blue)" : "var(--gray-800)", borderColor: open ? "var(--t360-blue)" : "var(--border-default)", background: open ? "var(--blue-50)" : "#fff", display: "inline-flex", alignItems: "center" }}>
        <i className="fa-solid fa-palette" style={{ fontSize: 13 }} />
        Styles
        <span style={{ display: "inline-flex", gap: 3 }}>
          <span style={{ width: 13, height: 13, borderRadius: 3, background: settings.theme, border: "1px solid var(--border-subtle)" }} />
          <span style={{ width: 13, height: 13, borderRadius: 3, background: settings.background, border: "1px solid var(--border-subtle)" }} />
        </span>
        <i className={`fa-solid fa-chevron-${open ? "up" : "down"}`} style={{ fontSize: 10 }} />
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 40 }} />
          <div style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, zIndex: 41, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: 12, boxShadow: "var(--shadow-lg)", padding: 14, width: 280, display: "grid", gap: 12 }}>
            {row("Theme color", <ColorField value={settings.theme} onChange={(v) => onSettings({ theme: v })} />)}
            {row("Background", <ColorField value={settings.background} onChange={(v) => onSettings({ background: v })} />)}
            {row("Heading font", <FontSelect value={settings.headingFont} onChange={(v) => onSettings({ headingFont: v })} wide />)}
            {row("Body font", <FontSelect value={settings.bodyFont} onChange={(v) => onSettings({ bodyFont: v })} wide />)}
          </div>
        </>
      )}
    </span>
  );
}
function TbLabel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--gray-800)" }}>
      {label}{children}
    </span>
  );
}
function FontSelect({ value, onChange, wide }: { value: string; onChange: (v: string) => void; wide?: boolean }) {
  return (
    <select value={value || ""} onChange={(e) => onChange(e.target.value)} style={{ fontFamily: "var(--font-body)", fontSize: 12.5, padding: "8px 10px", borderRadius: 7, border: "1.5px solid var(--border-default)", background: "#fff", width: wide ? "100%" : "auto", maxWidth: wide ? "none" : 140 }}>
      {EMAIL_FONTS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
    </select>
  );
}
const tbBtn: React.CSSProperties = { display: "grid", placeItems: "center", height: 32, width: 32, borderRadius: 7, border: "1.5px solid var(--border-default)", background: "#fff", cursor: "pointer", color: "var(--gray-800)" };
function TB({ onClick, icon, title, active, disabled }: { onClick: () => void; icon: string; title: string; active?: boolean; disabled?: boolean }) {
  return (
    <button onClick={onClick} title={title} disabled={disabled} style={{ ...tbBtn, opacity: disabled ? 0.4 : 1, borderColor: active ? "var(--t360-blue)" : "var(--border-default)", background: active ? "var(--blue-50)" : "#fff", color: active ? "var(--t360-blue)" : "var(--gray-800)" }}>
      <i className={icon} style={{ fontSize: 13 }} />
    </button>
  );
}
function Sep() { return <span style={{ width: 1, height: 24, background: "var(--border-subtle)" }} />; }

/* ── Elements tab ── */
function ElementsTab({ onAdd, targetSet, onDragStartNew, onDragEndNew }: {
  onAdd: (t: BlockType) => void; targetSet: boolean;
  onDragStartNew: (t: BlockType) => void; onDragEndNew: () => void;
}) {
  return (
    <div>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--text-muted)", margin: "0 0 10px" }}>
        Drag an element onto the email, or click to {targetSet ? "add it to the selected column." : "drop it into the last column (or a new row)."}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {ELEMENTS.map((e) => (
          <button
            key={e.type}
            draggable
            onDragStart={(ev) => { ev.dataTransfer.effectAllowed = "copy"; onDragStartNew(e.type); }}
            onDragEnd={onDragEndNew}
            onClick={() => onAdd(e.type)}
            title={`Drag or click to add ${e.label}`}
            style={{ ...cellBtn, cursor: "grab" }}
          >
            <i className={e.icon} style={{ fontSize: 16, color: "var(--t360-blue)" }} /> {e.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Structure tab ── */
function StructureTab({ onAdd }: { onAdd: (ratios: number[]) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      {STRUCTURES.map((s) => (
        <button key={s.key} onClick={() => onAdd(s.ratios)} style={{ ...cellBtn, height: 74 }}>
          <span style={{ display: "flex", gap: 3, width: "100%", height: 22, padding: "0 6px" }}>
            {s.ratios.map((r, i) => <span key={i} style={{ flex: r, background: "var(--blue-100)", borderRadius: 3 }} />)}
          </span>
          <span style={{ fontSize: 10.5, color: "var(--text-muted)" }}>{s.sub || `${s.ratios.length} col`}</span>
        </button>
      ))}
    </div>
  );
}

/* ── Sections tab ── */
function SectionsTab({ onInsert, selectedRow }: { onInsert: (rows: EmailRow[]) => void; selectedRow: EmailRow | null }) {
  const [mode, setMode] = React.useState<"predesigned" | "saved">("predesigned");
  const [open, setOpen] = React.useState<string | null>("Headers");
  const [saved, setSaved] = React.useState<SavedSection[]>([]);
  React.useEffect(() => { setSaved(loadSavedSections()); }, []);

  function saveSelected() {
    if (!selectedRow) return;
    const name = prompt("Name this saved section");
    if (!name) return;
    const next = [...loadSavedSections(), { name: name.trim(), rows: [selectedRow] }];
    storeSavedSections(next); setSaved(next);
  }
  function removeSaved(i: number) {
    const next = saved.filter((_, j) => j !== i);
    storeSavedSections(next); setSaved(next);
  }

  return (
    <div>
      <div style={{ display: "flex", background: "var(--gray-100)", borderRadius: 8, padding: 3, marginBottom: 10 }}>
        {(["predesigned", "saved"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} style={{ flex: 1, padding: "7px", border: "none", borderRadius: 6, cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, textTransform: "capitalize", background: mode === m ? "var(--t360-teal)" : "transparent", color: mode === m ? "#fff" : "var(--text-muted)" }}>{m}</button>
        ))}
      </div>

      {mode === "predesigned" ? (
        <div style={{ display: "grid", gap: 4 }}>
          {SECTION_CATEGORIES.map((cat) => (
            <div key={cat.category}>
              <button onClick={() => setOpen(open === cat.category ? null : cat.category)} style={acc}>
                <i className={`fa-solid fa-chevron-${open === cat.category ? "down" : "right"}`} style={{ fontSize: 10, width: 12 }} /> {cat.category}
              </button>
              {open === cat.category && (
                <div style={{ display: "grid", gap: 6, padding: "6px 0 10px 6px" }}>
                  {cat.sections.map((s) => (
                    <button key={s.name} onClick={() => onInsert(s.build())} style={sectionItem}>
                      <i className="fa-solid fa-plus" style={{ fontSize: 10, color: "var(--t360-teal)" }} /> {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 6 }}>
          <button onClick={saveSelected} disabled={!selectedRow} style={{ ...sectionItem, opacity: selectedRow ? 1 : 0.5, justifyContent: "center", border: "1.5px dashed var(--border-default)" }}>
            <i className="fa-solid fa-bookmark" style={{ fontSize: 11 }} /> Save selected row
          </button>
          {saved.length === 0 ? (
            <p style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)", margin: "6px 2px" }}>Select a row in the canvas, then save it here to reuse later.</p>
          ) : saved.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 4 }}>
              <button onClick={() => onInsert(s.rows)} style={{ ...sectionItem, flex: 1 }}><i className="fa-solid fa-plus" style={{ fontSize: 10, color: "var(--t360-teal)" }} /> {s.name}</button>
              <button onClick={() => removeSaved(i)} style={{ ...tbBtn, width: 30, height: 30, color: "#b3261e" }}><i className="fa-solid fa-trash" style={{ fontSize: 11 }} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Templates tab ── */
const STARTER_TEMPLATES: { name: string; build: () => EmailRow[] }[] = [
  { name: "Simple Announcement", build: () => [
    ...SECTION_CATEGORIES[0].sections[0].build(),
    ...SECTION_CATEGORIES[1].sections[0].build(),
    ...SECTION_CATEGORIES[6].sections[0].build(),
  ] },
  { name: "Newsletter", build: () => [
    ...SECTION_CATEGORIES[0].sections[0].build(),
    ...SECTION_CATEGORIES[2].sections[0].build(),
    ...SECTION_CATEGORIES[5].sections[0].build(),
    ...SECTION_CATEGORIES[6].sections[0].build(),
  ] },
];

function TemplatesTab({ rows, settings, onLoad }: { rows: EmailRow[]; settings: BuilderSettings; onLoad: (rows: EmailRow[], settings: Partial<BuilderSettings>) => void }) {
  const [mine, setMine] = React.useState<EmailTemplate[] | null>(null);
  const load = React.useCallback(() => { listEmailTemplates().then(setMine).catch(() => setMine([])); }, []);
  React.useEffect(load, [load]);

  async function saveCurrent() {
    if (!rows.length) { alert("Add some content before saving a template."); return; }
    const name = prompt("Template name");
    if (!name) return;
    await createEmailTemplate({ name: name.trim(), rows, themeColor: settings.theme, background: settings.background });
    load();
  }
  async function del(id: string) {
    if (!confirm("Delete this template?")) return;
    await deleteEmailTemplate(id);
    load();
  }

  return (
    <div style={{ display: "grid", gap: 6 }}>
      <button onClick={saveCurrent} style={{ ...sectionItem, justifyContent: "center", border: "1.5px dashed var(--border-default)" }}>
        <i className="fa-solid fa-floppy-disk" style={{ fontSize: 11 }} /> Save current design
      </button>

      <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 11, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--text-muted)", margin: "8px 2px 2px" }}>My Templates</p>
      {mine === null ? (
        <p style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)", margin: "2px" }}>Loading…</p>
      ) : mine.length === 0 ? (
        <p style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)", margin: "2px" }}>No saved templates yet.</p>
      ) : mine.map((t) => (
        <div key={t.id} style={{ display: "flex", gap: 4 }}>
          <button onClick={() => onLoad(t.rows, { theme: t.themeColor, background: t.background })} style={{ ...sectionItem, flex: 1 }}><i className="fa-solid fa-file-lines" style={{ fontSize: 11, color: "var(--t360-blue)" }} /> {t.name}</button>
          <button onClick={() => del(t.id)} style={{ ...tbBtn, width: 30, height: 30, color: "#b3261e" }}><i className="fa-solid fa-trash" style={{ fontSize: 11 }} /></button>
        </div>
      ))}

      <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 11, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--text-muted)", margin: "10px 2px 2px" }}>Starters</p>
      {STARTER_TEMPLATES.map((t) => (
        <button key={t.name} onClick={() => onLoad(t.build(), {})} style={sectionItem}><i className="fa-solid fa-wand-magic-sparkles" style={{ fontSize: 11, color: "var(--t360-teal)" }} /> {t.name}</button>
      ))}
      <p style={{ fontFamily: "var(--font-body)", fontSize: 11, color: "var(--text-muted)", margin: "4px 2px" }}>Loading a template replaces the current design.</p>
    </div>
  );
}

/* ── Brand tab ── */
function absLogo(src?: string): string {
  if (!src) return "";
  if (/^(https?:|data:)/.test(src)) return src;
  if (typeof window !== "undefined" && src.startsWith("/")) return window.location.origin + src;
  return src;
}
function BrandTab({ onApply, onInsertLogo }: { onApply: (s: Partial<BuilderSettings>) => void; onInsertLogo: (src: string) => void }) {
  const [brands, setBrands] = React.useState<EmailBrand[] | null>(null);
  const [editing, setEditing] = React.useState<EmailBrand | null>(null);
  const load = React.useCallback(() => { listEmailBrands().then(setBrands).catch(() => setBrands([DEFAULT_BRAND])); }, []);
  React.useEffect(load, [load]);

  function apply(b: EmailBrand) {
    onApply({ theme: b.colorPrimary, background: b.colorBackground, headingFont: b.headingFont, bodyFont: b.bodyFont });
  }

  if (editing) {
    return <BrandEditor brand={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />;
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--text-muted)", margin: 0 }}>
        Apply a brand to set the email colors and fonts, or drop in its logo.
      </p>
      {brands === null ? (
        <p style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)" }}>Loading…</p>
      ) : brands.map((b) => (
        <div key={b.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, padding: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            {b.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={absLogo(b.logo)} alt="" style={{ width: 26, height: 26, objectFit: "contain", borderRadius: 5, border: "1px solid var(--border-subtle)" }} />
            ) : <span style={{ width: 26, height: 26, borderRadius: 5, background: "var(--gray-100)", display: "grid", placeItems: "center", color: "var(--text-muted)", fontSize: 11 }}>{b.name.charAt(0)}</span>}
            <span style={{ flex: 1, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13, color: "var(--gray-900)" }}>{b.name}</span>
            {b.builtIn && <span style={{ fontSize: 9.5, fontFamily: "var(--font-display)", fontWeight: 700, textTransform: "uppercase", color: "var(--text-muted)", background: "var(--gray-100)", borderRadius: 999, padding: "2px 6px" }}>Built in</span>}
          </div>
          <div style={{ display: "flex", gap: 4, marginBottom: 10 }}>
            {[b.colorPrimary, b.colorSecondary, b.colorAccent, b.colorText, b.colorBackground].filter(Boolean).map((c, i) => (
              <span key={i} title={c} style={{ width: 22, height: 22, borderRadius: 5, background: c, border: "1px solid var(--border-subtle)" }} />
            ))}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button onClick={() => apply(b)} style={{ ...sectionItem, width: "auto", flex: 1, justifyContent: "center", background: "var(--t360-teal)", color: "#fff", border: "none" }}>Apply</button>
            {b.logo && <button onClick={() => onInsertLogo(absLogo(b.logo))} style={{ ...sectionItem, width: "auto" }}>Insert logo</button>}
            {!b.builtIn && <button onClick={() => setEditing(b)} style={{ ...tbBtn, width: 30, height: 30 }}><i className="fa-solid fa-pen" style={{ fontSize: 11 }} /></button>}
          </div>
        </div>
      ))}
      <button onClick={() => setEditing({ id: "", name: "", colorPrimary: "#2554A5", colorSecondary: "#F06C22", colorAccent: "#1CBAA9", colorText: "#1b2430", colorBackground: "#f2f4f8", headingFont: "", bodyFont: "" })} style={{ ...sectionItem, justifyContent: "center", border: "1.5px dashed var(--border-default)" }}>
        <i className="fa-solid fa-plus" style={{ fontSize: 11 }} /> New brand
      </button>
    </div>
  );
}

function BrandEditor({ brand, onCancel, onSaved }: { brand: EmailBrand; onCancel: () => void; onSaved: () => void }) {
  const [b, setB] = React.useState<EmailBrand>(brand);
  const [busy, setBusy] = React.useState(false);
  const set = (d: Partial<EmailBrand>) => setB((p) => ({ ...p, ...d }));
  async function save() {
    if (!b.name.trim()) return;
    setBusy(true);
    const data = { name: b.name.trim(), logo: b.logo, colorPrimary: b.colorPrimary, colorSecondary: b.colorSecondary, colorAccent: b.colorAccent, colorText: b.colorText, colorBackground: b.colorBackground, headingFont: b.headingFont, bodyFont: b.bodyFont };
    try {
      if (b.id) await updateEmailBrand(b.id, data);
      else await createEmailBrand(data);
      onSaved();
    } catch { setBusy(false); }
  }
  const row = (label: string, node: React.ReactNode) => (
    <div style={{ display: "grid", gap: 4 }}><span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, color: "var(--gray-800)" }}>{label}</span>{node}</div>
  );
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button onClick={onCancel} style={{ ...tbBtn, width: 28, height: 28 }}><i className="fa-solid fa-arrow-left" style={{ fontSize: 11 }} /></button>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13 }}>{b.id ? "Edit brand" : "New brand"}</span>
      </div>
      {row("Name", <TextInput value={b.name} onChange={(e) => set({ name: e.target.value })} placeholder="Brand name" />)}
      {row("Logo", <div style={{ display: "grid", gap: 6 }}>
        <ImageUploadButton onPicked={(logo) => set({ logo })} label={b.logo ? "Replace logo" : "Upload logo"} compressOpts={{ maxBytes: 300 * 1024 }} />
        <TextInput value={b.logo?.startsWith("data:") ? "" : b.logo || ""} onChange={(e) => set({ logo: e.target.value })} placeholder="or logo URL" />
      </div>)}
      {row("Primary", <ColorField value={b.colorPrimary} onChange={(v) => set({ colorPrimary: v })} />)}
      {row("Secondary", <ColorField value={b.colorSecondary} onChange={(v) => set({ colorSecondary: v })} />)}
      {row("Accent", <ColorField value={b.colorAccent} onChange={(v) => set({ colorAccent: v })} />)}
      {row("Text", <ColorField value={b.colorText} onChange={(v) => set({ colorText: v })} />)}
      {row("Background", <ColorField value={b.colorBackground} onChange={(v) => set({ colorBackground: v })} />)}
      {row("Heading font", <FontSelect value={b.headingFont || ""} onChange={(v) => set({ headingFont: v })} />)}
      {row("Body font", <FontSelect value={b.bodyFont || ""} onChange={(v) => set({ bodyFont: v })} />)}
      <div style={{ display: "flex", gap: 6 }}>
        <button onClick={save} disabled={busy} style={{ ...sectionItem, justifyContent: "center", flex: 1, background: "var(--t360-blue)", color: "#fff", border: "none" }}>{busy ? "Saving…" : "Save brand"}</button>
        {b.id && <button onClick={async () => { if (confirm("Delete this brand?")) { await deleteEmailBrand(b.id); onSaved(); } }} style={{ ...tbBtn, width: 32, height: 32, color: "#b3261e" }}><i className="fa-solid fa-trash" style={{ fontSize: 11 }} /></button>}
      </div>
    </div>
  );
}

function NumBox({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 3, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10.5, color: "var(--text-muted)" }}>
      {label}
      <input type="number" min={0} max={80} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} style={{ width: 54, fontFamily: "var(--font-body)", fontSize: 12.5, padding: "5px 7px", borderRadius: 6, border: "1.5px solid var(--border-default)" }} />
    </label>
  );
}

/* Wraps the email in a device shell so Desktop vs Mobile read very differently:
   Desktop = a browser window (wide, chrome bar); Mobile = a phone (narrow, bezel). */
function DeviceFrame({ device, width, background, children }: {
  device: "desktop" | "mobile"; width: number; background: string; children: React.ReactNode;
}) {
  if (device === "mobile") {
    const screenW = 340;
    return (
      <div style={{ margin: "0 auto", width: screenW + 24, maxWidth: "100%" }}>
        <div style={{ background: "#11161d", borderRadius: 40, padding: "14px 12px 18px", boxShadow: "0 18px 44px rgba(15,23,42,.32)" }}>
          {/* speaker / notch */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
            <span style={{ width: 54, height: 6, borderRadius: 999, background: "#2b333f" }} />
          </div>
          {/* screen */}
          <div style={{ width: screenW, maxWidth: "100%", margin: "0 auto", background, borderRadius: 24, overflow: "hidden" }}>
            <div style={{ background: "#fff", borderRadius: 24, overflow: "hidden" }}>{children}</div>
          </div>
          {/* home indicator */}
          <div style={{ display: "flex", justifyContent: "center", marginTop: 12 }}>
            <span style={{ width: 96, height: 5, borderRadius: 999, background: "#2b333f" }} />
          </div>
        </div>
        <p style={{ textAlign: "center", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, color: "var(--text-muted)", margin: "10px 0 0" }}>Mobile · {screenW}px</p>
      </div>
    );
  }
  return (
    <div style={{ margin: "0 auto", width, maxWidth: "100%" }}>
      <div style={{ borderRadius: 12, overflow: "hidden", boxShadow: "0 10px 34px rgba(15,23,42,.16)", border: "1px solid var(--border-subtle)" }}>
        {/* browser chrome */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 14px", background: "#e7ebf1", borderBottom: "1px solid var(--border-subtle)" }}>
          <span style={{ width: 11, height: 11, borderRadius: "50%", background: "#ff5f57" }} />
          <span style={{ width: 11, height: 11, borderRadius: "50%", background: "#febc2e" }} />
          <span style={{ width: 11, height: 11, borderRadius: "50%", background: "#28c840" }} />
          <span style={{ flex: 1, height: 20, margin: "0 8px", borderRadius: 999, background: "#fff", border: "1px solid var(--border-subtle)" }} />
        </div>
        <div style={{ background }}>
          <div style={{ background: "#fff" }}>{children}</div>
        </div>
      </div>
      <p style={{ textAlign: "center", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11, color: "var(--text-muted)", margin: "10px 0 0" }}>Desktop · {width}px</p>
    </div>
  );
}

/* ── WYSIWYG canvas: rows → columns → real rendered elements ── */
function WRow(props: {
  row: EmailRow; index: number; total: number; mobile: boolean; dragNew: boolean;
  ctx: { theme: string; headingFont: string; bodyFont: string };
  selEl: string | null; selRow: string | null; targetCol: string | null; over: boolean;
  onSelectRow: () => void; onSelectCol: (cid: string) => void; onSelectEl: (eid: string) => void;
  onMoveEl: (colId: string, eid: string, dir: -1 | 1) => void; onDupEl: (colId: string, eid: string) => void; onRemoveEl: (eid: string) => void;
  onMoveRow: (dir: -1 | 1) => void; onDupRow: () => void; onRemoveRow: () => void;
  onRowDragStart: () => void; onRowOver: () => void; onRowLeave: () => void; onRowDrop: () => void;
  onElDragStart: (colId: string, eid: string) => void; onColDrop: (colId: string) => void; onElDrop: (colId: string, eid: string) => void;
  onDragEnd: () => void;
}) {
  const { row: r, index, total, mobile, ctx } = props;
  const [hover, setHover] = React.useState(false);
  const [overCol, setOverCol] = React.useState<string | null>(null);
  const rowSelected = props.selRow === r.id && !props.selEl;
  return (
    <div
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onClick={(e) => { e.stopPropagation(); props.onSelectRow(); }}
      onDragOver={(e) => { e.preventDefault(); props.onRowOver(); }}
      onDragLeave={props.onRowLeave}
      onDrop={(e) => { e.preventDefault(); props.onRowDrop(); }}
      style={{ position: "relative", background: r.bg || "transparent", padding: `${r.padY ?? 0}px ${r.padX ?? 0}px`, outline: props.over ? "2px solid var(--t360-teal)" : rowSelected ? "2px solid var(--t360-blue)" : hover ? "1px dashed #b9cbe8" : "1px solid transparent", outlineOffset: -1 }}
    >
      {(hover || rowSelected) && (
        <div style={{ position: "absolute", top: 2, left: 2, zIndex: 6, display: "flex", alignItems: "center", gap: 2, background: "var(--t360-blue)", borderRadius: 6, padding: "2px 4px", boxShadow: "var(--shadow-sm)" }} onClick={(e) => e.stopPropagation()}>
          <span draggable onDragStart={(e) => { e.stopPropagation(); props.onRowDragStart(); }} onDragEnd={props.onDragEnd} title="Drag row" style={{ cursor: "grab", color: "#fff", padding: "0 3px" }}><i className="fa-solid fa-grip-vertical" style={{ fontSize: 11 }} /></span>
          <span style={{ color: "rgba(255,255,255,.85)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10, padding: "0 4px" }}>Row</span>
          <OvIcon icon="fa-solid fa-arrow-up" disabled={index === 0} onClick={() => props.onMoveRow(-1)} />
          <OvIcon icon="fa-solid fa-arrow-down" disabled={index === total - 1} onClick={() => props.onMoveRow(1)} />
          <OvIcon icon="fa-solid fa-clone" onClick={props.onDupRow} />
          <OvIcon icon="fa-solid fa-trash" onClick={props.onRemoveRow} />
        </div>
      )}
      <div style={{ display: "flex", flexDirection: mobile ? "column" : "row", gap: r.gap ?? 0 }}>
        {r.columns.map((c) => (
          <div key={c.id}
            onClick={(e) => { e.stopPropagation(); props.onSelectCol(c.id); }}
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOverCol(c.id); }}
            onDragLeave={() => setOverCol((v) => (v === c.id ? null : v))}
            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOverCol(null); props.onColDrop(c.id); }}
            style={{ flex: mobile ? "none" : c.ratio, width: mobile ? "100%" : undefined, minWidth: 0, outline: overCol === c.id ? "2px solid var(--t360-teal)" : props.targetCol === c.id ? "1.5px dashed var(--t360-blue)" : props.dragNew ? "1.5px dashed #b9cbe8" : "none", outlineOffset: -2 }}
          >
            {c.elements.length === 0 ? (
              <div style={{ textAlign: "center", padding: "20px 8px", margin: 4, color: overCol === c.id ? "var(--t360-teal)" : "#9aa4b2", fontFamily: "Arial, sans-serif", fontSize: 12, border: `1px dashed ${overCol === c.id ? "var(--t360-teal)" : "#d6dbe4"}`, borderRadius: 6 }}>
                {overCol === c.id ? "Drop element here" : props.dragNew ? "Drop element here" : props.targetCol === c.id ? "Add or drop an element here" : "Empty column"}
              </div>
            ) : c.elements.map((el, i) => (
              <WEl key={el.id} el={el} ctx={ctx} selected={props.selEl === el.id} first={i === 0} last={i === c.elements.length - 1}
                onSelect={() => props.onSelectEl(el.id)}
                onMove={(dir) => props.onMoveEl(c.id, el.id, dir)} onDup={() => props.onDupEl(c.id, el.id)} onRemove={() => props.onRemoveEl(el.id)}
                onDragStartEl={() => props.onElDragStart(c.id, el.id)} onDropEl={() => props.onElDrop(c.id, el.id)} onDragEnd={props.onDragEnd} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function WEl({ el, ctx, selected, first, last, onSelect, onMove, onDup, onRemove, onDragStartEl, onDropEl, onDragEnd }: {
  el: EmailElement; ctx: { theme: string; headingFont: string; bodyFont: string }; selected: boolean; first: boolean; last: boolean;
  onSelect: () => void; onMove: (dir: -1 | 1) => void; onDup: () => void; onRemove: () => void;
  onDragStartEl: () => void; onDropEl: () => void; onDragEnd: () => void;
}) {
  const [hover, setHover] = React.useState(false);
  const [over, setOver] = React.useState(false);
  const html = renderElementHtml(el, ctx);
  return (
    <div
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOver(false); onDropEl(); }}
      style={{ position: "relative", cursor: "pointer", outline: over ? "2px solid var(--t360-teal)" : selected ? "2px solid var(--t360-blue)" : hover ? "1.5px solid #b9cbe8" : "1.5px solid transparent", outlineOffset: -2 }}
    >
      <div style={{ pointerEvents: "none" }} dangerouslySetInnerHTML={{ __html: html }} />
      {(hover || selected) && (
        <div style={{ position: "absolute", top: -11, right: 6, zIndex: 7, display: "flex", alignItems: "center", gap: 2, background: "var(--t360-blue)", borderRadius: 6, padding: "2px 4px", boxShadow: "var(--shadow-sm)" }} onClick={(e) => e.stopPropagation()}>
          <span draggable onDragStart={(e) => { e.stopPropagation(); onDragStartEl(); }} onDragEnd={onDragEnd} title="Drag" style={{ cursor: "grab", color: "#fff", padding: "0 3px" }}><i className="fa-solid fa-grip-vertical" style={{ fontSize: 11 }} /></span>
          <OvIcon icon="fa-solid fa-arrow-up" disabled={first} onClick={() => onMove(-1)} />
          <OvIcon icon="fa-solid fa-arrow-down" disabled={last} onClick={() => onMove(1)} />
          <OvIcon icon="fa-solid fa-clone" onClick={onDup} />
          <OvIcon icon="fa-solid fa-trash" onClick={onRemove} />
        </div>
      )}
    </div>
  );
}

function OvIcon({ icon, onClick, disabled }: { icon: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button disabled={disabled} onClick={(e) => { e.stopPropagation(); onClick(); }} style={{ display: "grid", placeItems: "center", width: 20, height: 20, borderRadius: 4, border: "none", background: "transparent", color: "#fff", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.4 : 1 }}>
      <i className={icon} style={{ fontSize: 10.5 }} />
    </button>
  );
}

/* Right-hand contextual settings: the selected element's editor, or row settings. */
function SettingsPanel({ selEl, selRow, onPatchEl, onRemoveEl, onRowPatch }: {
  selEl: EmailElement | null; selRow: EmailRow | null;
  onPatchEl: (d: Partial<EmailElement>) => void; onRemoveEl: () => void; onRowPatch: (d: Partial<EmailRow>) => void;
}) {
  const card: React.CSSProperties = { background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", padding: 14, maxHeight: "calc(100vh - 200px)", overflow: "auto" };
  if (selEl) {
    const meta = ELEMENTS.find((e) => e.type === selEl.type);
    return (
      <div style={card}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, paddingBottom: 10, borderBottom: "1px solid var(--border-subtle)" }}>
          <i className={meta?.icon} style={{ color: "var(--t360-blue)", fontSize: 13 }} />
          <span style={{ flex: 1, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13.5, color: "var(--gray-900)" }}>{meta?.label} settings</span>
          <button onClick={onRemoveEl} title="Delete element" style={{ border: "none", background: "transparent", cursor: "pointer", color: "#b3261e" }}><i className="fa-solid fa-trash" style={{ fontSize: 12 }} /></button>
        </div>
        <ElementEditor el={selEl} onPatch={onPatchEl} />
      </div>
    );
  }
  if (selRow) {
    return (
      <div style={card}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, paddingBottom: 10, borderBottom: "1px solid var(--border-subtle)" }}>
          <i className="fa-solid fa-table-columns" style={{ color: "var(--t360-blue)", fontSize: 13 }} />
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13.5, color: "var(--gray-900)" }}>Row settings</span>
        </div>
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gap: 5 }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--gray-800)" }}>Background</span>
            <ColorField value={selRow.bg || ""} onChange={(v) => onRowPatch({ bg: v })} />
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <NumBox label="Pad Y" value={selRow.padY ?? 0} onChange={(v) => onRowPatch({ padY: v })} />
            <NumBox label="Pad X" value={selRow.padX ?? 0} onChange={(v) => onRowPatch({ padX: v })} />
            <NumBox label="Gap" value={selRow.gap ?? 0} onChange={(v) => onRowPatch({ gap: v })} />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...card, textAlign: "center", color: "var(--text-muted)" }}>
      <i className="fa-solid fa-arrow-pointer" style={{ fontSize: 22, opacity: 0.4, display: "block", margin: "14px 0 12px" }} />
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--gray-800)", margin: "0 0 4px" }}>Nothing selected</p>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, margin: 0 }}>Click a block in the email to edit it, or add one from the left panel.</p>
    </div>
  );
}

const cellBtn: React.CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer", padding: "12px 6px", borderRadius: 8, border: "1.5px solid var(--border-subtle)", background: "#fff", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 11, color: "var(--gray-800)" };
const acc: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", padding: "8px 6px", border: "none", background: "transparent", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--gray-900)" };
const sectionItem: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", padding: "9px 11px", borderRadius: 7, border: "1px solid var(--border-subtle)", background: "#fff", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--gray-800)" };
