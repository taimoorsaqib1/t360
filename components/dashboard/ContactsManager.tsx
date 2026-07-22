"use client";

import React from "react";
import {
  listSubscribers, createSubscriber, importSubscriber, updateSubscriber, setSubscriberStatus,
  setListMembership, trashSubscriber, trashSubscriberWithList, restoreSubscriber, deleteSubscriberForever,
  listContactListRecordsAll, createContactList, updateContactList, deleteContactList,
  trashContactList, restoreContactList, ensurePermanentLists, isPermanentListName,
  DIST_LIST_NAME, BLOG_LIST_NAME,
  trashExpired, trashDaysLeft, TRASH_TTL_DAYS, formatReceived,
  type Subscriber, type ContactListRecord, type SubscriberStatus,
} from "@/lib/db";
import { parseCsv, mapContactRows, contactFieldsFrom } from "@/lib/csv";
import { listAllCampaignEvents, hashRecipient, type CampaignEvent } from "@/lib/campaigns";

const ALL = "all";
const MS_30_DAYS = 30 * 24 * 60 * 60 * 1000;

function fmtDate(ts?: { toDate?: () => Date } | null): string {
  const d = ts?.toDate?.();
  if (!d) return "—";
  return d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });
}

export function ContactsManager() {
  const [lists, setLists] = React.useState<ContactListRecord[] | null>(null);
  const [contacts, setContacts] = React.useState<Subscriber[] | null>(null);
  const [selectedList, setSelectedList] = React.useState<string>(ALL);
  const [view, setView] = React.useState<"active" | "trash">("active");
  const [statusFilter, setStatusFilter] = React.useState<"all" | SubscriberStatus>("all");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [modal, setModal] = React.useState<{ mode: "create" } | { mode: "edit"; contact: Subscriber } | null>(null);
  const [newListName, setNewListName] = React.useState("");
  const [creatingList, setCreatingList] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [events, setEvents] = React.useState<CampaignEvent[]>([]);
  const [showInsights, setShowInsights] = React.useState(true);
  const [insightScope, setInsightScope] = React.useState<string>("");
  const [focus, setFocus] = React.useState<InsightFocus | null>(null);
  const tableRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => { listAllCampaignEvents().then(setEvents).catch(() => setEvents([])); }, []);
  const bucketOf = React.useMemo(() => buildEngagement(events), [events]);

  // Clicking an insight card filters the table to that segment, within whichever
  // Insights list (Distribution List / Blog subscribers) is selected.
  function applyFocus(f: InsightFocus) {
    setFocus(f);
    setSelectedList(scope || ALL);
    setView("active");
    setSelected(new Set());
    setStatusFilter("all");
    requestAnimationFrame(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  const focusLabel = !focus ? "" :
    focus.kind === "status" ? (focus.value === "subscribed" ? "Subscribed" : "Unsubscribed") :
    focus.kind === "new30" ? "New subscribers (30 days)" :
    focus.bucket === "most" ? "Most engaged" : focus.bucket === "some" ? "Somewhat engaged" : focus.bucket === "least" ? "Least engaged" : "Everyone else";

  // Loads contacts + lists together and auto-purges anything past the 30-day
  // window: expired trashed lists (with their attached contacts) and expired
  // loose (individually) trashed contacts.
  const loadAll = React.useCallback(() => {
    Promise.all([listSubscribers(), listContactListRecordsAll()]).then(async ([subs, allLists]) => {
      const expiredLists = allLists.filter((l) => l.deleted && trashExpired(l.deletedAt));
      const expiredListIds = new Set(expiredLists.map((l) => l.id));
      const looseExpired = subs.filter((x) => x.deleted && !x.trashedWithList && trashExpired(x.deletedAt));
      const listContactsExpired = subs.filter((x) => x.deleted && x.trashedWithList && expiredListIds.has(x.trashedWithList));
      const purgeContacts = [...looseExpired, ...listContactsExpired];
      if (purgeContacts.length) await Promise.allSettled(purgeContacts.map((x) => deleteSubscriberForever(x.id)));
      if (expiredLists.length) await Promise.allSettled(expiredLists.map((l) => deleteContactList(l.id)));
      const goneC = new Set(purgeContacts.map((x) => x.id));
      const goneL = new Set(expiredLists.map((l) => l.id));
      setContacts(subs.filter((x) => !goneC.has(x.id)));
      setLists(allLists.filter((l) => !goneL.has(l.id)));
    }).catch(() => { setContacts([]); setLists([]); });
  }, []);
  const loadContacts = loadAll;
  const loadLists = loadAll;
  React.useEffect(() => { loadAll(); }, [loadAll]);
  // Make sure the permanent "Blog subscribers" and "Distribution List" lists
  // exist and their public sign-ups are filed into them. Guarded so React's dev
  // double-invoke can't create duplicate lists.
  const ensuredRef = React.useRef(false);
  React.useEffect(() => {
    if (ensuredRef.current) return;
    ensuredRef.current = true;
    ensurePermanentLists().then(() => loadAll()).catch(() => {});
  }, [loadAll]);

  const listName = (id: string) => lists?.find((l) => l.id === id)?.name ?? "";
  const activeLists = (lists ?? []).filter((l) => !l.deleted);
  // The two permanent lists get their own Insights scope (toggle) alongside "All".
  const listByName = (name: string) => activeLists.find((l) => l.name.trim().toLowerCase() === name.toLowerCase());
  const distList = listByName(DIST_LIST_NAME);
  const blogList = listByName(BLOG_LIST_NAME);
  const insightScopes = [
    ...(distList ? [{ id: distList.id, label: DIST_LIST_NAME }] : []),
    ...(blogList ? [{ id: blogList.id, label: BLOG_LIST_NAME }] : []),
  ];
  // Default to the first available list; fall back if the scoped list disappears
  // (e.g. before lists finish loading).
  const scope = insightScopes.some((s) => s.id === insightScope) ? insightScope : (insightScopes[0]?.id ?? "");
  const trashedLists = (lists ?? []).filter((l) => l.deleted);
  const allContacts = (contacts ?? []).filter((c) => !c.deleted);
  // Contacts feeding the Insights panel, narrowed to the chosen list (toggle).
  const insightContacts = scope ? allContacts.filter((c) => (c.lists || []).includes(scope)) : [];
  const trashContacts = (contacts ?? []).filter((c) => c.deleted);
  const looseTrash = trashContacts.filter((c) => !c.trashedWithList);
  const isTrash = view === "trash";

  const q = query.trim().toLowerCase();
  const matchesQuery = (c: Subscriber) =>
    !q || [c.email, c.firstName, c.lastName, c.phone, c.name].filter(Boolean).join(" ").toLowerCase().includes(q);

  // Active view: contacts in the selected list, honoring the status filter.
  const inList = selectedList === ALL ? allContacts : allContacts.filter((c) => (c.lists || []).includes(selectedList));
  const matchesFocus = (c: Subscriber) => {
    if (!focus) return true;
    if (focus.kind === "status") return (c.status ?? "subscribed") === focus.value;
    if (focus.kind === "new30") return isNew30(c);
    return (c.status ?? "subscribed") === "subscribed" && bucketOf(c.email) === focus.bucket;
  };
  const visible = isTrash
    ? looseTrash.filter(matchesQuery)
    : inList.filter((c) => {
        if (focus) { if (!matchesFocus(c)) return false; }
        else if (statusFilter !== "all" && (c.status ?? "subscribed") !== statusFilter) return false;
        return matchesQuery(c);
      });
  const activeCount = inList.filter((c) => (c.status ?? "subscribed") === "subscribed").length;

  const countFor = (id: string) => (id === ALL ? allContacts.length : allContacts.filter((c) => (c.lists || []).includes(id)).length);

  function toggleSel(id: string, on: boolean) {
    setSelected((p) => { const n = new Set(p); on ? n.add(id) : n.delete(id); return n; });
  }
  const allChecked = visible.length > 0 && visible.every((c) => selected.has(c.id));

  // Download the contacts currently in view (respects the selected list, search,
  // and status filter) as a CSV.
  function exportCsv() {
    const header = ["First Name", "Last Name", "Email", "Phone", "Status", "Lists", "Language Combination", "Source", "Signed Up"];
    const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = visible.map((c) => [
      c.firstName ?? "", c.lastName ?? "", c.email ?? "", c.phone ?? "",
      c.status ?? "subscribed",
      (c.lists || []).map((id) => listName(id)).filter(Boolean).join("; "),
      c.languageCombination ?? "", c.source ?? "", formatReceived(c.createdAt),
    ]);
    const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
    const label = selectedList === ALL ? "contacts" : (listName(selectedList) || "contacts").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${label}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function doCreateList() {
    const name = newListName.trim();
    if (!name) return;
    // Don't let a manual list collide with a built-in (permanent) list name.
    if (isPermanentListName(name)) {
      setNotice(`"${name}" is a built-in list and already exists.`);
      return;
    }
    setCreatingList(false);
    setNewListName("");
    await createContactList({ name });
    loadLists();
  }
  async function renameList(l: ContactListRecord) {
    const name = prompt("Rename list", l.name);
    if (!name || name.trim() === l.name) return;
    await updateContactList(l.id, { name: name.trim() });
    loadLists();
  }
  // Duplicate a list: create a new "<name> (Copy)" list with the same members.
  // Works on any list, including the locked ones — the copy is a normal,
  // editable list (the "(Copy)" name is never a permanent one).
  async function duplicateList(l: ContactListRecord) {
    const members = allContacts.filter((c) => (c.lists || []).includes(l.id));
    const name = `${l.name} (Copy)`;
    const newId = await createContactList({ name });
    await Promise.allSettled(members.map((c) => setListMembership(c.id, newId, true)));
    loadAll();
    setNotice(`Duplicated "${l.name}" to "${name}" with ${members.length} contact${members.length === 1 ? "" : "s"}.`);
  }
  // Delete a list → move it to Trash with the contacts that belong to no other
  // (active) list. Contacts also in another active list are kept alive and just
  // detached from this one. Restoring the list brings its contacts back.
  async function removeList(l: ContactListRecord) {
    const inList = allContacts.filter((c) => (c.lists || []).includes(l.id));
    const otherActiveIds = new Set(activeLists.filter((x) => x.id !== l.id).map((x) => x.id));
    const shared = inList.filter((c) => (c.lists || []).some((id) => otherActiveIds.has(id)));
    const exclusive = inList.filter((c) => !shared.includes(c));

    const msg = `Delete the list "${l.name}" and move its ${exclusive.length} contact${exclusive.length === 1 ? "" : "s"} to Trash?`
      + (shared.length ? `\n\n${shared.length} contact${shared.length === 1 ? " that also belongs" : "s that also belong"} to other lists will stay there.` : "")
      + `\n\nYou can restore the whole list from Trash within ${TRASH_TTL_DAYS} days.`;
    if (!confirm(msg)) return;

    await Promise.allSettled(shared.map((c) => setListMembership(c.id, l.id, false)));
    await Promise.allSettled(exclusive.map((c) => trashSubscriberWithList(c.id, l.id)));
    await trashContactList(l.id);
    if (selectedList === l.id) setSelectedList(ALL);
    loadAll();
    setNotice(`Moved the list "${l.name}" to Trash with ${exclusive.length} contact${exclusive.length === 1 ? "" : "s"}.${shared.length ? ` ${shared.length} shared contact${shared.length === 1 ? " was kept" : "s were kept"} in other lists.` : ""}`);
  }

  // Restore a trashed list: bring the list back and un-trash the contacts that
  // were removed with it (they still carry the list id, so they rejoin it).
  async function restoreList(l: ContactListRecord) {
    await restoreContactList(l.id);
    const its = (contacts ?? []).filter((c) => c.trashedWithList === l.id);
    await Promise.allSettled(its.map((c) => restoreSubscriber(c.id)));
    loadAll();
    setNotice(`Restored the list "${l.name}" with ${its.length} contact${its.length === 1 ? "" : "s"}.`);
  }

  // Permanently delete a trashed list and the contacts that were trashed with it.
  async function deleteListForever(l: ContactListRecord) {
    const its = (contacts ?? []).filter((c) => c.trashedWithList === l.id);
    if (!confirm(`Permanently delete "${l.name}" and its ${its.length} contact${its.length === 1 ? "" : "s"}? This cannot be undone.`)) return;
    await Promise.allSettled(its.map((c) => deleteSubscriberForever(c.id)));
    await deleteContactList(l.id);
    loadAll();
    setNotice(`Permanently deleted the list "${l.name}" and ${its.length} contact${its.length === 1 ? "" : "s"}.`);
  }
  const trashedListCount = (l: ContactListRecord) => (contacts ?? []).filter((c) => c.trashedWithList === l.id).length;

  async function bulk(action: "subscribe" | "unsubscribe" | "delete" | "restore" | "forever" | "addList" | "removeList", listId?: string) {
    const ids = Array.from(selected);
    if (!ids.length) return;
    if (action === "delete" && !confirm(`Move ${ids.length} contact(s) to Trash? They auto-delete after ${TRASH_TTL_DAYS} days.`)) return;
    if (action === "forever" && !confirm(`Permanently delete ${ids.length} contact(s)? This cannot be undone.`)) return;

    // Run each contact independently so one bad document can't abort the whole
    // batch, and count successes/failures instead of failing silently.
    const results = await Promise.allSettled(ids.map((id) => {
      if (action === "subscribe") return setSubscriberStatus(id, "subscribed");
      if (action === "unsubscribe") return setSubscriberStatus(id, "unsubscribed");
      if (action === "delete") return trashSubscriber(id);
      if (action === "restore") return restoreSubscriber(id);
      if (action === "forever") return deleteSubscriberForever(id);
      if (action === "addList" && listId) return setListMembership(id, listId, true);
      if (action === "removeList" && listId) return setListMembership(id, listId, false);
      return Promise.resolve();
    }));
    const ok = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.length - ok;

    setSelected(new Set());
    loadContacts();
    loadLists();

    const verb = action === "addList" ? `added to "${listName(listId!)}"`
      : action === "removeList" ? `removed from "${listName(listId!)}"`
      : action === "subscribe" ? "subscribed"
      : action === "unsubscribe" ? "unsubscribed"
      : action === "restore" ? "restored"
      : action === "forever" ? "permanently deleted"
      : "moved to Trash";
    setNotice(`${ok} contact${ok === 1 ? "" : "s"} ${verb}${failed ? ` — ${failed} could not be updated` : ""}.`);
  }

  // Single-row actions used from the trash table.
  const restoreOne = async (id: string) => { await restoreSubscriber(id); loadContacts(); loadLists(); };
  const foreverOne = async (id: string) => { if (confirm("Permanently delete this contact? This cannot be undone.")) { await deleteSubscriberForever(id); loadContacts(); } };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: showInsights ? 14 : 18 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: "var(--gray-900)", margin: 0 }}>Insights</h2>
        <button onClick={() => setShowInsights((v) => !v)} style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--t360-blue)" }}>
          {showInsights ? "Hide" : "Show"} <i className={`fa-solid fa-chevron-${showInsights ? "up" : "down"}`} style={{ fontSize: 11 }} />
        </button>
      </div>
      {showInsights && <ContactsInsights contacts={insightContacts} events={events} bucketOf={bucketOf} focus={focus} onFocus={applyFocus} scopes={insightScopes} scope={scope} onScope={(id) => { setInsightScope(id); setFocus(null); }} />}

      <div style={{ display: "grid", gridTemplateColumns: "248px minmax(0, 1fr)", gap: 20, alignItems: "start" }}>
        {/* ── Lists sidebar ── */}
        <aside style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", padding: 14, position: "sticky", top: 12, minWidth: 0, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 12, letterSpacing: ".06em", color: "var(--text-muted)" }}>LISTS</span>
            <button onClick={() => setCreatingList((v) => !v)} title="Create list" style={iconBtn}><i className="fa-solid fa-plus" style={{ fontSize: 12 }} /></button>
          </div>

          <SideRow label="All Contacts" count={countFor(ALL)} active={selectedList === ALL && !isTrash && !focus} onClick={() => { setSelectedList(ALL); setView("active"); setSelected(new Set()); setFocus(null); }} />

          {creatingList && (
            <div style={{ display: "flex", gap: 6, margin: "8px 0" }}>
              <input autoFocus value={newListName} onChange={(e) => setNewListName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doCreateList()} placeholder="List name" style={{ ...sideInput }} />
              <button onClick={doCreateList} style={miniPrimary}>Add</button>
            </div>
          )}

          <div style={{ marginTop: 6, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2 }}>
            {lists === null ? (
              <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", padding: "6px 8px" }}>Loading…</p>
            ) : activeLists.length === 0 ? (
              <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", padding: "6px 8px" }}>No lists yet. Create one to segment contacts.</p>
            ) : (
              [...activeLists]
                // Permanent, auto-filled lists first; the rest alphabetical.
                .sort((a, b) => Number(isPermanentListName(b.name)) - Number(isPermanentListName(a.name)) || a.name.localeCompare(b.name))
                .map((l) => {
                  const locked = isPermanentListName(l.name);
                  return (
                    <SideRow key={l.id} label={l.name} count={countFor(l.id)} locked={locked} active={selectedList === l.id && !isTrash && !focus} onClick={() => { setSelectedList(l.id); setView("active"); setSelected(new Set()); setFocus(null); }} onRename={locked ? undefined : () => renameList(l)} onDelete={locked ? undefined : () => removeList(l)} onDuplicate={() => duplicateList(l)} />
                  );
                })
            )}
          </div>
        </aside>

        {/* ── Contacts panel ── */}
        <div ref={tableRef}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
            <div>
              <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, color: "var(--gray-900)", margin: 0 }}>
                {isTrash ? "Trash" : focus ? focusLabel : selectedList === ALL ? "All Contacts" : listName(selectedList)}
              </h1>
              <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--text-muted)", margin: "4px 0 0" }}>
                {isTrash
                  ? `${trashedLists.length} list${trashedLists.length === 1 ? "" : "s"}, ${looseTrash.length} contact${looseTrash.length === 1 ? "" : "s"} in Trash · auto-deletes after ${TRASH_TTL_DAYS} days`
                  : focus
                  ? `${visible.length} contact${visible.length === 1 ? "" : "s"}`
                  : `${inList.length} Contact${inList.length === 1 ? "" : "s"}, ${activeCount} Active`}
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <ViewTabs view={view} trashCount={trashedLists.length + looseTrash.length} onChange={(v) => { setView(v); setSelected(new Set()); setFocus(null); }} />
              {!isTrash && <ImportButton existing={allContacts} onDone={(msg) => { setNotice(msg); loadContacts(); loadLists(); }} />}
              {!isTrash && visible.length > 0 && <OutlineBtn onClick={exportCsv}><i className="fa-solid fa-file-csv" /> Export CSV</OutlineBtn>}
              {!isTrash && <PrimaryBtn onClick={() => setModal({ mode: "create" })} icon="fa-solid fa-plus">Create Contact</PrimaryBtn>}
            </div>
          </div>

          {notice && (
            <div style={{ margin: "0 0 14px", padding: "10px 14px", borderRadius: 10, background: "#e6f6ef", color: "#1a7f52", fontFamily: "var(--font-body)", fontSize: 13.5 }}>
              {notice} <button onClick={() => setNotice(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", textDecoration: "underline", marginLeft: 8 }}>dismiss</button>
            </div>
          )}

          {isTrash && (trashContacts.length > 0 || trashedLists.length > 0) && (
            <div style={{ margin: "0 0 12px", padding: "10px 14px", borderRadius: 10, background: "#fff7ed", color: "#9a3412", fontFamily: "var(--font-body)", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
              <i className="fa-solid fa-circle-info" /> Items in Trash are automatically deleted forever {TRASH_TTL_DAYS} days after they were removed. Restoring a list also restores all of its contacts.
            </div>
          )}

          {isTrash && trashedLists.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 12, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 8px" }}>Deleted lists</p>
              <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
                {trashedLists.map((l) => (
                  <TrashedListRow key={l.id} l={l} count={trashedListCount(l)} onRestore={() => restoreList(l)} onForever={() => deleteListForever(l)} />
                ))}
              </div>
            </div>
          )}

          {!isTrash && focus && (
            <div style={{ margin: "0 0 12px", padding: "9px 14px", borderRadius: 10, background: "var(--blue-50)", border: "1px solid var(--blue-100)", fontFamily: "var(--font-body)", fontSize: 13, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <i className="fa-solid fa-filter" style={{ color: "var(--t360-blue)", fontSize: 12 }} />
              <span style={{ color: "var(--gray-800)" }}>Showing <strong>{focusLabel}</strong> — {visible.length} contact{visible.length === 1 ? "" : "s"}</span>
              <button onClick={() => setFocus(null)} style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 6, background: "#fff", border: "1px solid var(--border-default)", borderRadius: "var(--radius-pill)", padding: "5px 12px", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, color: "var(--gray-800)" }}>
                <i className="fa-solid fa-xmark" style={{ fontSize: 11 }} /> Clear
              </button>
            </div>
          )}

          {/* Toolbar */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
            {!isTrash && (
              <select value={focus ? "all" : statusFilter} onChange={(e) => { setFocus(null); setStatusFilter(e.target.value as typeof statusFilter); }} style={selStyle}>
                <option value="all">All statuses</option>
                <option value="subscribed">Subscribed</option>
                <option value="pending">Pending</option>
                <option value="unsubscribed">Unsubscribed</option>
              </select>
            )}
            <div style={{ flex: 1 }} />
            <div style={{ position: "relative" }}>
              <i className="fa-solid fa-magnifying-glass" style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 13 }} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={isTrash ? "Search trash" : "Search contacts"} style={{ ...selStyle, paddingLeft: 34, minWidth: 240 }} />
            </div>
          </div>

          {/* Bulk actions */}
          {selected.size > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "10px 14px", background: "var(--blue-50)", border: "1px solid var(--blue-100)", borderRadius: 10, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--t360-blue)" }}>{selected.size} selected</span>
              {isTrash ? (
                <>
                  <BulkBtn onClick={() => bulk("restore")} icon="fa-solid fa-rotate-left">Restore</BulkBtn>
                  <BulkBtn onClick={() => bulk("forever")} icon="fa-solid fa-fire" danger>Delete forever</BulkBtn>
                </>
              ) : (
                <>
                  <AddToListMenu lists={activeLists} onPick={(id) => bulk("addList", id)} />
                  {selectedList !== ALL && <BulkBtn onClick={() => bulk("removeList", selectedList)} icon="fa-solid fa-minus">Remove from list</BulkBtn>}
                  <BulkBtn onClick={() => bulk("subscribe")} icon="fa-solid fa-circle-check">Subscribe</BulkBtn>
                  <BulkBtn onClick={() => bulk("unsubscribe")} icon="fa-solid fa-ban">Unsubscribe</BulkBtn>
                  <BulkBtn onClick={() => bulk("delete")} icon="fa-solid fa-trash" danger>Delete</BulkBtn>
                </>
              )}
            </div>
          )}

          {/* Loose (individually deleted) contacts heading in trash */}
          {isTrash && trashedLists.length > 0 && looseTrash.length > 0 && (
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 12, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--text-muted)", margin: "0 0 8px" }}>Deleted contacts</p>
          )}

          {/* Table */}
          {contacts === null ? (
            <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>
          ) : visible.length === 0 ? (
            (isTrash && trashedLists.length > 0 && !q) ? null : (
              <div style={{ background: "#fff", border: "1px dashed var(--border-default)", borderRadius: "var(--radius-lg)", padding: "48px 24px", textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-body)" }}>
                {isTrash ? (q ? "No trashed contacts match your search." : "Trash is empty.") : `No contacts ${selectedList !== ALL ? "in this list" : ""} ${q ? "match your search" : "yet"}.`}
              </div>
            )
          ) : (
            <div style={{ background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
              <div style={{ ...gridRow, background: "var(--gray-50)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: ".03em" }}>
                <input type="checkbox" checked={allChecked} onChange={(e) => setSelected(e.target.checked ? new Set(visible.map((c) => c.id)) : new Set())} style={{ width: 15, height: 15 }} />
                <span>Email</span><span>Phone</span><span>First</span><span>Last</span><span>Lists</span>
                <span>{isTrash ? "Deleted" : "Signup"}</span><span>{isTrash ? "Expires" : "Status"}</span>
              </div>
              {visible.map((c) => (
                <ContactRow
                  key={c.id} c={c} listName={listName} checked={selected.has(c.id)} onCheck={(v) => toggleSel(c.id, v)}
                  onOpen={() => !isTrash && setModal({ mode: "edit", contact: c })}
                  trash={isTrash} onRestore={() => restoreOne(c.id)} onForever={() => foreverOne(c.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {modal && (
        <ContactModal
          lists={activeLists}
          contact={modal.mode === "edit" ? modal.contact : null}
          defaultListId={selectedList !== ALL ? selectedList : undefined}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); loadContacts(); }}
        />
      )}
    </div>
  );
}

/* Buckets a contact by how many distinct campaigns they opened + whether they
   clicked, derived from open/click tracking events. Shared by the insight
   counts and the table filter so both stay in sync. */
export type EngagementBucket = "most" | "some" | "least" | "none";
function buildEngagement(events: CampaignEvent[]): (email: string) => EngagementBucket {
  const byRecipient = new Map<string, { campaigns: Set<string>; clicked: boolean }>();
  for (const e of events) {
    if (!e.recipient) continue;
    const r = byRecipient.get(e.recipient) ?? { campaigns: new Set<string>(), clicked: false };
    if (e.campaignId) r.campaigns.add(e.campaignId);
    if (e.type === "click") r.clicked = true;
    byRecipient.set(e.recipient, r);
  }
  return (email: string) => {
    const r = byRecipient.get(hashRecipient(email));
    const n = r ? r.campaigns.size : 0;
    const clicked = r?.clicked ?? false;
    if (n === 0 && !clicked) return "none";
    if (clicked || n >= 3) return "most";
    if (n === 2) return "some";
    return "least";
  };
}

/* What a clicked insight card filters the table by. */
export type InsightFocus =
  | { kind: "status"; value: SubscriberStatus }
  | { kind: "new30" }
  | { kind: "engagement"; bucket: EngagementBucket };

function isNew30(c: Subscriber): boolean {
  if ((c.status ?? "subscribed") !== "subscribed") return false;
  const d = c.createdAt?.toDate?.();
  return d ? Date.now() - d.getTime() <= MS_30_DAYS : false;
}

/* ── Insights: subscriber overview + engagement breakdown (clickable) ── */
function ContactsInsights({ contacts, events, bucketOf, focus, onFocus, scopes, scope, onScope }: {
  contacts: Subscriber[]; events: CampaignEvent[]; bucketOf: (email: string) => EngagementBucket;
  focus: InsightFocus | null; onFocus: (f: InsightFocus) => void;
  scopes: { id: string; label: string }[]; scope: string; onScope: (id: string) => void;
}) {
  const subscribed = contacts.filter((c) => (c.status ?? "subscribed") === "subscribed");
  const unsubscribed = contacts.filter((c) => c.status === "unsubscribed");
  const new30 = contacts.filter(isNew30).length;
  const prior = Math.max(0, subscribed.length - new30);
  const growthPct = prior > 0 ? (new30 / prior) * 100 : new30 > 0 ? 100 : 0;
  const growthLabel = growthPct === 0 ? "0%" : growthPct < 1 ? "<1%" : `${growthPct.toFixed(growthPct < 10 ? 1 : 0)}%`;

  let most = 0, some = 0, least = 0, none = 0;
  for (const c of subscribed) {
    const b = bucketOf(c.email);
    if (b === "most") most++; else if (b === "some") some++; else if (b === "least") least++; else none++;
  }
  const total = subscribed.length || 1;
  const pct = (n: number) => { const p = (n / total) * 100; return p === 0 ? "0%" : p < 1 ? "<1%" : `${Math.round(p)}%`; };

  // Is a given focus currently the active one? (used to highlight the card)
  const isActive = (f: InsightFocus) =>
    !!focus && (
      (f.kind === "status" && focus.kind === "status" && focus.value === f.value) ||
      (f.kind === "new30" && focus.kind === "new30") ||
      (f.kind === "engagement" && focus.kind === "engagement" && focus.bucket === f.bucket)
    );

  return (
    <div style={{ marginBottom: 22 }}>
      {/* Scope toggle: All contacts vs the two permanent lists. */}
      {scopes.length > 1 && (
        <div style={{ display: "inline-flex", gap: 4, padding: 4, background: "var(--gray-100)", borderRadius: "var(--radius-pill)", marginBottom: 16 }}>
          {scopes.map((s) => {
            const on = s.id === scope;
            return (
              <button
                key={s.id}
                onClick={() => onScope(s.id)}
                style={{
                  appearance: "none", border: "none", cursor: on ? "default" : "pointer",
                  background: on ? "#fff" : "transparent", color: on ? "var(--t360-blue)" : "var(--text-muted)",
                  fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, padding: "7px 16px",
                  borderRadius: "var(--radius-pill)", boxShadow: on ? "var(--shadow-sm)" : "none",
                  transition: "background var(--dur-fast), color var(--dur-fast)",
                }}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Subscribers */}
      <SectionHeading title="Subscribers" desc="An overview of your contacts showing subscriber growth, subscribed, and unsubscribed. Click a card to see those contacts." />
      <div style={insightGrid}>
        <StatCard label="Subscribed" value={subscribed.length.toLocaleString()} hint="Contacts subscribed to receive your emails." active={isActive({ kind: "status", value: "subscribed" })} onClick={() => onFocus({ kind: "status", value: "subscribed" })} />
        <StatCard label="New subscribers (30 days)" value={new30.toLocaleString()} up={new30 > 0} hint="Subscribers added in the last 30 days." active={isActive({ kind: "new30" })} onClick={() => onFocus({ kind: "new30" })} />
        <StatCard label="Subscriber growth (30 days)" value={growthLabel} up={growthPct > 0} hint="Percentage of subscriber growth over the last 30 days." active={isActive({ kind: "new30" })} onClick={() => onFocus({ kind: "new30" })} />
        <StatCard label="Unsubscribed" value={unsubscribed.length.toLocaleString()} hint="Contacts who have opted out of your emails." active={isActive({ kind: "status", value: "unsubscribed" })} onClick={() => onFocus({ kind: "status", value: "unsubscribed" })} />
      </div>

      {/* Engagement */}
      <div style={{ marginTop: 20 }}>
        <SectionHeading title="Email marketing engagement" desc="Your contacts, shown by how often they open and click your emails. Click a card to see those contacts." />
        <div style={insightGrid}>
          <StatCard label="Most engaged" value={most.toLocaleString()} sub={`${pct(most)} of your subscribers`} hint="Contacts who regularly open and click your emails." active={isActive({ kind: "engagement", bucket: "most" })} onClick={() => onFocus({ kind: "engagement", bucket: "most" })} />
          <StatCard label="Somewhat engaged" value={some.toLocaleString()} sub={`${pct(some)} of your subscribers`} hint="Contacts who sometimes open and click your emails." active={isActive({ kind: "engagement", bucket: "some" })} onClick={() => onFocus({ kind: "engagement", bucket: "some" })} />
          <StatCard label="Least engaged" value={least.toLocaleString()} sub={`${pct(least)} of your subscribers`} hint="Contacts who rarely open and click your emails." active={isActive({ kind: "engagement", bucket: "least" })} onClick={() => onFocus({ kind: "engagement", bucket: "least" })} />
          <StatCard label="Everyone else" value={none.toLocaleString()} sub={`${pct(none)} of your subscribers`} hint="Remaining contacts with too few emails to measure engagement." active={isActive({ kind: "engagement", bucket: "none" })} onClick={() => onFocus({ kind: "engagement", bucket: "none" })} />
        </div>
        {events.length === 0 && (
          <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: "10px 2px 0" }}>
            Engagement fills in once you start sending campaigns and opens/clicks are tracked.
          </p>
        )}
      </div>
    </div>
  );
}

function SectionHeading({ title, desc }: { title: string; desc: string }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--gray-800)", margin: 0 }}>{title}</h3>
      <p style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text-muted)", margin: "3px 0 0" }}>{desc}</p>
    </div>
  );
}

function StatCard({ label, value, hint, sub, up, active, onClick }: { label: string; value: string; hint: string; sub?: string; up?: boolean; active?: boolean; onClick?: () => void }) {
  const [hover, setHover] = React.useState(false);
  const lifted = hover || active;
  return (
    <div
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onClick={onClick} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}
      style={{ position: "relative", background: "#fff", border: `1.5px solid ${active ? "var(--t360-blue)" : "var(--border-subtle)"}`, borderRadius: "var(--radius-lg)", padding: "16px 18px", cursor: onClick ? "pointer" : "default", boxShadow: lifted ? "var(--shadow-md)" : "var(--shadow-sm)", transform: lifted ? "translateY(-2px)" : "none", transition: "box-shadow var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out), border-color var(--dur-fast)" }}
    >
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, color: "var(--gray-800)", margin: 0 }}>{label}</p>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, color: "var(--t360-blue)", margin: "6px 0 8px", display: "flex", alignItems: "center", gap: 8 }}>
        {value}
        {up && <i className="fa-solid fa-arrow-up" style={{ fontSize: 15, color: "var(--t360-teal)" }} />}
      </p>
      {sub && <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--gray-800)", margin: "0 0 6px" }}><strong>{sub.split(" ")[0]}</strong>{sub.slice(sub.indexOf(" "))}</p>}
      <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: 0, lineHeight: 1.4 }}>{hint}</p>
      {onClick && (
        <span style={{ position: "absolute", top: 14, right: 14, color: active ? "var(--t360-blue)" : "var(--text-muted)", opacity: lifted ? 1 : 0.5, fontSize: 12, transition: "opacity var(--dur-fast)" }}>
          <i className="fa-solid fa-arrow-right" />
        </span>
      )}
    </div>
  );
}

