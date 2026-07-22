/* Firestore data access for the events / registration system. Replaces the
   Constant Contact "Events" feature. Part 1 handles the Event record itself;
   tickets, promo codes, custom form fields, landing pages, and registrations
   live in their own collections (added in later parts) and reference an event
   by id.

   Prisma-style DateTime fields are stored here as plain strings: dates as
   "YYYY-MM-DD" (straight from a date input) and times as "HH:mm" (from a time
   input). That keeps the form round-trip simple and avoids timezone surprises. */
import {
  collection,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db, firebaseEnabled } from "./firebase";

export type EventStatus = "draft" | "active" | "cancelled";
export type LocationType = "Physical" | "Virtual" | "Both" | "ToBeAnnounced";

/** Event-type dropdown options, in the exact order they should appear. */
export const EVENT_TYPES = [
  "Class/Workshop",
  "Webinar/Teleseminar/Teleclass",
  "School/Reunion/Alumni",
  "Party/Social/Mixer",
  "Travel",
  "Wedding",
  "Religion/Spirituality",
  "Other",
] as const;

/* Default confirmation email. Placeholders are filled server-side at send time:
   {{firstName}} {{lastName}} {{eventTitle}} {{ticket}} {{amount}} */
export const DEFAULT_CONFIRMATION_SUBJECT = "You're registered for {{eventTitle}}";
export const DEFAULT_CONFIRMATION_BODY = `Hi {{firstName}},

Thank you for registering for {{eventTitle}}. Your spot is confirmed.

Ticket, {{ticket}}
Amount paid, {{amount}}

We look forward to seeing you.

The T360nBeyond team`;

/** US timezone list for the Date and time section. Offsets use a period rather
    than a colon to keep visible copy colon-free. */
export const TIMEZONES: { value: string; label: string }[] = [
  { value: "America/New_York", label: "[GMT-05.00] Eastern Time (US & Canada)" },
  { value: "America/Chicago", label: "[GMT-06.00] Central Time (US & Canada)" },
  { value: "America/Denver", label: "[GMT-07.00] Mountain Time (US & Canada)" },
  { value: "America/Phoenix", label: "[GMT-07.00] Arizona" },
  { value: "America/Los_Angeles", label: "[GMT-08.00] Pacific Time (US & Canada)" },
  { value: "America/Anchorage", label: "[GMT-09.00] Alaska" },
  { value: "Pacific/Honolulu", label: "[GMT-10.00] Hawaii" },
];

export interface EventRecord {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  eventType: string;
  locationType: LocationType;
  locationName?: string;
  locationAddress?: string;
  virtualLink?: string;

  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endDate: string;
  endTime: string;
  displayEndDate: boolean;
  closeRegistrationAuto: boolean;
  timezone: string;
  displayTimezone: boolean;

  fromEmail: string;
  replyToEmail?: string;
  phoneNumber?: string;
  organization?: string;
  displayContactInfo: boolean;
  notifyOnRegistration: boolean;

  status: EventStatus;
  acceptingRegistrations?: boolean; // gates the public links (default true)
  calendarWidget?: boolean; // "add to my calendar & widget" toggle
  slug: string;
  registrationSlug: string;

  // Part 2 additions (Tickets tab, event-level settings).
  capacity?: number | null; // null / undefined = no cap
  restrictOneType?: boolean; // limit registrants to one ticket type

  // Part 3 additions (Form setup tab, event-level settings).
  limitOnePerEmail?: boolean; // one registration per email address
  marketingOptIn?: boolean; // offer a marketing opt-in checkbox
  optInListId?: string; // contact list new opt-ins join ("" = create "Event registrants")
  optInLabel?: string; // exact opt-in text shown to registrants

  // Part 4 additions (Payments tab).
  feeMode?: "add" | "absorb"; // platform fee added to registrant vs absorbed
  platformFee?: number; // our own platform, default 0, kept configurable
  currency?: string; // e.g. "USD"; locked once active
  stripeConnected?: boolean; // mock connect state

