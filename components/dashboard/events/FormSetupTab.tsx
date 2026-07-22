"use client";

import React from "react";
import {
  listEvents, listTickets, listFormFields, createFormField, deleteFormField, setFormFieldOrder, updateEvent,
  fieldTypeLabel,
  type EventRecord, type Ticket, type FormField, type FormFieldInput, type FieldType, type EventInput,
} from "@/lib/events";
import { listContactListRecords, createContactList, updateContactList, type ContactListRecord } from "@/lib/db";
import { TwoCol, Section, Field, CheckRow, TextInput, BtnPrimary, BtnGhost, inputStyle } from "./ui";
import { CustomFieldModal } from "./FormFieldModal";
import { FormPreview } from "./FormPreview";

/* Quick-add elements, in the exact order the "Add form element" menu lists
   them. Each carries the FormField defaults applied when clicked. */
const QUICK: { key: string; label: string; make: () => Pick<FormFieldInput, "label" | "fieldType" | "required" | "options"> }[] = [
  { key: "informational", label: "Informational", make: () => ({ label: "Add your information here.", fieldType: "static_text", required: false, options: [] }) },
  { key: "agreement", label: "Agreement checkbox", make: () => ({ label: "I agree to the terms and conditions.", fieldType: "agreement", required: true, options: [] }) },
  { key: "first", label: "First name", make: () => ({ label: "First name", fieldType: "text", required: false, options: [] }) },
  { key: "last", label: "Last name", make: () => ({ label: "Last name", fieldType: "text", required: false, options: [] }) },
  { key: "email", label: "Email address", make: () => ({ label: "Email address", fieldType: "text", required: false, options: [] }) },
  { key: "work", label: "Work Address", make: () => ({ label: "Work address", fieldType: "text", required: false, options: [] }) },
  { key: "home", label: "Home Address", make: () => ({ label: "Home address", fieldType: "text", required: false, options: [] }) },
  { key: "shipping", label: "Shipping Address", make: () => ({ label: "Shipping address", fieldType: "text", required: false, options: [] }) },
  { key: "phone", label: "Phone number", make: () => ({ label: "Phone number", fieldType: "text", required: false, options: [] }) },
  { key: "company", label: "Company / Organization", make: () => ({ label: "Company / Organization", fieldType: "text", required: false, options: [] }) },
];

