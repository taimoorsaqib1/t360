"use client";

import { Suspense } from "react";
import { MessagesManager } from "@/components/dashboard/MessagesManager";

export default function DashboardMessagesPage() {
  return (
    <Suspense fallback={<p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>}>
      <MessagesManager />
    </Suspense>
  );
}
