/* Firestore data access for the dashboard-managed content: courses, blog
   posts, and T&I associations. Collections are read on the public site and
   written from the dashboard. */
import {
  collection,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  Timestamp,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage, firebaseEnabled } from "./firebase";

/* ── Image upload (Firebase Storage) ───────────────────────────── */

/** Uploads an image file to Storage and returns its public download URL.
    `folder` keeps things tidy, e.g. "courses". */
export async function uploadImage(file: File, folder = "uploads"): Promise<string> {
  const safe = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "-");
  const path = `${folder}/${slugify(safe.replace(/\.[^.]+$/, ""))}-${stamp()}.${ext(safe)}`;
  const snap = await uploadBytes(ref(storage, path), file);
  return getDownloadURL(snap.ref);
}

// A short pseudo-unique suffix from the file size + time-free counter so two
// uploads in the same session don't collide (Date.now avoided for SSR safety).
let uploadSeq = 0;
const stamp = () => `${++uploadSeq}${Math.round(performance.now())}`;
const ext = (n: string) => (n.includes(".") ? n.split(".").pop() : "png");

/* ── Courses ───────────────────────────────────────────────────── */

export type CourseFormat = "live" | "ondemand";

export interface Course {
  id: string;
  name: string; // short title shown on the card cover
  title: string; // full course title
  format: CourseFormat;
  tag?: string;
  meta?: string; // session date / self-paced line
  badge?: string;
  instructor?: string;
  image?: string; // banner/cover image URL shown on the card
  link?: string; // external URL the card opens
  eventSlug?: string; // when set, the card's Register button opens this event's landing page
  highlight?: boolean;
  hidden?: boolean; // not shown on the public site (e.g. an auto-created draft pending review)
  fromEventId?: string; // the event this card was auto-created from (one per event)
  order?: number;
  deleted?: boolean; // soft-deleted (in the recycle bin)
  deletedAt?: Timestamp | null; // when it was trashed (for 30-day auto-purge)
  createdAt?: Timestamp | null;
}
export type CourseInput = Omit<Course, "id">;

const coursesCol = () => collection(db, "courses");

/** Public/active courses (excludes trashed). */
export async function listCourses(): Promise<Course[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(coursesCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as CourseInput) }))
    .filter((c) => !c.deleted)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
/** All courses including trashed — for the dashboard recycle bin. */
export async function listCoursesAll(): Promise<Course[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(coursesCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as CourseInput) }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
export async function createCourse(data: CourseInput): Promise<string> {
  const ref = await addDoc(coursesCol(), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}
export async function updateCourse(id: string, data: Partial<CourseInput>): Promise<void> {
  await updateDoc(doc(db, "courses", id), data);
}
export async function trashCourse(id: string): Promise<void> {
  await updateDoc(doc(db, "courses", id), { deleted: true, deletedAt: serverTimestamp() });
}
export async function restoreCourse(id: string): Promise<void> {
  await updateDoc(doc(db, "courses", id), { deleted: false, deletedAt: null });
}
/** Permanent hard delete (used as "delete forever"). */
export async function deleteCourse(id: string): Promise<void> {
  await deleteDoc(doc(db, "courses", id));
}

/* ── Blog posts ────────────────────────────────────────────────── */

export interface FaqItem {
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string; // rich HTML from the editor
  author?: string;
  published: boolean;
  order?: number;

  /* Rich editor + SEO fields */
  featuredImage?: string;
  featuredImageAlt?: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  tags?: string[];
  category?: string;
  faqItems?: FaqItem[];
  customHtml?: string;
  readingTime?: number; // minutes
  wordCount?: number;
  status?: "draft" | "published";
  publishedAt?: string; // ISO date
  announcedAt?: string; // ISO date the post was emailed to subscribers (empty = not yet)
  updatedAt?: string; // ISO date
  deleted?: boolean; // soft-deleted (in the recycle bin)
  deletedAt?: Timestamp | null; // when it was trashed (for 30-day auto-purge)
}
export type BlogPostInput = Omit<BlogPost, "id">;

const postsCol = () => collection(db, "posts");

/** Public/active posts (excludes trashed). */
export async function listPosts(): Promise<BlogPost[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(postsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as BlogPostInput) }))
    .filter((p) => !p.deleted)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
