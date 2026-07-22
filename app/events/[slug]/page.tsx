import { Suspense } from "react";
import { EventLanding } from "@/components/events/EventLanding";

export default async function EventLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={null}>
      <EventLanding slug={slug} />
    </Suspense>
  );
}