const insightGrid: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 };

/* ── Trashed list row (grouped list + its contacts) ── */
function TrashedListRow({ l, count, onRestore, onForever }: { l: ContactListRecord; count: number; onRestore: () => void; onForever: () => void }) {
  const [hover, setHover] = React.useState(false);
  const daysLeft = trashDaysLeft(l.deletedAt);
  return (
    <div
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderTop: "1px solid var(--border-subtle)", background: hover ? "var(--gray-50)" : "#fff", transition: "background var(--dur-fast)", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--gray-800)" }}
    >
      <span style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 8, background: "var(--blue-50)", color: "var(--t360-blue)", flex: "none" }}>
        <i className="fa-solid fa-layer-group" style={{ fontSize: 13 }} />
      </span>
      <span style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        <span title={l.name} style={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.name}</span>
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{count} contact{count === 1 ? "" : "s"} · deleted {fmtDate(l.deletedAt)}</span>
      </span>
      <span title="Days until permanent deletion" style={{ flex: "none", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, color: daysLeft <= 5 ? "#b3261e" : "var(--text-muted)" }}>{daysLeft}d left</span>
      <BulkBtn onClick={onRestore} icon="fa-solid fa-rotate-left">Restore</BulkBtn>
      <BulkBtn onClick={onForever} icon="fa-solid fa-fire" danger>Delete forever</BulkBtn>
    </div>
  );
}