/** All posts including trashed — for the dashboard recycle bin. */
export async function listPostsAll(): Promise<BlogPost[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(postsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as BlogPostInput) }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
export async function trashPost(id: string): Promise<void> {
  await updateDoc(doc(db, "posts", id), { deleted: true, deletedAt: serverTimestamp() });
}
export async function restorePost(id: string): Promise<void> {
  await updateDoc(doc(db, "posts", id), { deleted: false, deletedAt: null });
}
export async function getPost(id: string): Promise<BlogPost | null> {
  if (!firebaseEnabled) return null;
  const snap = await getDoc(doc(db, "posts", id));
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as BlogPostInput) }) : null;
}
export async function createPost(data: BlogPostInput): Promise<string> {
  const ref = await addDoc(postsCol(), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}
export async function updatePost(id: string, data: Partial<BlogPostInput>): Promise<void> {
  await updateDoc(doc(db, "posts", id), data);
}
export async function deletePost(id: string): Promise<void> {
  await deleteDoc(doc(db, "posts", id));
}

/** Returns a slug unique among existing posts, appending -2/-3 if needed.
    Pass the current post id when editing so it doesn't clash with itself. */
export async function ensureUniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "post";
  if (!firebaseEnabled) return root;
  const taken = new Set(
    (await listPosts()).filter((p) => p.id !== excludeId).map((p) => p.slug),
  );
  if (!taken.has(root)) return root;
  let n = 2;
  while (taken.has(`${root}-${n}`)) n += 1;
  return `${root}-${n}`;
}

/* ── T&I Associations ──────────────────────────────────────────── */

export interface Association {
  id: string;
  name: string; // link text shown on the front end
  url?: string; // external website it links to
  group: string; // accordion group heading
  deleted?: boolean; // soft-deleted (in the recycle bin)
  deletedAt?: Timestamp | null; // when it was trashed (for 30-day auto-purge)
}
export type AssociationInput = Omit<Association, "id">;

const assocCol = () => collection(db, "associations");