  // Transactional confirmation email (sent on registration when SMTP is on).
  confirmationSubject?: string;
  confirmationBody?: string;

  deleted?: boolean; // soft-deleted (in the events Trash)
  deletedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

/** Fields the wizard edits (slug/registrationSlug are generated on create). */
export type EventInput = Omit<EventRecord, "id" | "slug" | "registrationSlug" | "createdAt" | "updatedAt">;

const eventsCol = () => collection(db, "events");

/** Drop undefined keys before a Firestore write (undefined is rejected). */
function prune<T extends Record<string, unknown>>(data: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) out[k] = v;
  return out as T;
}

function slugify(s: string): string {
  return (
    s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "event"
  );
}
function shortId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
}

/** A blank event with the defaults from the schema. */
export function emptyEvent(): EventInput {
  return {
    title: "",
    description: "",
    imageUrl: "",
    eventType: "",
    locationType: "Physical",
    locationName: "",
    locationAddress: "",
    virtualLink: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    displayEndDate: true,
    closeRegistrationAuto: false,
    timezone: "America/Denver",
    displayTimezone: false,
    fromEmail: "",
    replyToEmail: "",
    phoneNumber: "",
    organization: "",
    displayContactInfo: false,
    notifyOnRegistration: false,
    status: "draft",
    acceptingRegistrations: true,
    calendarWidget: false,
    capacity: null,
    restrictOneType: true,
    limitOnePerEmail: true,
    marketingOptIn: true,
    optInListId: "",
    optInLabel: "I would like to receive your marketing emails.",
    feeMode: "absorb",
    platformFee: 0,
    currency: "USD",
    stripeConnected: false,
    confirmationSubject: DEFAULT_CONFIRMATION_SUBJECT,
    confirmationBody: DEFAULT_CONFIRMATION_BODY,
  };
}

/** The fields that must be filled before an event can be activated. */
export function eventReady(e: Partial<EventInput>): boolean {
  return Boolean(
    e.title?.trim() &&
      e.eventType &&
      e.locationType &&
      e.startDate &&
      e.startTime &&
      e.endDate &&
      e.endTime &&
      e.fromEmail?.trim(),
  );
}

export async function createEvent(data: EventInput): Promise<string> {
  const base = slugify(data.title);
  const slug = `${base}-${shortId()}`;
  const ref = await addDoc(eventsCol(), {
    ...prune(data),
    slug,
    registrationSlug: `${slug}-register`,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateEvent(id: string, data: Partial<EventInput>): Promise<void> {
  await updateDoc(doc(db, "events", id), { ...prune(data), updatedAt: serverTimestamp() });
}

export async function getEvent(id: string): Promise<EventRecord | null> {
  if (!firebaseEnabled) return null;
  const snap = await getDoc(doc(db, "events", id));
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<EventRecord, "id">) }) : null;
}

/** Active events (excludes trashed). Used everywhere events are listed/picked. */
export async function listEvents(): Promise<EventRecord[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(eventsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<EventRecord, "id">) }))
    .filter((e) => !e.deleted)
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}
/** Every event including trashed ones (for the events list + its Trash view). */
export async function listEventsAll(): Promise<EventRecord[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(eventsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<EventRecord, "id">) }))
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}
/** Public lookup by slug (the landing page + registration flow use this). */
export async function getEventBySlug(slug: string): Promise<EventRecord | null> {
  if (!firebaseEnabled) return null;
  const snap = await getDocs(query(eventsCol(), where("slug", "==", slug)));
  const d = snap.docs[0];
  return d ? ({ id: d.id, ...(d.data() as Omit<EventRecord, "id">) }) : null;
}

/** Move an event to the Trash (soft delete). */
export async function trashEvent(id: string): Promise<void> {
  await updateDoc(doc(db, "events", id), { deleted: true, deletedAt: serverTimestamp() });
}
/** Restore a trashed event. */
export async function restoreEvent(id: string): Promise<void> {
  await updateDoc(doc(db, "events", id), { deleted: false, deletedAt: null });
}
/** Permanently delete an event (from Trash). */
export async function deleteEvent(id: string): Promise<void> {
  await deleteDoc(doc(db, "events", id));
}