/* ── sidebar row ── */
function SideRow({ label, count, active, onClick, onRename, onDelete, onDuplicate, locked }: { label: string; count: number; active: boolean; onClick: () => void; onRename?: () => void; onDelete?: () => void; onDuplicate?: () => void; locked?: boolean }) {
  const [hover, setHover] = React.useState(false);
  const hasActions = !!(onRename || onDelete || onDuplicate);
  return (
    <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 10px", borderRadius: 8, cursor: "pointer", background: active ? "var(--blue-50)" : hover ? "var(--gray-50)" : "transparent", transform: hover && !active ? "translateX(2px)" : "none", transition: "background var(--dur-fast), transform var(--dur-fast) var(--ease-out)" }} onClick={onClick}>
      <span title={label} style={{ flex: 1, minWidth: 0, fontFamily: "var(--font-body)", fontSize: 13.5, fontWeight: active ? 700 : 500, color: active ? "var(--t360-blue)" : "var(--gray-800)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
      {/* Locked (permanent) lists show a lock: they can be duplicated but not renamed/deleted. */}
      {locked && !hover && <i className="fa-solid fa-lock" title="Built-in list, cannot be renamed or deleted" style={{ flex: "none", fontSize: 10, color: "var(--text-muted)", opacity: 0.4 }} />}
      {/* Count hides on hover to make room for the actions. */}
      {!(hover && hasActions) && <span style={{ flex: "none", fontFamily: "var(--font-body)", fontSize: 11.5, color: "var(--text-muted)" }}>{count}</span>}
      {onDuplicate && hover && <button onClick={(e) => { e.stopPropagation(); onDuplicate(); }} title="Duplicate list" style={{ ...tinyBtn, flex: "none" }}><i className="fa-solid fa-copy" style={{ fontSize: 10 }} /></button>}
      {onRename && hover && <button onClick={(e) => { e.stopPropagation(); onRename(); }} title="Rename list" style={{ ...tinyBtn, flex: "none" }}><i className="fa-solid fa-pen" style={{ fontSize: 10 }} /></button>}
      {onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          title="Delete list"
          style={{ ...tinyBtn, flex: "none", color: "#b3261e", opacity: hover ? 1 : 0.45 }}
        >
          <i className="fa-solid fa-trash" style={{ fontSize: 10 }} />
        </button>
      )}
    </div>
  );
}

function statusChip(status: string): React.CSSProperties {
  if (status === "subscribed") return { background: "#e6f6ef", color: "#1a7f52" };
  if (status === "pending") return { background: "#fff7ed", color: "#9a3412" };
  return { background: "var(--gray-100)", color: "var(--gray-800)" };
}

const gridRow: React.CSSProperties = { display: "grid", gridTemplateColumns: "32px 2fr 1.2fr 1fr 1fr 1.4fr 1fr 1fr", gap: 12, alignItems: "center", padding: "12px 16px" };

function ContactRow({ c, listName, checked, onCheck, onOpen, trash, onRestore, onForever }: { c: Subscriber; listName: (id: string) => string; checked: boolean; onCheck: (v: boolean) => void; onOpen: () => void; trash?: boolean; onRestore?: () => void; onForever?: () => void }) {
  const [hover, setHover] = React.useState(false);
  const status = c.status ?? "subscribed";
  const names = (c.lists || []).map(listName).filter(Boolean);
  const initial = (c.firstName || c.email || "?").charAt(0).toUpperCase();
  const daysLeft = trash ? trashDaysLeft(c.deletedAt) : 0;
  return (
    <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{ ...gridRow, borderTop: "1px solid var(--border-subtle)", background: hover ? "var(--gray-50)" : "#fff", boxShadow: hover ? "inset 3px 0 0 var(--t360-orange)" : "none", transform: hover ? "translateX(3px)" : "none", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--gray-800)", transition: "background var(--dur-fast), box-shadow var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out)" }}>
      <input type="checkbox" checked={checked} onChange={(e) => onCheck(e.target.checked)} style={{ width: 15, height: 15 }} />
      <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <span style={{ display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: "50%", background: "var(--blue-50)", color: "var(--t360-blue)", fontWeight: 800, fontSize: 12, flex: "none" }}>{initial}</span>
        {trash ? (
          <span title={c.email} style={{ color: "var(--gray-800)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.email}</span>
        ) : (
          <button onClick={onOpen} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--t360-blue)", fontFamily: "var(--font-body)", fontSize: 13.5, padding: 0, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.email}</button>
        )}
      </span>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.phone || "—"}</span>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.firstName || "—"}</span>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.lastName || "—"}</span>
      <span title={names.join(", ")} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-muted)", fontSize: 12.5 }}>
        {names.length === 0 ? "—" : names.length === 1 ? names[0] : `${names.length} lists`}
      </span>
      {trash ? (
        <>
          <span style={{ color: "var(--text-muted)", fontSize: 12.5 }}>{fmtDate(c.deletedAt)}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span title="Days until permanent deletion" style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, color: daysLeft <= 5 ? "#b3261e" : "var(--text-muted)" }}>{daysLeft}d</span>
            <button onClick={onRestore} title="Restore" style={{ ...tinyBtn, flex: "none", color: "var(--t360-blue)" }}><i className="fa-solid fa-rotate-left" style={{ fontSize: 12 }} /></button>
            <button onClick={onForever} title="Delete forever" style={{ ...tinyBtn, flex: "none", color: "#b3261e" }}><i className="fa-solid fa-fire" style={{ fontSize: 12 }} /></button>
          </span>
        </>
      ) : (
        <>
          <span style={{ color: "var(--text-muted)", fontSize: 12.5 }}>{fmtDate(c.createdAt)}</span>
          <span>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 11.5, padding: "3px 9px", borderRadius: 999, ...statusChip(status) }}>
              {status === "subscribed" ? "Subscribed" : status === "pending" ? "Pending" : "Unsubscribed"}
            </span>
          </span>
        </>
      )}
    </div>
  );
}

