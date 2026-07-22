/* Client-side image handling with no cloud storage required. Files are
   resized + compressed in the browser and returned as a data URL, which we
   store directly in Firestore. Keeps everything free (no Firebase Storage /
   Blaze plan) while still giving a real "upload from your computer" flow.

   Firestore documents cap at ~1 MB, so we resize down and step quality until
   the result fits comfortably, throwing if an image simply can't be made small
   enough. */

export interface CompressOpts {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  /** Hard ceiling for the encoded image in bytes. */
  maxBytes?: number;
}

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read that file."));
    r.readAsDataURL(file);
  });

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file isn't a valid image."));
    img.src = src;
  });

// data URL string length is ~1.37x the encoded byte size.
const approxBytes = (dataUrl: string) => Math.ceil((dataUrl.length - (dataUrl.indexOf(",") + 1)) * 0.75);

/** Resize + compress an image File to a data URL that fits under maxBytes. */
export async function compressImageToDataUrl(file: File, opts: CompressOpts = {}): Promise<string> {
  const { maxWidth = 1280, maxHeight = 1280, quality = 0.82, maxBytes = 700_000 } = opts;

  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");

  const original = await readAsDataUrl(file);
  const img = await loadImage(original);

  const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
  let width = Math.round(img.width * ratio);
  let height = Math.round(img.height * ratio);

  const render = (w: number, h: number, q: number): string => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image processing isn't supported in this browser.");
    ctx.fillStyle = "#ffffff"; // flatten transparency for JPEG
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", q);
  };

  let q = quality;
  let out = render(width, height, q);

  // Step quality down, then dimensions, until it fits.
  while (approxBytes(out) > maxBytes) {
    if (q > 0.45) {
      q -= 0.1;
    } else if (width > 480) {
      width = Math.round(width * 0.8);
      height = Math.round(height * 0.8);
      q = quality;
    } else {
      break; // give it our best shot
    }
    out = render(width, height, q);
  }

  if (approxBytes(out) > 1_000_000) {
    throw new Error("That image is too large to store. Try a smaller image or paste a URL instead.");
  }
  return out;
}