function stripKeys(o: object, keys: string[]): Record<string, unknown> {
  const c: Record<string, unknown> = { ...o };
  for (const k of keys) delete c[k];
  return c;
}

/** Deep-duplicate an event as a new draft: copies the event plus its tickets,
    form fields, promo codes, and landing page (never its registrations). */
export async function duplicateEvent(id: string): Promise<string> {
  const ev = await getEvent(id);
  if (!ev) throw new Error("Event not found.");
  const base = stripKeys(ev, ["id", "slug", "registrationSlug", "createdAt", "updatedAt"]) as EventInput;
  const newId = await createEvent({ ...base, title: `${ev.title} (Copy)`, status: "draft" });

  const [tickets, fields, promos, lp] = await Promise.all([
    listTickets(id), listFormFields(id), listPromoCodes(id), getLandingPage(id),
  ]);

  const ticketIdMap = new Map<string, string>();
  for (const t of tickets) {
    const tin = stripKeys(t, ["id", "createdAt", "updatedAt"]) as TicketInput;
    const newTid = await createTicket({ ...tin, eventId: newId, quantitySold: 0 });
    ticketIdMap.set(t.id, newTid);
  }
  for (const f of fields) {
    const fin = stripKeys(f, ["id", "createdAt"]) as FormFieldInput;
    await createFormField({ ...fin, eventId: newId });
  }
  for (const p of promos) {
    const pin = stripKeys(p, ["id", "createdAt"]) as PromoCodeInput;
    await createPromoCode({ ...pin, eventId: newId, quantityUsed: 0, ticketId: p.ticketId ? ticketIdMap.get(p.ticketId) ?? null : null });
  }
  if (lp) await saveLandingPage(newId, { title: lp.title, status: "draft", blocks: lp.blocks });
  return newId;
}

/* ── Shared formatting (used by previews and public pages) ────────── */

function parseDay(d: string): Date | null {
  if (!d) return null;
  const [y, m, day] = d.split("-").map(Number);
  return y && m && day ? new Date(y, m - 1, day) : null;
}
/** Clock time with a period instead of a colon, e.g. "3.45 PM". */
export function formatEventTime(t: string): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  if (Number.isNaN(h)) return "";
  const ap = h >= 12 ? "PM" : "AM";
  const hh = ((h + 11) % 12) + 1;
  return `${hh}.${String(m ?? 0).padStart(2, "0")} ${ap}`;
}
/** "Jul 07, 2026 3.45 PM to 5.00 PM" (or across days when they differ). */
export function eventDateRange(e: Pick<EventRecord, "startDate" | "startTime" | "endDate" | "endTime" | "displayEndDate">): string {
  const longDate = (d: string) => { const dt = parseDay(d); return dt ? dt.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : ""; };
  const start = [longDate(e.startDate), formatEventTime(e.startTime)].filter(Boolean).join(" ");
  const sameDay = e.startDate === e.endDate || e.displayEndDate === false;
  const end = sameDay ? formatEventTime(e.endTime) : [longDate(e.endDate), formatEventTime(e.endTime)].filter(Boolean).join(" ");
  if (!start && !end) return "Date and time to be announced";
  return [start, end].filter(Boolean).join(" to ");
}

/* ── Tickets and add-ons ──────────────────────────────────────────
   Prisma's Ticket model, translated to Firestore. Add-ons are Tickets with
   kind "addon" (the schema has no separate model, so a discriminator keeps
   them in one collection). BundleLink rows become a `linkedEventIds` array on
   the ticket — the same relation without a join collection. A null `quantity`
   means unlimited, mirrored here by the `unlimited` flag. */

export type TicketKind = "ticket" | "addon";
export type ItemStatus = "available" | "unavailable";