/* ── Active / Trash view toggle ── */
function ViewTabs({ view, trashCount, onChange }: { view: "active" | "trash"; trashCount: number; onChange: (v: "active" | "trash") => void }) {
  const Tab = ({ id, label, icon }: { id: "active" | "trash"; label: string; icon: string }) => {
    const on = view === id;
    return (
      <button onClick={() => onChange(id)} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 14px", border: "none", cursor: "pointer", borderRadius: "var(--radius-pill)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, background: on ? "#fff" : "transparent", color: on ? "var(--t360-blue)" : "var(--text-muted)", boxShadow: on ? "var(--shadow-sm)" : "none", transition: "background var(--dur-fast), color var(--dur-fast)" }}>
        <i className={icon} style={{ fontSize: 12 }} /> {label}
        {id === "trash" && trashCount > 0 && (
          <span style={{ minWidth: 18, height: 18, padding: "0 5px", borderRadius: 999, background: on ? "var(--t360-blue)" : "var(--gray-300, #cbd5e1)", color: "#fff", fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{trashCount}</span>
        )}
      </button>
    );
  };
  return (
    <div style={{ display: "inline-flex", gap: 2, padding: 3, background: "var(--gray-100)", borderRadius: "var(--radius-pill)" }}>
      <Tab id="active" label="Active" icon="fa-solid fa-users" />
      <Tab id="trash" label="Trash" icon="fa-solid fa-trash" />
    </div>
  );
}