export function FormSetupTab({
  eventId, limitOnePerEmail, marketingOptIn, optInListId, optInLabel, setEventField, onBack, onContinue,
}: {
  eventId: string;
  limitOnePerEmail: boolean; marketingOptIn: boolean; optInListId: string; optInLabel: string;
  setEventField: (patch: Partial<EventInput>) => void;
  onBack: () => void; onContinue: () => void;
}) {
  const [fields, setFields] = React.useState<FormField[]>([]);
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [allEvents, setAllEvents] = React.useState<EventRecord[]>([]);
  const [lists, setLists] = React.useState<ContactListRecord[]>([]);
  const [editing, setEditing] = React.useState<FormField | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [inline, setInline] = React.useState<null | "header" | "static">(null);
  const [inlineText, setInlineText] = React.useState("");
  const [dragId, setDragId] = React.useState<string | null>(null);

  // Settings live on the event doc; update the preview and persist right away.
  const setSetting = React.useCallback((patch: Partial<EventInput>) => {
    setEventField(patch);
    updateEvent(eventId, patch).catch(() => {});
  }, [eventId, setEventField]);

  const reload = React.useCallback(() => {
    listFormFields(eventId).then(setFields).catch(() => setFields([]));
  }, [eventId]);

  const reloadLists = React.useCallback(() => listContactListRecords().then(setLists).catch(() => setLists([])), []);
  React.useEffect(() => { reload(); }, [reload]);
  React.useEffect(() => {
    listTickets(eventId).then(setTickets).catch(() => setTickets([]));
    listEvents().then(setAllEvents).catch(() => setAllEvents([]));
    reloadLists();
  }, [eventId, reloadLists]);

  // ── Adding fields ──
  async function add(make: Pick<FormFieldInput, "label" | "fieldType" | "required" | "options">) {
    await createFormField({ eventId, sortOrder: fields.length, ...make });
    reload();
  }
  function pick(key: string) {
    const quick = QUICK.find((q) => q.key === key);
    if (quick) { add(quick.make()); return; }
    if (key === "custom") { setCreating(true); return; }
    if (key === "divider") { add({ label: "", fieldType: "section_divider", required: false, options: [] }); return; }
    if (key === "header") { setInline("header"); setInlineText(""); return; }
    if (key === "static") { setInline("static"); setInlineText(""); return; }
  }
  async function saveInline() {
    if (!inlineText.trim()) { setInline(null); return; }
    await add({ label: inlineText.trim(), fieldType: inline === "header" ? "section_header" : "static_text", required: false, options: [] });
    setInline(null);
    setInlineText("");
  }

  async function removeField(f: FormField) {
    if (!window.confirm("Delete this field? This cannot be undone.")) return;
    await deleteFormField(f.id);
    reload();
  }

  // ── Drag reorder ──
  function onDragOver(overId: string) {
    if (!dragId || dragId === overId) return;
    setFields((prev) => {
      const from = prev.findIndex((x) => x.id === dragId);
      const to = prev.findIndex((x) => x.id === overId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }
  function onDrop() {
    if (dragId) setFormFieldOrder(fields.map((f) => f.id)).catch(() => {});
    setDragId(null);
  }

  const left = (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: "0 0 16px" }}>Registration form setup</h2>

      {/* Top settings */}
      <Section title="Settings" defaultOpen>
        <CheckRow checked={limitOnePerEmail} onChange={(v) => setSetting({ limitOnePerEmail: v })} label="Limit to one registration per email address" />
        <CheckRow checked={marketingOptIn} onChange={(v) => setSetting({ marketingOptIn: v })} label="Allow registrants to opt in to marketing communications" />
        {marketingOptIn && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: "14px 16px", background: "var(--gray-50)", borderRadius: "var(--radius-md)" }}>
            <OptInListPicker
              value={optInListId}
              lists={lists}
              onSelect={(id) => setSetting({ optInListId: id })}
              onCreate={async (name) => { const id = await createContactList({ name }); await reloadLists(); setSetting({ optInListId: id }); }}
              onRename={async (id, name) => { await updateContactList(id, { name }); await reloadLists(); }}
            />
            <Field label="Label to be used in the form">
              <TextInput value={optInLabel} onChange={(v) => setSetting({ optInLabel: v })} placeholder="I would like to receive your marketing emails." />
            </Field>
          </div>
        )}
      </Section>

      {/* Registration form fields */}
      <Section title="Registration form fields" defaultOpen>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, letterSpacing: ".05em", color: "var(--text-muted)", margin: 0 }}>CONTACT INFORMATION</p>
          <i className="fa-solid fa-pen" style={{ fontSize: 10.5, color: "var(--text-muted)" }} />
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "flex-start", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: "var(--radius-md)", padding: "11px 14px" }}>
          <i className="fa-solid fa-circle-info" style={{ color: "var(--t360-blue)", fontSize: 14, marginTop: 2 }} />
          <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--gray-800)", margin: 0, lineHeight: 1.5 }}>
            By default, we&apos;ll always collect the first name, last name, and email address from the primary registrant.
          </p>
        </div>

        {/* Locked contact fields */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <LockedCard label="First name (Required)" />
          <LockedCard label="Last name (Required)" />
        </div>

        {/* Custom fields */}
        {fields.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {fields.map((f) => (
              <div
                key={f.id}
                draggable
                onDragStart={() => setDragId(f.id)}
                onDragOver={(e) => { e.preventDefault(); onDragOver(f.id); }}
                onDragEnd={onDrop}
                onDrop={onDrop}
                style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", background: "#fff", boxShadow: dragId === f.id ? "var(--shadow-md)" : "var(--shadow-sm)", opacity: dragId === f.id ? 0.6 : 1 }}
              >
                <i className="fa-solid fa-grip-vertical" style={{ cursor: "grab", color: "var(--text-muted)", marginTop: 3, fontSize: 14 }} title="Drag to reorder" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-900)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {f.label || fieldTypeLabel(f.fieldType)}{f.required ? " (Required)" : ""}
                  </p>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)", margin: "3px 0 0" }}>{fieldTypeLabel(f.fieldType)}</p>
                </div>
                <RowMenu
                  editable={isEditable(f.fieldType)}
                  onEdit={() => setEditing(f)}
                  onDelete={() => removeField(f)}
                />
              </div>
            ))}
          </div>
        )}

        {/* Inline header / static text editors */}
        {inline && (
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            {inline === "header" ? (
              <input autoFocus value={inlineText} onChange={(e) => setInlineText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveInline(); }} placeholder="Ex, Attendee information" style={{ ...inputStyle, flex: 1 }} />
            ) : (
              <textarea autoFocus value={inlineText} onChange={(e) => setInlineText(e.target.value)} placeholder="Read-only text shown to registrants" rows={3} style={{ ...inputStyle, flex: 1, resize: "vertical" }} />
            )}
            <BtnPrimary onClick={saveInline}>Add</BtnPrimary>
            <BtnGhost onClick={() => setInline(null)}>Cancel</BtnGhost>
          </div>
        )}

        <AddElementMenu onPick={pick} />
      </Section>

      {/* Bottom bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 6 }}>
        <BtnGhost onClick={onBack}>Back</BtnGhost>
        <BtnPrimary onClick={onContinue}>Continue</BtnPrimary>
      </div>
    </div>
  );

  return (
    <>
      <TwoCol left={left} right={<FormPreview fields={fields} tickets={tickets} event={allEvents.find((e) => e.id === eventId) ?? null} marketingOptIn={marketingOptIn} optInLabel={optInLabel} />} />
      {(creating || editing) && (
        <CustomFieldModal
          eventId={eventId}
          initial={editing ?? undefined}
          sortOrder={editing ? editing.sortOrder : fields.length}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={() => { setCreating(false); setEditing(null); reload(); }}
        />
      )}
    </>
  );
}

function isEditable(t: FieldType): boolean {
  return t !== "section_divider"; // dividers have nothing to edit
}

function LockedCard({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", background: "var(--gray-50)" }}>
      <i className="fa-solid fa-lock" style={{ color: "var(--text-muted)", fontSize: 12.5 }} />
      <span style={{ flex: 1, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, color: "var(--gray-800)" }}>{label}</span>
      <i className="fa-solid fa-grip-vertical" style={{ color: "var(--border-default)", fontSize: 14 }} />
    </div>
  );
}

/* ── Field-card ••• menu ── */
function RowMenu({ editable, onEdit, onDelete }: { editable: boolean; onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div style={{ position: "relative", flex: "none" }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="More" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", fontSize: 15, padding: 4 }}>
        <i className="fa-solid fa-ellipsis" />
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
          <div style={{ position: "absolute", right: 0, top: "100%", zIndex: 21, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 140, overflow: "hidden" }}>
            {editable && (
              <MenuBtn icon="fa-pen" onClick={() => { setOpen(false); onEdit(); }}>Edit</MenuBtn>
            )}
            <MenuBtn icon="fa-trash" danger onClick={() => { setOpen(false); onDelete(); }}>Delete</MenuBtn>
          </div>
        </>
      )}
    </div>
  );
}
function MenuBtn({ icon, children, onClick, danger }: { icon: string; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", border: "none", background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)", fontSize: 13.5, color: danger ? "#b3261e" : "var(--gray-800)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--gray-50)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
    >
      <i className={`fa-solid ${icon}`} style={{ width: 14 }} /> {children}
    </button>
  );
}