export interface Ticket {
  id: string;
  eventId: string;
  kind: TicketKind;
  name: string;
  description?: string;
  price: number;
  unlimited: boolean;
  quantity?: number | null; // used when not unlimited
  quantitySold: number;
  isBundle: boolean;
  linkedEventIds: string[]; // events a bundle grants access to
  expiresAt?: string; // "YYYY-MM-DDTHH:mm" (early-bird cutoff), optional
  status: ItemStatus;
  sortOrder: number;

  // Additional ticket options.
  limitPerOrder?: number | null; // max of this ticket per order (null = no limit)
  saleRange?: boolean; // restrict when the ticket can be bought
  saleStartDate?: string; // "YYYY-MM-DD"
  saleStartTime?: string; // "HH:mm"
  saleEndDate?: string;
  saleEndTime?: string;
  displayRemaining?: boolean; // show "[N] left" on checkout
  requiredForAll?: boolean; // every registration must include this ticket
  printable?: boolean; // generate a printable ticket
  revealWithCode?: boolean; // hidden until a code is entered
  revealCode?: string;

  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
export type TicketInput = Omit<Ticket, "id" | "createdAt" | "updatedAt">;

const ticketsCol = () => collection(db, "eventTickets");

export function emptyTicket(eventId: string, kind: TicketKind = "ticket"): TicketInput {
  return {
    eventId,
    kind,
    name: "",
    description: "",
    price: 0,
    unlimited: true,
    quantity: null,
    quantitySold: 0,
    isBundle: false,
    linkedEventIds: [],
    expiresAt: "",
    status: "available",
    sortOrder: 0,
    limitPerOrder: 1,
    saleRange: false,
    saleStartDate: "",
    saleStartTime: "",
    saleEndDate: "",
    saleEndTime: "",
    displayRemaining: true,
    requiredForAll: false,
    printable: false,
    revealWithCode: false,
    revealCode: "",
  };
}

export async function listTickets(eventId: string): Promise<Ticket[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(query(ticketsCol(), where("eventId", "==", eventId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Ticket, "id">) }))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}
export async function createTicket(data: TicketInput): Promise<string> {
  const ref = await addDoc(ticketsCol(), { ...prune(data), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}
export async function updateTicket(id: string, data: Partial<TicketInput>): Promise<void> {
  await updateDoc(doc(db, "eventTickets", id), { ...prune(data), updatedAt: serverTimestamp() });
}
export async function deleteTicket(id: string): Promise<void> {
  await deleteDoc(doc(db, "eventTickets", id));
}
/** Persist a new ordering (drag-reorder) by writing each ticket's sortOrder. */
export async function setTicketOrder(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id, i) => updateDoc(doc(db, "eventTickets", id), { sortOrder: i })));
}

/* ── Promo codes ──────────────────────────────────────────────── */

export type DiscountType = "percent" | "flat";
export type PromoAppliesTo = "entire_order" | "specific_ticket";

export interface PromoCode {
  id: string;
  eventId: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  unlimited: boolean;
  quantity?: number | null;
  quantityUsed: number;
  appliesTo: PromoAppliesTo;
  ticketId?: string | null; // when appliesTo === "specific_ticket"
  status: ItemStatus;
  createdAt?: Timestamp | null;
}
export type PromoCodeInput = Omit<PromoCode, "id" | "createdAt">;

const promoCol = () => collection(db, "eventPromoCodes");

export function emptyPromo(eventId: string): PromoCodeInput {
  return {
    eventId,
    code: "",
    discountType: "percent",
    discountValue: 10,
    unlimited: true,
    quantity: null,
    quantityUsed: 0,
    appliesTo: "entire_order",
    ticketId: null,
    status: "available",
  };
}

