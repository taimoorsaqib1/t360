"use client";

import React from "react";
import { Button } from "@/components/core/Button";
import { Input } from "@/components/forms/Input";
import { Select } from "@/components/forms/Select";
import { firebaseEnabled } from "@/lib/firebase";
import { compressImageToDataUrl } from "@/lib/image";
import { trashExpired, trashDaysLeft, TRASH_TTL_DAYS } from "@/lib/db";
import type { Timestamp } from "firebase/firestore";

export type FieldType = "text" | "textarea" | "select" | "checkbox" | "number" | "image" | "combobox" | "asyncselect";

export interface FieldDef {
  key: string;
  label: string;
  type?: FieldType;
  options?: { value: string; label: string }[];
  /** For "asyncselect": load the options at render time (e.g. live events). */
  loadOptions?: () => Promise<{ value: string; label: string }[]>;
  placeholder?: string;
  required?: boolean;
  help?: string;
  folder?: string; // for image fields: Storage folder to upload into
}

type WithId = { id: string };

export interface CrudConfig<T extends WithId> {
  title: string;
  description?: string;
  fields: FieldDef[];
  empty: Record<string, unknown>;
  titleKey: keyof T & string;
  subtitle?: (item: T) => string;
  /** When set, items are shown grouped into one card per distinct value of this field. */
  groupBy?: keyof T & string;
  /** Optional: map a raw groupBy value to a friendly heading (e.g. "live" → "Live Courses"). */
  groupLabel?: (value: string) => string;
  /** Optional dropdown filters built from the distinct values of each field. */
  filters?: { key: keyof T & string; label: string; order?: string[] }[];
  /** Optional segmented toggle that filters the list to one value of a field. */
  segments?: { key: keyof T & string; options: { value: string; label: string }[] };
  /** Within each group card, split rows under sub-headings by this field (e.g. month). */
  subGroupBy?: keyof T & string;
  /** Order for sub-group headings (e.g. calendar month order); others follow alphabetically. */
  subGroupOrder?: string[];
  list: () => Promise<T[]>;
  create: (data: Omit<T, "id">) => Promise<string>;
  update: (id: string, data: Partial<Omit<T, "id">>) => Promise<void>;
  remove: (id: string) => Promise<void>; // permanent hard delete (also used as "delete forever")
  transform?: (data: Record<string, unknown>) => Record<string, unknown>;
  /** When true, each row gets a "Duplicate" action that opens the editor
      pre-filled with a copy of the item (saved as a new record). */
  allowDuplicate?: boolean;
  /** When set, "Delete" moves items to a Trash tab (soft delete) with 30-day
      auto-purge, instead of deleting immediately. `list` must include trashed
      items (the *All variant). */
  recycleBin?: {
    trash: (id: string) => Promise<void>;
    restore: (id: string) => Promise<void>;
  };
}

type Trashable = { deleted?: boolean; deletedAt?: Timestamp | null };

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

/* For combobox fields, fold any values already saved in existing items into the
   datalist so previously-created options (e.g. a new group) stay available. */
function withDynamicOptions<T extends WithId>(field: FieldDef, items: T[]): FieldDef {
  if (field.type !== "combobox") return field;
  const existing = new Set((field.options ?? []).map((o) => o.value));
  const extra = Array.from(
    new Set(items.map((it) => String((it as Record<string, unknown>)[field.key] ?? "")).filter(Boolean)),
  )
    .filter((v) => !existing.has(v))
    .map((v) => ({ value: v, label: v }));
  return extra.length ? { ...field, options: [...(field.options ?? []), ...extra] } : field;
}

