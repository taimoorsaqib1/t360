import { Suspense } from "react";
import { EventOverview } from "@/components/dashboard/events/EventOverview";

export default async function EventOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>Loading…</p>}>
      <EventOverview eventId={id} />
    </Suspense>
  );
}