export async function listPromoCodes(eventId: string): Promise<PromoCode[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(query(promoCol(), where("eventId", "==", eventId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<PromoCode, "id">) }))
    .sort((a, b) => a.code.localeCompare(b.code));
}
export async function createPromoCode(data: PromoCodeInput): Promise<string> {
  const ref = await addDoc(promoCol(), { ...prune(data), createdAt: serverTimestamp() });
  return ref.id;
}
export async function updatePromoCode(id: string, data: Partial<PromoCodeInput>): Promise<void> {
  await updateDoc(doc(db, "eventPromoCodes", id), prune(data));
}
export async function deletePromoCode(id: string): Promise<void> {
  await deleteDoc(doc(db, "eventPromoCodes", id));
}

/* ── Registration form fields ─────────────────────────────────────
   Prisma's FormField model in Firestore. `options` (the schema's Json) holds
   the choices for multiple-choice / checkbox / dropdown fields; it's an empty
   array otherwise. Layout-only elements (section header/divider, static text)
   are stored as fields too, so ordering stays in one list. */

export type FieldType =
  | "text"
  | "long_text"
  | "yes_no"
  | "multiple_choice"
  | "checkboxes"
  | "dropdown"
  | "agreement"
  | "section_header"
  | "section_divider"
  | "static_text";

export interface FormField {
  id: string;
  eventId: string;
  label: string;
  fieldType: FieldType;
  required: boolean;
  options: string[];
  sortOrder: number;
  createdAt?: Timestamp | null;
}
export type FormFieldInput = Omit<FormField, "id" | "createdAt">;

/** Small gray "type" label shown on each field card. */
export function fieldTypeLabel(t: FieldType): string {
  const map: Record<FieldType, string> = {
    text: "Text",
    long_text: "Long text",
    yes_no: "Yes/No",
    multiple_choice: "Multiple choice",
    checkboxes: "Checkboxes",
    dropdown: "Dropdown",
    agreement: "Agreement",
    section_header: "Section header",
    section_divider: "Divider",
    static_text: "Text block",
  };
  return map[t];
}

const formFieldsCol = () => collection(db, "eventFormFields");

export async function listFormFields(eventId: string): Promise<FormField[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(query(formFieldsCol(), where("eventId", "==", eventId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<FormField, "id">) }))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}
export async function createFormField(data: FormFieldInput): Promise<string> {
  const ref = await addDoc(formFieldsCol(), { ...prune(data), createdAt: serverTimestamp() });
  return ref.id;
}
export async function updateFormField(id: string, data: Partial<FormFieldInput>): Promise<void> {
  await updateDoc(doc(db, "eventFormFields", id), prune(data));
}
export async function deleteFormField(id: string): Promise<void> {
  await deleteDoc(doc(db, "eventFormFields", id));
}
export async function setFormFieldOrder(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id, i) => updateDoc(doc(db, "eventFormFields", id), { sortOrder: i })));
}

/* ── Registrations ────────────────────────────────────────────────
   Prisma's Registration model in Firestore. Created publicly from the
   registration flow (one row per selected ticket line); read only by the
   admin. `customAnswers` maps FormField id to the registrant's answer;
   `linkedEventSelections` maps a bundle ticket id to the linked event id the
   registrant picked. Payment is mocked (see the registration flow). */

export type PaymentStatus = "pending" | "paid" | "refunded" | "free";

export interface Registration {
  id: string;
  eventId: string;
  ticketId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  customAnswers?: Record<string, unknown>;
  linkedEventSelections?: Record<string, string>;
  amountPaid: number;
  promoCodeUsed?: string | null;
  paymentStatus: PaymentStatus;
  paymentMethod?: string | null;
  registrationStatus?: "registered" | "cancelled"; // defaults to registered
  createdAt?: Timestamp | null;
}
export type RegistrationInput = Omit<Registration, "id" | "createdAt">;

const registrationsCol = () => collection(db, "eventRegistrations");

export async function createRegistration(data: RegistrationInput): Promise<string> {
  const ref = await addDoc(registrationsCol(), { ...prune(data), createdAt: serverTimestamp() });
  return ref.id;
}
export async function listRegistrations(eventId: string): Promise<Registration[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(query(registrationsCol(), where("eventId", "==", eventId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Registration, "id">) }))
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}
/** Every registration across all events (the dashboard Registrations view). */
export async function listAllRegistrations(): Promise<Registration[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(registrationsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Registration, "id">) }))
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}