export function CrudManager<T extends WithId>(cfg: CrudConfig<T>) {
  const [items, setItems] = React.useState<T[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<Record<string, unknown>>(cfg.empty);
  const [showForm, setShowForm] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  // Open groups (accordion). Default collapsed; a group is expanded only when present here.
  const [open, setOpen] = React.useState<Record<string, boolean>>({});
  const [tab, setTab] = React.useState<"active" | "trash">("active");
  // Active filter selections (key → chosen value, or "" for All).
  const [filterVals, setFilterVals] = React.useState<Record<string, string>>({});
  const [segment, setSegment] = React.useState<string>(cfg.segments?.options[0]?.value ?? "");

  const rec = (it: T) => it as unknown as Trashable;
  const isDeleted = (it: T) => Boolean(rec(it).deleted);

  // Fetch, and (when a recycle bin is configured) purge anything past the
  // 30-day retention window before showing the list.
  const load = async (): Promise<T[]> => {
    const data = await cfg.list();
    if (!cfg.recycleBin) return data;
    const expired = data.filter((it) => isDeleted(it) && trashExpired(rec(it).deletedAt));
    if (expired.length) {
      await Promise.all(expired.map((it) => cfg.remove(it.id).catch(() => {})));
      const dead = new Set(expired.map((it) => it.id));
      return data.filter((it) => !dead.has(it.id));
    }
    return data;
  };

  const reload = async () => {
    setLoading(true);
    try {
      setItems(await load());
      setError("");
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    let active = true;
    load()
      .then((data) => active && (setItems(data), setLoading(false)))
      .catch((e) => active && (setError(msg(e)), setLoading(false)));
    return () => {
      active = false;
    };
    // load once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setField = (key: string, value: unknown) => setForm((p) => ({ ...p, [key]: value }));

  const startAdd = () => {
    setEditingId(null);
    setForm(cfg.empty);
    setShowForm(true);
    setError("");
  };
  const startEdit = (item: T) => {
    setEditingId(item.id);
    setForm({ ...cfg.empty, ...item });
    setShowForm(true);
    setError("");
  };
  // Duplicate: instantly create a NEW record copied from this item, with
  // "(Copy)" appended to the title. Appears in the list right away, ready to edit.
  const duplicate = (item: T) => run(async () => {
    const copy: Record<string, unknown> = { ...cfg.empty, ...item };
    delete copy.id;
    delete (copy as Trashable).deleted;
    delete (copy as Trashable).deletedAt;
    if (typeof copy[cfg.titleKey] === "string") copy[cfg.titleKey] = `${copy[cfg.titleKey]} (Copy)`;
    const payload = (cfg.transform ? cfg.transform(copy) : copy) as Omit<T, "id">;
    await cfg.create(payload);
  });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data: Record<string, unknown> = { ...form };
      delete data.id;
      const payload = (cfg.transform ? cfg.transform(data) : data) as Omit<T, "id">;
      if (editingId) await cfg.update(editingId, payload);
      else await cfg.create(payload);
      setShowForm(false);
      setEditingId(null);
      await reload();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
      await reload();
    } catch (e) {
      setError(msg(e));
    }
  };

  // "Delete" in the active list: soft-delete to Trash when a bin is configured,
  // otherwise an immediate permanent delete (legacy behaviour).
  const del = (id: string) => {
    if (cfg.recycleBin) return run(() => cfg.recycleBin!.trash(id));
    if (!window.confirm("Delete this item? This cannot be undone.")) return;
    run(() => cfg.remove(id));
  };
  const restore = (id: string) => run(() => cfg.recycleBin!.restore(id));
  const forever = (id: string) => {
    if (!window.confirm("Permanently delete this item? This cannot be undone.")) return;
    run(() => cfg.remove(id));
  };

  // A single item row. `flat` = inside a group card (divider, not its own card).
  // In the Trash tab the actions become Restore + Delete forever.
  const renderRow = (item: T, flat = false, first = false, trashMode = false) => (
    <div
      key={item.id}
      style={{
        background: "#fff",
        border: flat ? "none" : "1px solid var(--border-subtle)",
        borderTop: flat && !first ? "1px solid var(--border-subtle)" : undefined,
        borderRadius: flat ? 0 : "var(--radius-md)",
        boxShadow: flat ? "none" : "var(--shadow-xs)",
        padding: flat ? "12px 4px" : "16px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--gray-900)", margin: 0 }}>
          {String(item[cfg.titleKey] ?? "(untitled)")}
        </p>
        {trashMode ? (
          <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "3px 0 0" }}>
            Auto-deletes in {trashDaysLeft(rec(item).deletedAt)} day{trashDaysLeft(rec(item).deletedAt) === 1 ? "" : "s"}
          </p>
        ) : (
          cfg.subtitle && (
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "3px 0 0" }}>
              {cfg.subtitle(item)}
            </p>
          )
        )}
      </div>
      <div style={{ display: "flex", gap: 8, flex: "none" }}>
        {trashMode ? (
          <>
            <Button variant="secondary" size="sm" onClick={() => restore(item.id)} iconLeft={<i className="fa-solid fa-rotate-left" />}>
              Restore
            </Button>
            <Button variant="ghost" size="sm" onClick={() => forever(item.id)} style={{ color: "var(--error)", border: "2px solid var(--error)" }}>
              Delete forever
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" size="sm" onClick={() => startEdit(item)}>
              Edit
            </Button>
            {cfg.allowDuplicate && (
              <Button variant="secondary" size="sm" onClick={() => duplicate(item)} iconLeft={<i className="fa-solid fa-copy" />}>
                Duplicate
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => del(item.id)} style={{ color: "var(--error)", border: "2px solid var(--error)" }}>
              Delete
            </Button>
          </>
        )}
      </div>
    </div>
  );

  // Active vs trashed split (trash only used when a recycle bin is configured).
  const allActive = cfg.recycleBin ? items.filter((it) => !isDeleted(it)) : items;
  const trashItems = cfg.recycleBin ? items.filter((it) => isDeleted(it)) : [];
  const inTrash = cfg.recycleBin && tab === "trash";

  const fieldVal = (it: T, key: string) => String((it as Record<string, unknown>)[key] ?? "");
  // Distinct, ordered option values for a filter/sub-group field.
  const distinctSorted = (key: string, order?: string[]) => {
    const vals = Array.from(new Set(allActive.map((it) => fieldVal(it, key)).filter(Boolean)));
    return vals.sort((a, b) => {
      if (order) { const ia = order.indexOf(a), ib = order.indexOf(b); if (ia !== -1 || ib !== -1) return (ia === -1 ? 1e9 : ia) - (ib === -1 ? 1e9 : ib); }
      return a.localeCompare(b, undefined, { numeric: true });
    });
  };

  // Apply the segmented toggle + dropdown filters to the active list.
  const activeItems = allActive
    .filter((it) => !cfg.segments || fieldVal(it, cfg.segments.key as string) === segment)
    .filter((it) => (cfg.filters ?? []).every((f) => !filterVals[f.key] || fieldVal(it, f.key) === filterVals[f.key]));
  const shown = inTrash ? trashItems : activeItems;

  // Distinct groups from the (filtered) active list when groupBy is set.
  const groups = cfg.groupBy
    ? Array.from(new Set(activeItems.map((it) => fieldVal(it, cfg.groupBy as string) || "Ungrouped"))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    : [];
  const toggleGroup = (g: string) => setOpen((p) => ({ ...p, [g]: !p[g] }));
  const allOpen = groups.length > 0 && groups.every((g) => open[g]);
  const setAll = (value: boolean) => setOpen(Object.fromEntries(groups.map((g) => [g, value])));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 6 }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--gray-900)", margin: 0 }}>
            {cfg.title}
          </h1>
          {cfg.description && (
            <p style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--text-muted)", margin: "6px 0 0" }}>
              {cfg.description}
            </p>
          )}
        </div>
        {!showForm && !inTrash && (
          <Button variant="accent" onClick={startAdd} iconLeft={<i className="fa-solid fa-plus" />}>
            Add new
          </Button>
        )}
      </div>

      {cfg.recycleBin && !showForm && (
        <RbTabs
          tab={tab}
          onChange={setTab}
          activeCount={activeItems.length}
          trashCount={trashItems.length}
        />
      )}

      {!firebaseEnabled && (
        <Notice>Firestore isn&apos;t configured. Add your keys to .env.local and restart to enable saving.</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}

      {showForm && (
        <form
          onSubmit={save}
          style={{
            background: "#fff",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-lg)",
            boxShadow: "var(--shadow-sm)",
            padding: 24,
            margin: "20px 0",
            display: "grid",
            gap: 16,
          }}
        >
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--gray-900)", margin: 0 }}>
            {editingId ? "Edit" : "New"}
          </h2>
          {cfg.fields.map((f) => (
            <Field key={f.key} field={withDynamicOptions(f, items)} value={form[f.key]} onChange={(v) => setField(f.key, v)} />
          ))}
          <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
            <Button variant="primary" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </Button>
            <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* Segmented toggle */}
      {cfg.segments && !showForm && !inTrash && (
        <div style={{ display: "inline-flex", gap: 4, padding: 4, background: "var(--gray-100)", borderRadius: "var(--radius-pill)", marginTop: 18 }}>
          {cfg.segments.options.map((o) => {
            const on = segment === o.value;
            return (
              <button key={o.value} type="button" onClick={() => setSegment(o.value)} style={{ appearance: "none", border: "none", cursor: on ? "default" : "pointer", background: on ? "#fff" : "transparent", color: on ? "var(--t360-blue)" : "var(--text-muted)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "8px 20px", borderRadius: "var(--radius-pill)", boxShadow: on ? "var(--shadow-sm)" : "none" }}>
                {o.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Filter bar */}
      {cfg.filters && cfg.filters.length > 0 && !showForm && !inTrash && (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
          {cfg.filters.map((f) => {
            const opts = distinctSorted(f.key as string, f.order);
            return (
              <label key={f.key as string} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--text-muted)" }}>{f.label}</span>
                <select
                  value={filterVals[f.key as string] ?? ""}
                  onChange={(e) => setFilterVals((p) => ({ ...p, [f.key as string]: e.target.value }))}
                  style={{ fontFamily: "var(--font-body)", fontSize: 14, padding: "9px 12px", borderRadius: "var(--radius-md)", border: "1.5px solid var(--border-default)", background: "#fff", minWidth: 150 }}
                >
                  <option value="">All {f.label.toLowerCase()}s</option>
                  {opts.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </label>
            );
          })}
          {Object.values(filterVals).some(Boolean) && (
            <button type="button" onClick={() => setFilterVals({})} style={{ appearance: "none", border: "1.5px solid var(--border-default)", background: "#fff", borderRadius: "var(--radius-pill)", padding: "9px 16px", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--gray-800)" }}>
              Clear filters
            </button>
          )}
        </div>
      )}

      <div style={{ marginTop: 20, display: "grid", gap: cfg.groupBy && !inTrash ? 20 : 12 }}>
        {loading ? (
          <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>
        ) : shown.length === 0 ? (
          <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>
            {inTrash ? "Trash is empty." : "Nothing here yet. Click “Add new” to create the first one."}
          </p>
        ) : inTrash ? (
          <>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "0 0 4px" }}>
              <i className="fa-solid fa-circle-info" style={{ marginRight: 6 }} />
              Items in Trash are automatically deleted forever after {TRASH_TTL_DAYS} days.
            </p>
            {trashItems.map((item) => renderRow(item, false, false, true))}
          </>
        ) : cfg.groupBy ? (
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
            {groups.map((group) => {
              const rows = activeItems.filter((it) => String((it as Record<string, unknown>)[cfg.groupBy as string] ?? "Ungrouped") === group);
              const isOpen = !!open[group];
              return (
                <div
                  key={group}
                  style={{
                    background: "#fff",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "var(--radius-lg)",
                    boxShadow: "var(--shadow-sm)",
                    overflow: "hidden",
                  }}
                >
                  <GroupHeader title={cfg.groupLabel ? cfg.groupLabel(group) : group} count={rows.length} open={isOpen} onClick={() => toggleGroup(group)} />
                  {isOpen && (
                    <div style={{ padding: "6px 18px 10px" }}>
                      {cfg.subGroupBy ? (
                        // Split rows under month-style sub-headings with dividers.
                        Array.from(new Set(rows.map((it) => fieldVal(it, cfg.subGroupBy as string) || "Other")))
                          .sort((a, b) => {
                            const order = cfg.subGroupOrder;
                            if (order) { const ia = order.indexOf(a), ib = order.indexOf(b); if (ia !== -1 || ib !== -1) return (ia === -1 ? 1e9 : ia) - (ib === -1 ? 1e9 : ib); }
                            return a.localeCompare(b, undefined, { numeric: true });
                          })
                          .map((sub) => {
                            const subRows = rows.filter((it) => (fieldVal(it, cfg.subGroupBy as string) || "Other") === sub);
                            return (
                              <div key={sub}>
                                <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "12px 0 2px" }}>
                                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 12.5, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--t360-blue)" }}>{sub}</span>
                                  <span style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-muted)" }}>{subRows.length}</span>
                                  <span style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
                                </div>
                                {subRows.map((item, i) => renderRow(item, true, i === 0))}
                              </div>
                            );
                          })
                      ) : (
                        rows.map((item, i) => renderRow(item, true, i === 0))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        ) : (
          activeItems.map((item) => renderRow(item))
        )}
      </div>
    </div>
  );
}

/* ── recycle-bin tabs ───────────────────────────────────────── */

function RbTab({ id, label, icon, count, tab, onChange }: { id: "active" | "trash"; label: string; icon: string; count: number; tab: "active" | "trash"; onChange: (t: "active" | "trash") => void }) {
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
        transition: "background var(--dur-fast), border-color var(--dur-fast)",
      }}
    >
      <i className={icon} />
      {label}
      <span style={{ fontSize: 12, opacity: on ? 0.9 : 0.6 }}>{count}</span>
    </button>
  );
}
function RbTabs({ tab, onChange, activeCount, trashCount }: { tab: "active" | "trash"; onChange: (t: "active" | "trash") => void; activeCount: number; trashCount: number }) {
  return (
    <div style={{ display: "flex", gap: 10, margin: "16px 0 0" }}>
      <RbTab id="active" label="Active" icon="fa-solid fa-list" count={activeCount} tab={tab} onChange={onChange} />
      <RbTab id="trash" label="Trash" icon="fa-solid fa-trash" count={trashCount} tab={tab} onChange={onChange} />
    </div>
  );
}

/* ── grouped accordion header ───────────────────────────────── */

function GroupHeader({ title, count, open, onClick }: { title: string; count: number; open: boolean; onClick: () => void }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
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
      <i
        className="fa-solid fa-chevron-right"
        style={{ fontSize: 12, color: "var(--t360-blue)", transform: open ? "rotate(90deg)" : "none", transition: "transform var(--dur-base)" }}
      />
      <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, color: "var(--gray-900)", margin: 0 }}>
        {title}
      </h3>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--t360-blue)", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: "var(--radius-pill)", padding: "2px 9px" }}>
        {count}
      </span>
    </button>
  );
}

/* ── field + notice ─────────────────────────────────────────── */

function Field({ field, value, onChange }: { field: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const type = field.type ?? "text";

  if (type === "checkbox") {
    return (
      <label style={{ display: "inline-flex", alignItems: "center", gap: 10, fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14, color: "var(--gray-800)", cursor: "pointer" }}>
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} style={{ width: 18, height: 18 }} />
        {field.label}
      </label>
    );
  }
  if (type === "image") {
    return <ImageField field={field} value={String(value ?? "")} onChange={onChange} />;
  }
  if (type === "combobox") {
    return <ComboField field={field} value={String(value ?? "")} onChange={onChange} />;
  }
  if (type === "asyncselect") {
    return <AsyncSelectField field={field} value={String(value ?? "")} onChange={onChange} />;
  }
  if (type === "select") {
    return (
      <Select
        label={field.label}
        options={field.options ?? []}
        value={String(value ?? "")}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  if (type === "textarea") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <label style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14, color: "var(--gray-800)" }}>{field.label}</label>
        <textarea
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          required={field.required}
          rows={8}
          style={{
            fontFamily: "var(--font-body)",
            fontSize: 15,
            color: "var(--gray-900)",
            padding: "12px 15px",
            borderRadius: "var(--radius-md)",
            border: "1.5px solid var(--border-default)",
            outline: "none",
            background: "var(--white)",
            width: "100%",
            resize: "vertical",
          }}
        />
        {field.help && <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{field.help}</span>}
      </div>
    );
  }
  return (
    <Input
      label={field.label}
      type={type === "number" ? "number" : "text"}
      placeholder={field.placeholder}
      required={field.required}
      helper={field.help}
      value={type === "number" ? (value as number | undefined ?? "") : String(value ?? "")}
      onChange={(e) => onChange(type === "number" ? Number(e.target.value) : e.target.value)}
    />
  );
}