/* ── Add to list dropdown ── */
function AddToListMenu({ lists, onPick }: { lists: ContactListRecord[]; onPick: (id: string) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div style={{ position: "relative" }}>
      <BulkBtn onClick={() => setOpen((v) => !v)} icon="fa-solid fa-list">Add to list</BulkBtn>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 10, background: "#fff", border: "1px solid var(--border-subtle)", borderRadius: 10, boxShadow: "var(--shadow-md)", padding: 6, minWidth: 200, maxHeight: 240, overflow: "auto" }}>
          {lists.length === 0 ? (
            <p style={{ margin: 0, padding: "8px 10px", fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)" }}>No lists yet.</p>
          ) : lists.map((l) => (
            <button key={l.id} onClick={() => { onPick(l.id); setOpen(false); }} style={menuItem}>{l.name}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Import CSV button ── */
function ImportButton({ existing, onDone }: { existing: Subscriber[]; onDone: (msg: string) => void }) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Each import becomes ONE new list. Ask for a name (default = file name),
    // and stamp it with today's date so it's clear when it was added.
    const defaultName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Imported contacts";
    const chosen = prompt("Name this imported list:", defaultName);
    if (chosen === null) { if (ref.current) ref.current.value = ""; return; } // cancelled
    const dateStr = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const listName = `${(chosen.trim() || defaultName)} — ${dateStr}`;

    setBusy(true);
    try {
      const rows = mapContactRows(parseCsv(await file.text()));

      // Create the single destination list up front. The file's own "Email
      // Lists" column is intentionally ignored so we don't spawn many lists.
      const newListId = await createContactList({ name: listName });

      // Deduplicate by email: skip anyone already in the account, and skip repeats
      // within the file itself. Both are reported to the user separately.
      const existingSet = new Set(existing.map((c) => c.email.toLowerCase()));
      const fileSeen = new Set<string>();
      let added = 0, dupExisting = 0, dupInFile = 0, invalid = 0, unsub = 0;
      for (const r of rows) {
        const email = r.email.trim().toLowerCase();
        if (!email || !email.includes("@")) { invalid++; continue; }
        if (existingSet.has(email)) { dupExisting++; continue; }
        if (fileSeen.has(email)) { dupInFile++; continue; }
        fileSeen.add(email);
        const status = r.unsubscribed ? "unsubscribed" : "subscribed";
        if (r.unsubscribed) unsub++;
        await importSubscriber(
          {
            email: r.email.trim(), firstName: r.firstName, lastName: r.lastName, name: r.name,
            phone: r.phone, languageCombination: r.languageCombination, status, lists: [newListId],
            ...contactFieldsFrom(r),
          },
          r.createdAt,
        );
        added++;
      }

      // If nothing was actually added, remove the empty list we just made.
      if (added === 0) { await deleteContactList(newListId).catch(() => {}); }

      const dupTotal = dupExisting + dupInFile;
      let msg = added > 0
        ? `Added ${added} unique contact${added === 1 ? "" : "s"} to the new list "${listName}".`
        : `No contacts were added, so no list was created.`;
      if (dupTotal > 0) {
        const breakdown = [
          dupInFile ? `${dupInFile} repeated in the file` : "",
          dupExisting ? `${dupExisting} already in your contacts` : "",
        ].filter(Boolean).join(", ");
        msg += ` ${dupTotal} duplicate${dupTotal === 1 ? " was" : "s were"} not added (${breakdown}).`;
      }
      const extra = [
        unsub ? `${unsub} unsubscribed` : "",
        invalid ? `${invalid} invalid` : "",
      ].filter(Boolean);
      if (extra.length) msg += ` (${extra.join(", ")}.)`;
      onDone(msg);
    } catch {
      onDone("Could not read that file. Save your spreadsheet as CSV and try again.");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }
  return (
    <>
      <input ref={ref} type="file" accept=".csv,text/csv" onChange={onFile} style={{ display: "none" }} />
      <OutlineBtn onClick={() => ref.current?.click()} disabled={busy}>
        <i className="fa-solid fa-file-import" /> {busy ? "Importing…" : "Import CSV"}
      </OutlineBtn>
    </>
  );
}

/* ── Create / edit contact modal ── */
function ContactModal({ lists, contact, defaultListId, onClose, onSaved }: { lists: ContactListRecord[]; contact: Subscriber | null; defaultListId?: string; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = React.useState({
    email: contact?.email ?? "", firstName: contact?.firstName ?? "", lastName: contact?.lastName ?? "",
    phone: contact?.phone ?? "", phoneOther: contact?.phoneOther ?? "",
    languageCombination: contact?.languageCombination ?? "", trainingsRequested: contact?.trainingsRequested ?? "",
    company: contact?.company ?? "", jobTitle: contact?.jobTitle ?? "",
    street: contact?.street ?? "", city: contact?.city ?? "", state: contact?.state ?? "", zip: contact?.zip ?? "", country: contact?.country ?? "",
    birthday: contact?.birthday ?? "", anniversary: contact?.anniversary ?? "",
    smsNumber: contact?.smsNumber ?? "", smsStatus: contact?.smsStatus ?? "",
    permission: contact?.permission ?? "", source: contact?.source ?? "", customField: contact?.customField ?? "", notes: contact?.notes ?? "",
  });
  const [status, setStatus] = React.useState<SubscriberStatus>(contact?.status ?? "subscribed");
  const [memberOf, setMemberOf] = React.useState<Set<string>>(new Set(contact?.lists ?? (defaultListId ? [defaultListId] : [])));
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  function toggle(id: string) { setMemberOf((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; }); }

  async function save() {
    if (!f.email.includes("@")) { setErr("Enter a valid email."); return; }
    setBusy(true);
    const name = `${f.firstName} ${f.lastName}`.trim();
    const data = {
      email: f.email.trim(), firstName: f.firstName, lastName: f.lastName, name,
      phone: f.phone, phoneOther: f.phoneOther, languageCombination: f.languageCombination, trainingsRequested: f.trainingsRequested,
      company: f.company, jobTitle: f.jobTitle, street: f.street, city: f.city, state: f.state, zip: f.zip, country: f.country,
      birthday: f.birthday, anniversary: f.anniversary, smsNumber: f.smsNumber, smsStatus: f.smsStatus,
      permission: f.permission, source: f.source, customField: f.customField, notes: f.notes,
      status, lists: Array.from(memberOf),
    };
    try {
      if (contact) await updateSubscriber(contact.id, data);
      else await createSubscriber(data);
      onSaved();
    } catch {
      setErr("Could not save. Try again.");
      setBusy(false);
    }
  }

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", zIndex: 100, padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: "var(--radius-lg)", width: "min(600px, 100%)", maxHeight: "90vh", overflow: "auto", boxShadow: "var(--shadow-lg)" }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff", zIndex: 1 }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--gray-900)", margin: 0 }}>{contact ? "Edit Contact" : "Create Contact"}</h2>
          <button onClick={onClose} style={iconBtn}><i className="fa-solid fa-xmark" /></button>
        </div>
        <div style={{ padding: "20px 22px", display: "grid", gap: 14 }}>
          <ModalField label="Email"><input value={f.email} onChange={set("email")} placeholder="name@example.com" style={modalInput} /></ModalField>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <ModalField label="First name"><input value={f.firstName} onChange={set("firstName")} style={modalInput} /></ModalField>
            <ModalField label="Last name"><input value={f.lastName} onChange={set("lastName")} style={modalInput} /></ModalField>
          </div>
          <ModalField label="Status">
            <div style={{ display: "flex", gap: 8 }}>
              {(["subscribed", "unsubscribed"] as const).map((s) => (
                <button key={s} onClick={() => setStatus(s)} style={{ flex: 1, padding: "9px", borderRadius: 8, cursor: "pointer", border: `1.5px solid ${status === s ? "var(--t360-blue)" : "var(--border-default)"}`, background: status === s ? "var(--blue-50)" : "#fff", color: status === s ? "var(--t360-blue)" : "var(--gray-800)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13 }}>
                  {s === "subscribed" ? "Subscribed" : "Unsubscribed"}
                </button>
              ))}
            </div>
          </ModalField>

          <ModalSection label="Contact details" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <ModalField label="Phone (mobile)"><input value={f.phone} onChange={set("phone")} placeholder="Optional" style={modalInput} /></ModalField>
            <ModalField label="Phone (other)"><input value={f.phoneOther} onChange={set("phoneOther")} placeholder="Optional" style={modalInput} /></ModalField>
            <ModalField label="SMS number"><input value={f.smsNumber} onChange={set("smsNumber")} placeholder="Optional" style={modalInput} /></ModalField>
            <ModalField label="SMS status"><input value={f.smsStatus} onChange={set("smsStatus")} placeholder="Optional" style={modalInput} /></ModalField>
          </div>

          <ModalSection label="Address" />
          <ModalField label="Street"><input value={f.street} onChange={set("street")} placeholder="Street address" style={modalInput} /></ModalField>
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 12 }}>
            <ModalField label="City"><input value={f.city} onChange={set("city")} style={modalInput} /></ModalField>
            <ModalField label="State / Province"><input value={f.state} onChange={set("state")} style={modalInput} /></ModalField>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 12 }}>
            <ModalField label="ZIP / Postal code"><input value={f.zip} onChange={set("zip")} style={modalInput} /></ModalField>
            <ModalField label="Country"><input value={f.country} onChange={set("country")} style={modalInput} /></ModalField>
          </div>

          <ModalSection label="Professional & personal" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <ModalField label="Company"><input value={f.company} onChange={set("company")} style={modalInput} /></ModalField>
            <ModalField label="Job title"><input value={f.jobTitle} onChange={set("jobTitle")} style={modalInput} /></ModalField>
            <ModalField label="Birthday"><input value={f.birthday} onChange={set("birthday")} placeholder="e.g. 04/09" style={modalInput} /></ModalField>
            <ModalField label="Anniversary"><input value={f.anniversary} onChange={set("anniversary")} style={modalInput} /></ModalField>
          </div>

          <ModalSection label="Interpreter profile" />
          <ModalField label="Language combination"><input value={f.languageCombination} onChange={set("languageCombination")} placeholder="e.g. Spanish / English" style={modalInput} /></ModalField>
          <ModalField label="Trainings requested"><textarea value={f.trainingsRequested} onChange={set("trainingsRequested")} rows={2} style={{ ...modalInput, resize: "vertical" }} /></ModalField>

          <ModalSection label="Other" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <ModalField label="Permission"><input value={f.permission} onChange={set("permission")} placeholder="e.g. Express" style={modalInput} /></ModalField>
            <ModalField label="Source"><input value={f.source} onChange={set("source")} placeholder="e.g. Event" style={modalInput} /></ModalField>
          </div>
          <ModalField label="Custom field"><input value={f.customField} onChange={set("customField")} style={modalInput} /></ModalField>
          <ModalField label="Notes"><textarea value={f.notes} onChange={set("notes")} rows={2} style={{ ...modalInput, resize: "vertical" }} /></ModalField>

          <ModalSection label="Lists" />
          {lists.length === 0 ? (
            <p style={{ margin: 0, fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)" }}>No lists yet. Create one from the sidebar.</p>
          ) : (
            <div style={{ display: "grid", gap: 6, maxHeight: 160, overflow: "auto" }}>
              {lists.map((l) => (
                <label key={l.id} style={{ display: "flex", alignItems: "center", gap: 9, fontFamily: "var(--font-body)", fontSize: 13.5, cursor: "pointer" }}>
                  <input type="checkbox" checked={memberOf.has(l.id)} onChange={() => toggle(l.id)} style={{ width: 15, height: 15 }} /> {l.name}
                </label>
              ))}
            </div>
          )}
          {err && <p style={{ margin: 0, color: "#b3261e", fontFamily: "var(--font-body)", fontSize: 13 }}>{err}</p>}
        </div>
        <div style={{ padding: "14px 22px", borderTop: "1px solid var(--border-subtle)", display: "flex", justifyContent: "flex-end", gap: 10, position: "sticky", bottom: 0, background: "#fff" }}>
          <OutlineBtn onClick={onClose}>Cancel</OutlineBtn>
          <PrimaryBtn onClick={save} disabled={busy}>{busy ? "Saving…" : contact ? "Save changes" : "Create contact"}</PrimaryBtn>
        </div>
      </div>
    </div>
  );
}

