import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db, firebaseEnabled } from "@/lib/firebase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const campaignId = url.searchParams.get("c") || "";
  const recipient = url.searchParams.get("r") || "";
  const target = url.searchParams.get("u") || "";

  // Only redirect to http(s) targets to avoid an open-redirect to other schemes.
  const safe = /^https?:\/\//i.test(target) ? target : "/";

  if (firebaseEnabled && campaignId && recipient) {
    try {
      await addDoc(collection(db, "campaignEvents"), { campaignId, recipient, type: "click", url: target, at: serverTimestamp() });
    } catch {
      // Ignore logging errors; always complete the redirect.
    }
  }
  return Response.redirect(safe, 302);
}