/* A select whose options are loaded at render time (e.g. the list of live
   events). Options are fetched once on mount via field.loadOptions. */
function AsyncSelectField({ field, value, onChange }: { field: FieldDef; value: string; onChange: (v: unknown) => void }) {
  const [options, setOptions] = React.useState<{ value: string; label: string }[]>([]);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    let active = true;
    (field.loadOptions?.() ?? Promise.resolve([]))
      .then((opts) => { if (active) { setOptions(opts); setLoading(false); } })
      .catch(() => active && setLoading(false));
    return () => { active = false; };
  }, [field]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <Select label={field.label} options={options} value={value} onChange={(e) => onChange(e.target.value)} />
      {loading ? <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Loading options...</span> : field.help && <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{field.help}</span>}
    </div>
  );
}

function ComboField({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string;
  onChange: (v: unknown) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [hoverIdx, setHoverIdx] = React.useState(-1);
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [focus, setFocus] = React.useState(false);

  const options = field.options ?? [];
  const q = value.trim().toLowerCase();
  // When the value exactly matches an option it's a committed selection (e.g. the
  // pre-filled default), so show the full list. Only filter while the user is
  // typing a value that isn't yet an exact match.
  const exactMatch = options.some((o) => o.value === value || o.label.toLowerCase() === q);
  const filtered = q && !exactMatch ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;

  React.useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const choose = (val: string) => {
    onChange(val);
    setOpen(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14, color: "var(--gray-800)" }}>{field.label}</label>
      <div ref={wrapRef} style={{ position: "relative" }}>
        <input
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setFocus(true);
            setOpen(true);
          }}
          onBlur={() => setFocus(false)}
          placeholder={field.placeholder}
          required={field.required}
          autoComplete="off"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: 15,
            color: "var(--gray-900)",
            padding: "12px 40px 12px 15px",
            borderRadius: "var(--radius-md)",
            border: `1.5px solid ${focus ? "var(--t360-blue)" : "var(--border-default)"}`,
            outline: "none",
            background: "var(--white)",
            boxShadow: focus ? "var(--ring)" : "none",
            width: "100%",
          }}
        />
        <span
          onMouseDown={(e) => {
            e.preventDefault();
            setOpen((o) => !o);
          }}
          style={{ position: "absolute", right: 15, top: "50%", transform: "translateY(-50%)", color: "var(--gray-500)", fontSize: 12, cursor: "pointer" }}
        >
          ▼
        </span>

        {open && (filtered.length > 0 || (q && !options.some((o) => o.label.toLowerCase() === q))) && (
          <ul
            style={{
              position: "absolute",
              top: "calc(100% + 4px)",
              left: 0,
              right: 0,
              zIndex: 20,
              listStyle: "none",
              margin: 0,
              padding: 4,
              maxHeight: 240,
              overflowY: "auto",
              background: "#fff",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md)",
              boxShadow: "var(--shadow-lg)",
            }}
          >
            {filtered.map((o, i) => (
              <li
                key={o.value}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(o.value);
                }}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(-1)}
                style={{
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                  fontFamily: "var(--font-body)",
                  fontSize: 14.5,
                  color: "var(--gray-900)",
                  cursor: "pointer",
                  background: hoverIdx === i ? "var(--blue-50)" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                {o.label}
                {value === o.value && <i className="fa-solid fa-check" style={{ color: "var(--t360-blue)", fontSize: 12 }} />}
              </li>
            ))}
            {/* Offer the typed text as a new entry when it isn't an exact match. */}
            {q && !options.some((o) => o.label.toLowerCase() === q) && (
              <li
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(value.trim());
                }}
                style={{
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                  fontFamily: "var(--font-body)",
                  fontSize: 14.5,
                  color: "var(--t360-blue)",
                  cursor: "pointer",
                  borderTop: filtered.length ? "1px solid var(--border-subtle)" : "none",
                  marginTop: filtered.length ? 4 : 0,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <i className="fa-solid fa-plus" style={{ fontSize: 11 }} />
                Add new group “{value.trim()}”
              </li>
            )}
          </ul>
        )}
      </div>
      {field.help && <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{field.help}</span>}
    </div>
  );
}