/* ── "Add form element" dropdown (opens upward) ── */
function AddElementMenu({ onPick }: { onPick: (key: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const elements: { key: string; icon: string; label: string }[] = [
    { key: "header", icon: "fa-heading", label: "Section header" },
    { key: "divider", icon: "fa-grip-lines", label: "Section divider" },
    { key: "static", icon: "fa-align-left", label: "Static text" },
  ];
  return (
    <div style={{ position: "relative", display: "inline-block", marginTop: 4 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{ display: "inline-flex", alignItems: "center", gap: 8, appearance: "none", cursor: "pointer", background: "#fff", color: "var(--t360-blue)", border: "1.5px solid var(--blue-100)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "9px 18px", borderRadius: "var(--radius-pill)" }}
      >
        <i className="fa-solid fa-plus" style={{ fontSize: 12 }} /> Add form element
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
          <div style={{ position: "absolute", left: 0, bottom: "112%", zIndex: 21, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", minWidth: 230, maxHeight: 340, overflowY: "auto", padding: "6px 0" }}>
            {QUICK.map((q) => (
              <MenuLine key={q.key} onClick={() => { setOpen(false); onPick(q.key); }}>{q.label}</MenuLine>
            ))}
            <MenuLine icon="fa-plus" accent onClick={() => { setOpen(false); onPick("custom"); }}>Custom field</MenuLine>

            <div style={{ borderTop: "1px solid var(--border-subtle)", margin: "6px 0" }} />
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 10.5, letterSpacing: ".05em", color: "var(--text-muted)", margin: "2px 16px 4px" }}>FORM ELEMENTS</p>
            {elements.map((el) => (
              <MenuLine key={el.key} icon={el.icon} onClick={() => { setOpen(false); onPick(el.key); }}>{el.label}</MenuLine>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function MenuLine({ children, onClick, icon, accent }: { children: React.ReactNode; onClick: () => void; icon?: string; accent?: boolean }) {
  return (
    <button type="button" onClick={onClick} style={{ width: "100%", display: "flex", alignItems: "center", gap: 11, padding: "9px 16px", border: "none", background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)", fontSize: 13.5, color: accent ? "var(--t360-blue)" : "var(--gray-800)", fontWeight: accent ? 700 : 400 }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--gray-50)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
    >
      {icon ? <i className={`fa-solid ${icon}`} style={{ width: 15, color: accent ? "var(--t360-blue)" : "var(--text-muted)", fontSize: 12 }} /> : <span style={{ width: 15 }} />}
      {children}
    </button>
  );
}

/* Opt-in list picker: choose an existing Contacts list, create a new one (saved
   to Contacts > Lists), or rename the selected one. */
function OptInListPicker({ value, lists, onSelect, onCreate, onRename }: {
  value: string; lists: ContactListRecord[];
  onSelect: (id: string) => void;
  onCreate: (name: string) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
}) {
  const selectedName = lists.find((l) => l.id === value)?.name ?? "";
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const display = open ? query : selectedName;
  const q = query.trim().toLowerCase();
  const filtered = open && q && q !== selectedName.toLowerCase() ? lists.filter((l) => l.name.toLowerCase().includes(q)) : lists;

  async function create() {
    const name = query.trim() || "Event registrants";
    setBusy(true);
    await onCreate(name).catch(() => {});
    setBusy(false); setOpen(false);
  }
  function pick(l: ContactListRecord) { onSelect(l.id); setQuery(l.name); setOpen(false); }
  async function rename() {
    if (!value) return;
    const name = prompt("Rename list", selectedName);
    if (name && name.trim() && name.trim() !== selectedName) await onRename(value, name.trim());
  }

  const item: React.CSSProperties = { width: "100%", textAlign: "left", padding: "9px 14px", border: "none", background: "#fff", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--gray-800)" };
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
      <div style={{ position: "relative", flex: 1 }}>
        <input value={display} onChange={(e) => setQuery(e.target.value)} onFocus={() => { setQuery(selectedName); setOpen(true); }} placeholder="Choose or create a list" style={{ ...inputStyle, paddingRight: 34 }} />
        <i className="fa-solid fa-chevron-down" style={{ position: "absolute", right: 12, top: 15, color: "var(--text-muted)", fontSize: 11, pointerEvents: "none" }} />
        {open && (
          <>
            <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
            <div style={{ position: "absolute", top: "108%", left: 0, right: 0, zIndex: 21, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)", maxHeight: 260, overflowY: "auto", padding: "4px 0" }}>
              <button type="button" onClick={create} disabled={busy} style={{ ...item, color: "var(--t360-blue)", fontWeight: 700, display: "flex", alignItems: "center", gap: 10 }}>
                <i className="fa-solid fa-circle-plus" /> {busy ? "Creating..." : query.trim() ? `Create "${query.trim()}"` : "Create a new list"}
              </button>
              <div style={{ borderTop: "1px solid var(--border-subtle)", margin: "4px 0" }} />
              {filtered.map((l) => (
                <button key={l.id} type="button" onClick={() => pick(l)} style={{ ...item, background: l.id === value ? "var(--blue-50)" : "#fff" }}>{l.name}</button>
              ))}
              {filtered.length === 0 && <p style={{ padding: "9px 14px", margin: 0, fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)" }}>No matching lists.</p>}
            </div>
          </>
        )}
      </div>
      <button type="button" onClick={rename} disabled={!value} title="Rename selected list" style={{ ...inputStyle, width: 44, flex: "none", cursor: value ? "pointer" : "default", opacity: value ? 1 : 0.4, display: "grid", placeItems: "center", padding: 0 }}>
        <i className="fa-solid fa-pen" style={{ fontSize: 12 }} />
      </button>
    </div>
  );
}