/** Public/active associations (excludes trashed). */
export async function listAssociations(): Promise<Association[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(assocCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as AssociationInput) }))
    .filter((a) => !a.deleted)
    // Alphabetical by name; grouping happens on the page. (Sorting the full
    // list works since items keep their group, and each group is rendered in
    // this same order.)
    .sort((a, b) => a.name.localeCompare(b.name));
}
/** All associations including trashed — for the dashboard recycle bin. */
export async function listAssociationsAll(): Promise<Association[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(assocCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as AssociationInput) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
export async function createAssociation(data: AssociationInput): Promise<string> {
  const ref = await addDoc(assocCol(), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}
export async function updateAssociation(id: string, data: Partial<AssociationInput>): Promise<void> {
  await updateDoc(doc(db, "associations", id), data);
}
export async function trashAssociation(id: string): Promise<void> {
  await updateDoc(doc(db, "associations", id), { deleted: true, deletedAt: serverTimestamp() });
}
export async function restoreAssociation(id: string): Promise<void> {
  await updateDoc(doc(db, "associations", id), { deleted: false, deletedAt: null });
}
/** Permanent hard delete (used as "delete forever"). */
export async function deleteAssociation(id: string): Promise<void> {
  await deleteDoc(doc(db, "associations", id));
}

/* ── Conferences (year → month schedule) ───────────────────────── */

export interface Conference {
  id: string;
  year: string; // e.g. "2026" — used to group the schedule
  month: string; // calendar month name — used for the month tabs
  title: string;
  association: string;
  dateFrom: string;
  dayOfWeek: string;
  duration: string;
  location: string;
  stateCountry: string;
  image?: string; // optional banner image shown on the card
  link?: string; // optional "Read more" URL
  deleted?: boolean;
  deletedAt?: Timestamp | null;
}
export type ConferenceInput = Omit<Conference, "id">;

const MONTH_INDEX: Record<string, number> = {
  January: 0, February: 1, March: 2, April: 3, May: 4, June: 5,
  July: 6, August: 7, September: 8, October: 9, November: 10, December: 11,
};
const confCol = () => collection(db, "conferences");
const sortConferences = (a: Conference, b: Conference) =>
  a.year.localeCompare(b.year) || (MONTH_INDEX[a.month] ?? 99) - (MONTH_INDEX[b.month] ?? 99) || a.dateFrom.localeCompare(b.dateFrom);

/** Public/active conferences (excludes trashed). */
export async function listConferences(): Promise<Conference[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(confCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as ConferenceInput) }))
    .filter((c) => !c.deleted)
    .sort(sortConferences);
}
/** All conferences including trashed — for the dashboard recycle bin. */
export async function listConferencesAll(): Promise<Conference[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(confCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as ConferenceInput) }))
    .sort(sortConferences);
}
export async function createConference(data: ConferenceInput): Promise<string> {
  const ref = await addDoc(confCol(), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}
export async function updateConference(id: string, data: Partial<ConferenceInput>): Promise<void> {
  await updateDoc(doc(db, "conferences", id), data);
}
export async function trashConference(id: string): Promise<void> {
  await updateDoc(doc(db, "conferences", id), { deleted: true, deletedAt: serverTimestamp() });
}
export async function restoreConference(id: string): Promise<void> {
  await updateDoc(doc(db, "conferences", id), { deleted: false, deletedAt: null });
}
/** Permanent hard delete (used as "delete forever"). */
export async function deleteConference(id: string): Promise<void> {
  await deleteDoc(doc(db, "conferences", id));
}

/* ── Contact messages ──────────────────────────────────────────── */

/* Submitted by anonymous visitors from the public Contact form (create is
   open in the rules); read/update/delete are admin-only. */
export interface ContactMessage {
  id: string;
  firstName: string;
  lastName: string;
  name: string; // "First Last", for quick display
  email: string;
  phone?: string;
  specialization?: string;
  subject: string;
  message: string;
  read: boolean;
  deleted?: boolean; // soft-deleted (in the recycle bin)
  deletedAt?: Timestamp | null; // when it was trashed (for 30-day auto-purge)
  createdAt?: Timestamp | null; // server timestamp set on submit
}
export type ContactMessageInput = Omit<ContactMessage, "id" | "read" | "deleted" | "deletedAt" | "createdAt">;

const messagesCol = () => collection(db, "messages");

export async function createMessage(data: ContactMessageInput): Promise<string> {
  const ref = await addDoc(messagesCol(), { ...data, read: false, deleted: false, createdAt: serverTimestamp() });
  return ref.id;
}
export async function listMessages(): Promise<ContactMessage[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(messagesCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, "id">) }))
    // Newest first; pending server timestamps (null right after write) sort to top.
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}
export async function markMessageRead(id: string, read = true): Promise<void> {
  await updateDoc(doc(db, "messages", id), { read });
}
/** Move to the recycle bin (soft delete). */
export async function trashMessage(id: string): Promise<void> {
  await updateDoc(doc(db, "messages", id), { deleted: true, deletedAt: serverTimestamp() });
}
/** Restore from the recycle bin. */
export async function restoreMessage(id: string): Promise<void> {
  await updateDoc(doc(db, "messages", id), { deleted: false, deletedAt: null });
}
/** Permanently delete (cannot be undone). */
export async function deleteMessageForever(id: string): Promise<void> {
  await deleteDoc(doc(db, "messages", id));
}

/* ── Distribution list subscribers ─────────────────────────────── */