function ImageField({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string;
  onChange: (v: unknown) => void;
}) {
  const [uploading, setUploading] = React.useState(false);
  const [err, setErr] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setUploading(true);
    try {
      const url = await compressImageToDataUrl(file);
      onChange(url);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14, color: "var(--gray-800)" }}>
        {field.label}
      </label>

      {value ? (
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Preview"
            style={{ width: 96, height: 64, objectFit: "cover", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-subtle)", background: "var(--gray-50)" }}
          />
          <Button variant="ghost" size="sm" type="button" onClick={() => onChange("")} style={{ color: "var(--error)", border: "2px solid var(--error)" }}>
            Remove
          </Button>
        </div>
      ) : null}

      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input ref={inputRef} type="file" accept="image/*" onChange={pick} style={{ display: "none" }} />
        <Button variant="secondary" size="sm" type="button" disabled={uploading} onClick={() => inputRef.current?.click()} iconLeft={<i className="fa-solid fa-arrow-up-from-bracket" />}>
          {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
        </Button>
        <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>or paste a URL below</span>
      </div>

      <Input
        label=""
        type="text"
        placeholder="https://… image URL"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />

      {err && <span style={{ fontSize: 12.5, color: "var(--error)" }}>{err}</span>}
      {field.help && <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{field.help}</span>}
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