/* ── Declined invitations ─────────────────────────────────────────
   When someone gets an event invitation they can decline via a public link,
   giving a reason + optional comments. Stored here; shown in the dashboard's
   Registrations > Declined tab. Public create, admin read. */

export const DECLINE_REASONS = ["Not available that day", "Schedule conflict", "No longer interested", "Cost", "Other"];

export interface EventDecline {
  id: string;
  eventId: string;
  firstName: string;
  lastName: string;
  email: string;
  reason: string;
  comments?: string;
  createdAt?: Timestamp | null;
}
export type EventDeclineInput = Omit<EventDecline, "id" | "createdAt">;

const declinesCol = () => collection(db, "eventDeclines");

export async function createDecline(data: EventDeclineInput): Promise<string> {
  const ref = await addDoc(declinesCol(), { ...prune(data), createdAt: serverTimestamp() });
  return ref.id;
}
export async function listAllDeclines(): Promise<EventDecline[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(declinesCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<EventDecline, "id">) }))
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}

/** Price range from available regular tickets, e.g. "$224 to $520", a single
    price, or "Free". Returns "" when there are no tickets. */
export function priceRangeLabel(tickets: Ticket[]): string {
  const prices = tickets.filter((t) => t.kind === "ticket" && t.status === "available").map((t) => t.price);
  if (prices.length === 0) return "";
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const m = (n: number) => (n === 0 ? "Free" : `$${n.toFixed(2)}`);
  if (lo === hi) return m(lo);
  return `${m(lo)} to ${m(hi)}`;
}

/* ── Landing pages (drag-drop builder) ────────────────────────────
   Prisma's LandingPage (one per event). Stored with the event id as the doc
   id, so it's 1:1 without a join. `blocks` is the schema's blocksJson: an
   ordered array of block instances. Synced blocks keep ONLY styling in
   `settings` and pull their content live from the Event at render time. */

export type BlockType =
  | "title" | "description" | "image" | "location" | "start_date" | "date_time" | "price" | "event_link"
  | "text" | "standard_image" | "divider" | "spacer" | "button" | "video";

export interface LandingPageBlock {
  id: string;
  type: BlockType;
  isSynced: boolean;
  order: number;
  settings: Record<string, unknown>;
  content?: string; // standard Text / Button blocks
}

export interface LandingPage {
  eventId: string;
  title: string;
  status: "draft" | "active";
  blocks: LandingPageBlock[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

/** The default template (matches the Part 4 fallback), used on first creation. */
export function defaultLandingBlocks(): LandingPageBlock[] {
  const defs: { type: BlockType; settings?: Record<string, unknown> }[] = [
    { type: "image" },
    { type: "title", settings: { align: "left", fontSize: 38 } },
    { type: "description", settings: { align: "left" } },
    { type: "location" },
    { type: "date_time" },
    { type: "price" },
    { type: "event_link", settings: { label: "Register", align: "left" } },
  ];
  return defs.map((d, i) => ({ id: shortId() + i, type: d.type, isSynced: true, order: i, settings: d.settings ?? {} }));
}

const landingCol = () => collection(db, "eventLandingPages");

export async function getLandingPage(eventId: string): Promise<LandingPage | null> {
  if (!firebaseEnabled) return null;
  const snap = await getDoc(doc(landingCol(), eventId));
  return snap.exists() ? (snap.data() as LandingPage) : null;
}
export async function saveLandingPage(eventId: string, data: Partial<Pick<LandingPage, "title" | "status" | "blocks">>): Promise<void> {
  await setDoc(
    doc(landingCol(), eventId),
    { eventId, ...prune(data as Record<string, unknown>), updatedAt: serverTimestamp() },
    { merge: true },
  );
}
/** Delete the saved landing page (the public page falls back to the template). */
export async function deleteLandingPage(eventId: string): Promise<void> {
  await deleteDoc(doc(landingCol(), eventId));
}
