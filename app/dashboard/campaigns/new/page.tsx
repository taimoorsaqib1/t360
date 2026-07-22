import React, { Suspense } from "react";
import { Wizard } from "@/components/dashboard/campaign/Wizard";

export default function NewCampaignPage() {
  return (
    <Suspense fallback={<p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>}>
      <Wizard />
    </Suspense>
  );
}
