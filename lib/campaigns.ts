/* Email campaign platform data + rendering layer.

   Adapted to this project's stack: campaigns and their delivery events live in
   Firestore; the actual sending goes through the server SMTP route (nodemailer)
   in app/api/campaign/send. Recipients are drawn from the Distribution List
   (subscribers). No Postgres / queues / S3 — everything runs on the same
   Firebase + nodemailer setup the rest of the dashboard already uses. */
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
} from "firebase/firestore";
import { db, firebaseEnabled } from "./firebase";
import { listSubscribers, listContactListRecords, type Subscriber } from "./db";

/* Pure rendering + helpers live in email-render (no firebase) and are
   re-exported here so existing imports from "@/lib/campaigns" keep working. */
export {
  personalize,
  PERSONALIZATION_TOKENS,
  renderEmailDocument,
  renderPlainText,
  spamCheck,
  utmSlug,
  computeRates,
  fmtDateTime,
  hashRecipient,
  blocksToRows,
  normalizeRows,
} from "./email-render";
export type { BlockType, EmailBlock, EmailElement, EmailColumn, EmailRow, SocialLink, LinkItem, ImageItem } from "./email-render";

import type { EmailBlock, EmailRow } from "./email-render";

export type CampaignType = "regular" | "ab";
export type CampaignProcess = "normal" | "chunk" | "predictive";
export type CampaignStatus = "draft" | "scheduled" | "sending" | "sent";

export interface CampaignStats {
  totalContacts: number;
  sent: number;
  openRate: number; // 0..1
  clickRate: number; // 0..1
}

export interface Campaign {
  id: string;
  name: string;
  type: CampaignType;
  process: CampaignProcess;
  subject: string;
  preheader: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  bccAddresses: string[];
  status: CampaignStatus;
  targetLists: string[]; // ContactList ids
  blocks: EmailBlock[]; // legacy flat model (migrated to rows on load)
  rows?: EmailRow[]; // current rows/columns design
  themeColor?: string;
  background?: string;
  direction?: "ltr" | "rtl";
  emailWidth?: number;
  headingFont?: string;
  bodyFont?: string;
  scheduledAt?: string; // ISO
  timezone?: string;
  utmTracking?: boolean;
  customSMTP?: boolean;
  smartRouting?: boolean;
  sentAt?: string; // ISO
  stats?: CampaignStats;
  deleted?: boolean;
  deletedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
export type CampaignInput = Omit<Campaign, "id" | "createdAt" | "updatedAt">;

/* ── CRUD ──────────────────────────────────────────────────────── */

const campaignsCol = () => collection(db, "campaigns");

export function emptyCampaign(): CampaignInput {
  return {
    name: "",
    type: "regular",
    process: "normal",
    subject: "",
    preheader: "",
    fromName: "",
    fromEmail: "",
    replyTo: "",
    bccAddresses: [],
    status: "draft",
    targetLists: [],
    blocks: [],
    rows: [],
    themeColor: "#2554A5",
    background: "#f2f4f8",
    direction: "ltr",
    emailWidth: 600,
    headingFont: "",
    bodyFont: "",
    scheduledAt: "",
    timezone: "America/Denver",
    utmTracking: false,
    customSMTP: false,
    smartRouting: false,
    stats: { totalContacts: 0, sent: 0, openRate: 0, clickRate: 0 },
  };
}

export async function listCampaigns(): Promise<Campaign[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(campaignsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Campaign, "id">) }))
    .filter((c) => !c.deleted)
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}

export async function listCampaignsAll(): Promise<Campaign[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(campaignsCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Campaign, "id">) }))
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}

export async function getCampaign(id: string): Promise<Campaign | null> {
  if (!firebaseEnabled) return null;
  const snap = await getDoc(doc(db, "campaigns", id));
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<Campaign, "id">) }) : null;
}