/* Submitted by anonymous visitors from the public Distribution List form
   (create is open in the rules); read/update/delete are admin-only. */
export type SubscriberStatus = "subscribed" | "unsubscribed" | "pending";

export interface Subscriber {
  id: string;
  firstName: string;
  lastName: string;
  name: string; // "First Last", for quick display
  email: string;
  phone?: string; // primary / mobile
  phoneOther?: string; // secondary phone
  languageCombination: string;
  trainingsRequested?: string; // optional "what trainings would you like" answer
  status?: SubscriberStatus; // subscribed by default; unsubscribed opt-outs are kept for the record
  permission?: string; // e.g. "Express" / "Implied" (Constant Contact permission)
  lists?: string[]; // contactLists ids this contact belongs to
  trashedWithList?: string | null; // set when trashed as part of a deleted list (restores with it)
  // Address (home)
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  // Professional / personal
  company?: string;
  jobTitle?: string;
  birthday?: string;
  anniversary?: string;
  // SMS
  smsNumber?: string;
  smsStatus?: string;
  unsubscribedAt?: Timestamp | null; // when status last became "unsubscribed"
  confirmToken?: string; // double opt-in token (blog newsletter); cleared on confirm
  // Extras carried over from imports
  customField?: string;
  notes?: string;
  source?: string; // how the contact was collected (e.g. "Event", "Inline sign-up form")
  read: boolean; // admin has viewed it
  deleted?: boolean; // soft-deleted (in the recycle bin)
  deletedAt?: Timestamp | null; // when it was trashed (for 30-day auto-purge)
  createdAt?: Timestamp | null; // server timestamp set on submit
}
export type SubscriberInput = Omit<Subscriber, "id" | "read" | "deleted" | "deletedAt" | "createdAt">;

const subscribersCol = () => collection(db, "subscribers");

/* Firestore rejects `undefined` values, so drop any undefined keys before a
   write. Empty strings are kept (they're valid and let a field be cleared). */
function prune<T extends Record<string, unknown>>(data: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) out[k] = v;
  return out as T;
}

export async function createSubscriber(data: SubscriberInput): Promise<string> {
  const ref = await addDoc(subscribersCol(), { ...prune(data), read: false, deleted: false, createdAt: serverTimestamp() });
  return ref.id;
}
/** Add a subscriber from an import (CSV). Marked already-read so it doesn't
    show as "new", and preserves the original signup date when one is given. */
export async function importSubscriber(data: SubscriberInput, createdAt?: Date): Promise<string> {
  const ref = await addDoc(subscribersCol(), {
    ...prune(data),
    read: true,
    deleted: false,
    createdAt: createdAt ? Timestamp.fromDate(createdAt) : serverTimestamp(),
  });
  return ref.id;
}
export async function listSubscribers(): Promise<Subscriber[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(subscribersCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Subscriber, "id">) }))
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}
export async function markSubscriberRead(id: string, read = true): Promise<void> {
  await updateDoc(doc(db, "subscribers", id), { read });
}
/** Generic field update for a contact (name, phone, status, etc.). */
export async function updateSubscriber(id: string, data: Partial<SubscriberInput>): Promise<void> {
  await updateDoc(doc(db, "subscribers", id), prune(data));
}
export async function setSubscriberStatus(id: string, status: SubscriberStatus): Promise<void> {
  // Stamp when someone unsubscribed so the notification feed can surface it.
  await updateDoc(doc(db, "subscribers", id), {
    status,
    unsubscribedAt: status === "unsubscribed" ? serverTimestamp() : null,
  });
}
/** Add or remove a contact's membership in a list. Uses arrayUnion/arrayRemove,
    but falls back to a read-modify-write when the doc's `lists` field is missing
    or not an array (older records), which would otherwise make arrayUnion throw. */