function ModalField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: "block", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, color: "var(--gray-800)", marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

function ModalSection({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4 }}>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-muted)", whiteSpace: "nowrap" }}>{label}</span>
      <span style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
    </div>
  );
}

function BulkBtn({ onClick, icon, children, danger }: { onClick: () => void; icon: string; children: React.ReactNode; danger?: boolean }) {
  const [hover, setHover] = React.useState(false);
  const color = danger ? "#b3261e" : "var(--t360-blue)";
  return (
    <button onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{
      display: "inline-flex", alignItems: "center", gap: 7, cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5,
      padding: "7px 13px", borderRadius: "var(--radius-pill)", border: `1.5px solid ${hover ? color : danger ? "#f0b6b3" : "var(--border-default)"}`,
      background: hover ? (danger ? "#fdeceb" : "var(--blue-50)") : "#fff", color: danger ? "#b3261e" : hover ? "var(--t360-blue)" : "var(--gray-800)",
      transform: hover ? "translateY(-1px)" : "none",
      transition: "background var(--dur-fast), color var(--dur-fast), border-color var(--dur-fast), transform var(--dur-fast) var(--ease-out)",
    }}>
      <i className={icon} style={{ fontSize: 11 }} /> {children}
    </button>
  );
}

/* Maroon primary action with a lift + darken on hover. */
function PrimaryBtn({ onClick, disabled, icon, children }: { onClick?: () => void; disabled?: boolean; icon?: string; children: React.ReactNode }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button onClick={onClick} disabled={disabled} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{
      display: "inline-flex", alignItems: "center", gap: 8, background: hover && !disabled ? "#6f1822" : "#8a1f2b", color: "#fff", border: "none",
      cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14,
      padding: "11px 20px", borderRadius: "var(--radius-pill)", boxShadow: hover && !disabled ? "var(--shadow-lg)" : "var(--shadow-sm)",
      transform: hover && !disabled ? "translateY(-2px)" : "none",
      transition: "background var(--dur-base), box-shadow var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out)",
    }}>
      {icon && <i className={icon} />} {children}
    </button>
  );
}

