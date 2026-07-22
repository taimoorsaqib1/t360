import type { BlockType, LandingPageBlock } from "@/lib/events";

export interface PaletteItem { type: BlockType; icon: string; label: string }

/* Dynamic blocks that pull live Event data. */
export const EVENT_BLOCKS: PaletteItem[] = [
  { type: "title", icon: "fa-heading", label: "Title" },
  { type: "description", icon: "fa-align-left", label: "Description" },
  { type: "image", icon: "fa-image", label: "Image" },
  { type: "location", icon: "fa-location-dot", label: "Location" },
  { type: "start_date", icon: "fa-calendar-day", label: "Start date" },
  { type: "date_time", icon: "fa-clock", label: "Date & time" },
  { type: "price", icon: "fa-dollar-sign", label: "Price" },
  { type: "event_link", icon: "fa-arrow-pointer", label: "Event link" },
];

/* Static, non-synced blocks. */
export const STANDARD_BLOCKS: PaletteItem[] = [
  { type: "text", icon: "fa-font", label: "Text" },
  { type: "standard_image", icon: "fa-image", label: "Image" },
  { type: "divider", icon: "fa-grip-lines", label: "Divider" },
  { type: "spacer", icon: "fa-arrows-up-down", label: "Spacer" },
  { type: "button", icon: "fa-square", label: "Button" },
  { type: "video", icon: "fa-video", label: "Video" },
];

const SYNCED = new Set<BlockType>(EVENT_BLOCKS.map((b) => b.type));
export const isSyncedType = (t: BlockType) => SYNCED.has(t);

export function blockLabel(t: BlockType): string {
  return [...EVENT_BLOCKS, ...STANDARD_BLOCKS].find((b) => b.type === t)?.label ?? t;
}

function defaultSettings(type: BlockType): Record<string, unknown> {
  switch (type) {
    case "title": return { align: "left", fontSize: 38 };
    case "description": return { align: "left", fontSize: 16 };
    case "image": return { align: "center", maxWidth: 800 };
    case "location": return { align: "left", showMap: true };
    case "start_date": return { align: "left", dateFormat: "long", fontSize: 18 };
    case "date_time": return { align: "left" };
    case "price": return { align: "left", startingOnly: false, fontSize: 20 };
    case "event_link": return { align: "left", label: "Register", color: "#F06C22", size: "md" };
    case "standard_image": return { align: "center", maxWidth: 800, src: "", alt: "", url: "" };
    case "divider": return { color: "#e2e8f0", thickness: 1, style: "solid" };
    case "spacer": return { height: 24 };
    case "button": return { align: "left", url: "https://", color: "#2554A5", size: "md" };
    case "video": return { url: "" };
    default: return {};
  }
}

function rid(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().slice(0, 10) : Math.random().toString(36).slice(2, 12);
}

export function newBlock(type: BlockType, order: number): LandingPageBlock {
  return {
    id: rid(),
    type,
    isSynced: isSyncedType(type),
    order,
    settings: defaultSettings(type),
    content: type === "text" ? "<p>Add your text here.</p>" : type === "button" ? "Button" : undefined,
  };
}