export async function setListMembership(id: string, listId: string, member: boolean): Promise<void> {
  const ref = doc(db, "subscribers", id);
  try {
    await updateDoc(ref, { lists: member ? arrayUnion(listId) : arrayRemove(listId) });
  } catch {
    const snap = await getDoc(ref);
    const cur = snap.data()?.lists;
    const arr = Array.isArray(cur) ? cur.filter((x) => typeof x === "string") : [];
    const next = member ? Array.from(new Set([...arr, listId])) : arr.filter((x) => x !== listId);
    await updateDoc(ref, { lists: next });
  }
}
/** Move to the recycle bin (soft delete). */
export async function trashSubscriber(id: string): Promise<void> {
  await updateDoc(doc(db, "subscribers", id), { deleted: true, deletedAt: serverTimestamp() });
}
/** Trash a contact as part of deleting a list, tagged so it restores with that
    list. Used only for contacts that belong to no other (active) list. */
export async function trashSubscriberWithList(id: string, listId: string): Promise<void> {
  await updateDoc(doc(db, "subscribers", id), { deleted: true, deletedAt: serverTimestamp(), trashedWithList: listId });
}
/** Restore from the recycle bin (also clears any list-trash tag). */
export async function restoreSubscriber(id: string): Promise<void> {
  await updateDoc(doc(db, "subscribers", id), { deleted: false, deletedAt: null, trashedWithList: null });
}
/** Permanently delete (cannot be undone). */
export async function deleteSubscriberForever(id: string): Promise<void> {
  await deleteDoc(doc(db, "subscribers", id));
}

export const BLOG_LIST_NAME = "Blog subscribers";
export const DIST_LIST_NAME = "Distribution List";
/** Built-in lists that fill automatically from public sign-ups. They can't be
    renamed or deleted from the UI, and are re-created if ever missing. */
export const PERMANENT_LIST_NAMES = [BLOG_LIST_NAME, DIST_LIST_NAME];
export function isPermanentListName(name: string): boolean {
  return PERMANENT_LIST_NAMES.some((n) => n.toLowerCase() === name.trim().toLowerCase());
}

/** Double opt-in confirm (public, from the email link). Token-gated by the
    Firestore rule: the caller must supply the doc's confirmToken. */
export async function confirmSubscriber(id: string, token: string): Promise<void> {
  await updateDoc(doc(db, "subscribers", id), {
    status: "subscribed",
    confirmedToken: token, // rule checks this equals the stored confirmToken
    confirmToken: "",
  });
}

/** Admin-side reconcile for a permanent, auto-filled list: make sure exactly one
    list with `name` exists (un-trashed), that every sign-up matching `belongs` is
    a member, and that any accidental duplicate lists are merged in and removed.
    Returns the canonical list id. Called from the dashboard (authenticated). */
async function ensureCanonicalList(name: string, belongs: (s: Subscriber) => boolean): Promise<string> {
  const all = await listContactListRecordsAll();
  const matches = all
    // A permanent list can never stay trashed, so an accidentally-deleted one
    // is revived here; if none exists at all we create it fresh.
    .filter((l) => l.name.trim().toLowerCase() === name.toLowerCase())
    .sort((a, b) => (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0));

  const id = matches.length ? matches[0].id : await createContactList({ name });
  if (matches.length && matches[0].deleted) await restoreContactList(id);
  const dupIds = matches.slice(1).map((l) => l.id); // any accidental duplicates

  const subs = (await getDocs(subscribersCol())).docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subscriber, "id">) }));
  await Promise.all(
    subs
      .filter((s) => !s.deleted)
      .map(async (s) => {
        const lists = s.lists || [];
        const inDup = dupIds.some((did) => lists.includes(did));
        const wants = belongs(s) || inDup;
        // Merge members of duplicate lists into the canonical one.
        if (inDup) await Promise.all(dupIds.filter((did) => lists.includes(did)).map((did) => setListMembership(s.id, did, false)));
        if (wants && !lists.includes(id)) await setListMembership(s.id, id, true);
      }),
  );
  // Remove the now-empty duplicate lists.
  await Promise.all(dupIds.map((did) => deleteContactList(did)));
  return id;
}