export async function createCampaign(data: CampaignInput): Promise<string> {
  const ref = await addDoc(campaignsCol(), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}

export async function updateCampaign(id: string, data: Partial<CampaignInput>): Promise<void> {
  await updateDoc(doc(db, "campaigns", id), { ...data, updatedAt: serverTimestamp() });
}

export async function trashCampaign(id: string): Promise<void> {
  await updateDoc(doc(db, "campaigns", id), { deleted: true, deletedAt: serverTimestamp() });
}
export async function restoreCampaign(id: string): Promise<void> {
  await updateDoc(doc(db, "campaigns", id), { deleted: false, deletedAt: null });
}
export async function deleteCampaign(id: string): Promise<void> {
  await deleteDoc(doc(db, "campaigns", id));
}

/* ── Saved email templates (reusable full designs) ─────────────── */

export interface EmailTemplate {
  id: string;
  name: string;
  rows: EmailRow[];
  themeColor?: string;
  background?: string;
  createdAt?: Timestamp | null;
}
export type EmailTemplateInput = Omit<EmailTemplate, "id" | "createdAt">;

const templatesCol = () => collection(db, "emailTemplates");

export async function listEmailTemplates(): Promise<EmailTemplate[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(templatesCol());
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<EmailTemplate, "id">) }))
    .sort((a, b) => (b.createdAt?.seconds ?? Infinity) - (a.createdAt?.seconds ?? Infinity));
}
export async function createEmailTemplate(data: EmailTemplateInput): Promise<string> {
  const ref = await addDoc(templatesCol(), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}
export async function deleteEmailTemplate(id: string): Promise<void> {
  await deleteDoc(doc(db, "emailTemplates", id));
}

/* ── Branding (logo, colors, fonts) applied to designs ─────────── */

export interface EmailBrand {
  id: string;
  name: string;
  logo?: string; // URL or data URL
  colorPrimary?: string;
  colorSecondary?: string;
  colorAccent?: string;
  colorText?: string;
  colorBackground?: string;
  headingFont?: string; // email-safe font stack
  bodyFont?: string;
  builtIn?: boolean; // the seeded T360 brand (not stored/deletable)
  createdAt?: Timestamp | null;
}
export type EmailBrandInput = Omit<EmailBrand, "id" | "builtIn" | "createdAt">;

/* Seeded default brand for T360nBeyond, using the site's palette and logo. */
export const DEFAULT_BRAND: EmailBrand = {
  id: "t360",
  name: "T360nBeyond",
  logo: "/assets/logos/t360-logo.png",
  colorPrimary: "#2554A5",
  colorSecondary: "#F06C22",
  colorAccent: "#1CBAA9",
  colorText: "#1b2430",
  colorBackground: "#f2f4f8",
  headingFont: "'Montserrat', 'Trebuchet MS', Arial, sans-serif",
  bodyFont: "'Open Sans', 'Segoe UI', Arial, sans-serif",
  builtIn: true,
};

const brandsCol = () => collection(db, "emailBrands");

/** Saved brands plus the always-present built-in T360 brand (first). */
export async function listEmailBrands(): Promise<EmailBrand[]> {
  if (!firebaseEnabled) return [DEFAULT_BRAND];
  const snap = await getDocs(brandsCol());
  const saved = snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<EmailBrand, "id">) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [DEFAULT_BRAND, ...saved];
}
export async function createEmailBrand(data: EmailBrandInput): Promise<string> {
  const ref = await addDoc(brandsCol(), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}
export async function updateEmailBrand(id: string, data: Partial<EmailBrandInput>): Promise<void> {
  await updateDoc(doc(db, "emailBrands", id), data);
}
export async function deleteEmailBrand(id: string): Promise<void> {
  await deleteDoc(doc(db, "emailBrands", id));
}

/* ── Contact lists (real membership from the Contacts manager) ──── */

export interface ContactList {
  id: string;
  name: string;
  contactCount: number;
  contacts: Subscriber[];
}

/** Selectable campaign lists: "All Contacts" (every subscribed contact) plus
    each admin-created list, with members resolved from list membership.
    Unsubscribed and trashed contacts are excluded from every list. */
export async function listContactLists(): Promise<ContactList[]> {
  const [subs, records] = await Promise.all([listSubscribers(), listContactListRecords()]);
  // Only confirmed subscribers receive campaigns — exclude unsubscribed and
  // pending (double opt-in not yet confirmed).
  const active = subs.filter((s) => !s.deleted && s.email && s.status !== "unsubscribed" && s.status !== "pending");

  const lists: ContactList[] = [
    { id: "all", name: "All Contacts", contactCount: active.length, contacts: active },
  ];
  for (const rec of records) {
    const members = active.filter((s) => (s.lists || []).includes(rec.id));
    lists.push({ id: rec.id, name: rec.name, contactCount: members.length, contacts: members });
  }
  return lists;
}

/** Unique recipients across the chosen lists, de-duplicated by email. */
export function recipientsFor(lists: ContactList[], selectedIds: string[]): Subscriber[] {
  const chosen = lists.filter((l) => selectedIds.includes(l.id));
  const seen = new Set<string>();
  const out: Subscriber[] = [];
  for (const l of chosen) {
    for (const c of l.contacts) {
      const key = c.email.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(c);
    }
  }
  return out;
}

/* ── Delivery events (open / click tracking) ───────────────────── */

export type EventType = "open" | "click";

export interface CampaignEvent {
  campaignId: string;
  type: EventType;
  recipient: string; // hashed recipient key
  url?: string;
  at?: Timestamp | null;
}

export async function listCampaignEvents(campaignId: string): Promise<CampaignEvent[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(collection(db, "campaignEvents"));
  return snap.docs
    .map((d) => d.data() as CampaignEvent)
    .filter((e) => e.campaignId === campaignId);
}

/** Every open/click event across all campaigns (used for contact insights). */
export async function listAllCampaignEvents(): Promise<CampaignEvent[]> {
  if (!firebaseEnabled) return [];
  const snap = await getDocs(collection(db, "campaignEvents"));
  return snap.docs.map((d) => d.data() as CampaignEvent);
}