/* Outlined secondary action that fills on hover. */
function OutlineBtn({ onClick, disabled, children }: { onClick?: () => void; disabled?: boolean; children: React.ReactNode }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button onClick={onClick} disabled={disabled} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{
      display: "inline-flex", alignItems: "center", gap: 8, background: hover && !disabled ? "var(--blue-50)" : "#fff", color: "var(--t360-blue)",
      border: "1.5px solid var(--t360-blue)", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1,
      fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, padding: "10px 18px", borderRadius: "var(--radius-pill)",
      transform: hover && !disabled ? "translateY(-1px)" : "none",
      transition: "background var(--dur-fast), transform var(--dur-fast) var(--ease-out)",
    }}>
      {children}
    </button>
  );
}

const iconBtn: React.CSSProperties = { display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border-subtle)", background: "#fff", cursor: "pointer", color: "var(--gray-800)" };
const tinyBtn: React.CSSProperties = { display: "grid", placeItems: "center", width: 22, height: 22, borderRadius: 6, border: "none", background: "transparent", cursor: "pointer", color: "var(--text-muted)" };
const sideInput: React.CSSProperties = { flex: 1, fontFamily: "var(--font-body)", fontSize: 13, padding: "7px 10px", borderRadius: 7, border: "1.5px solid var(--border-default)", outline: "none", minWidth: 0 };
const miniPrimary: React.CSSProperties = { background: "var(--t360-blue)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 12.5, padding: "0 12px", borderRadius: 7 };
const selStyle: React.CSSProperties = { fontFamily: "var(--font-body)", fontSize: 13.5, padding: "9px 12px", borderRadius: "var(--radius-pill)", border: "1.5px solid var(--border-default)", outline: "none", background: "#fff" };
const modalInput: React.CSSProperties = { width: "100%", fontFamily: "var(--font-body)", fontSize: 14.5, padding: "10px 12px", borderRadius: 8, border: "1.5px solid var(--border-default)", outline: "none" };
const menuItem: React.CSSProperties = { display: "block", width: "100%", textAlign: "left", padding: "8px 10px", borderRadius: 7, border: "none", background: "transparent", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13, color: "var(--gray-800)" };
