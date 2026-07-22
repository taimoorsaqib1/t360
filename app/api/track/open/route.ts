import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db, firebaseEnabled } from "@/lib/firebase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 1x1 transparent GIF.
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

function gif() {
  return new Response(PIXEL, {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      "Content-Length": String(PIXEL.length),
    },
  });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const campaignId = url.searchParams.get("c") || "";
  const recipient = url.searchParams.get("r") || "";
  if (firebaseEnabled && campaignId && recipient) {
    try {
      await addDoc(collection(db, "campaignEvents"), { campaignId, recipient, type: "open", at: serverTimestamp() });
    } catch {
      // Never fail the pixel on a logging error.
    }
  }
  return gif();
}