/** Reconcile the permanent "Blog subscribers" list (source "Blog"). */
export async function ensureBlogSubscribersList(): Promise<string> {
  return ensureCanonicalList(BLOG_LIST_NAME, (s) => s.source === "Blog");
}
/** Reconcile the permanent "Distribution List" (source "Distribution"). */
export async function ensureDistributionList(): Promise<string> {
  return ensureCanonicalList(DIST_LIST_NAME, (s) => s.source === "Distribution");
}
/** Reconcile every permanent list. Returns their canonical ids. */
export async function ensurePermanentLists(): Promise<{ blog: string; distribution: string }> {
  const blog = await ensureBlogSubscribersList();
  const distribution = await ensureDistributionList();
  return { blog, distribution };
}

/* ── Contact lists (named segments) ────────────────────────────── */

/* Admin-created lists that contacts can belong to (many-to-many via the
   subscriber's `lists` array). Campaigns target these lists. */
export interface ContactListRecord {
  id: string;
  name: string;
  description?: string;
  deleted?: boolean;
  deletedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
}
export type ContactListRecordInput = Omit<ContactListRecord, "id" | "deleted" | "deletedAt" | "createdAt">;

const contactListsCol = () => collection(db, "contactLists");

/** Active lists only (used everywhere the user picks/segments by list). */
export async function listContactListRecords(): Promise<ContactListRecord[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(contactListsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<ContactListRecord, "id">) }))
    .filter((l) => !l.deleted)
    .sort((a, b) => a.name.localeCompare(b.name));
}
/** Every list including trashed ones (used for the Trash view + name lookups). */
export async function listContactListRecordsAll(): Promise<ContactListRecord[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(contactListsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<ContactListRecord, "id">) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
export async function createContactList(data: ContactListRecordInput): Promise<string> {
  const ref = await addDoc(contactListsCol(), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}
export async function updateContactList(id: string, data: Partial<ContactListRecordInput>): Promise<void> {
  await updateDoc(doc(db, "contactLists", id), data);
}
/** Move a list to the recycle bin (soft delete). */
export async function trashContactList(id: string): Promise<void> {
  await updateDoc(doc(db, "contactLists", id), { deleted: true, deletedAt: serverTimestamp() });
}
/** Restore a trashed list. */
export async function restoreContactList(id: string): Promise<void> {
  await updateDoc(doc(db, "contactLists", id), { deleted: false, deletedAt: null });
}
/** Hard-deletes the list. Contacts keep the (now-orphaned) id in their `lists`
    array; call removeListFromAll first if you want them cleaned up. */
export async function deleteContactList(id: string): Promise<void> {
  await deleteDoc(doc(db, "contactLists", id));
}

/** Formats a Firestore timestamp like "June 24, 2026 - 03:45 PM". */
export function formatReceived(ts?: Timestamp | null): string {
  const date = ts?.toDate?.();
  if (!date) return "Just now";
  const d = date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const t = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${d} - ${t}`;
}

/* Recycle-bin retention: trashed items are permanently purged after 30 days. */
export const TRASH_TTL_DAYS = 30;
const TRASH_TTL_MS = TRASH_TTL_DAYS * 24 * 60 * 60 * 1000;

/** True once a trashed item is older than the retention window. */
export function trashExpired(deletedAt?: Timestamp | null): boolean {
  const d = deletedAt?.toDate?.();
  return d ? Date.now() - d.getTime() > TRASH_TTL_MS : false;
}

/** Days left before a trashed item is auto-purged (0 = due now). */
export function trashDaysLeft(deletedAt?: Timestamp | null): number {
  const d = deletedAt?.toDate?.();
  if (!d) return TRASH_TTL_DAYS;
  return Math.max(0, Math.ceil((d.getTime() + TRASH_TTL_MS - Date.now()) / (24 * 60 * 60 * 1000)));
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
