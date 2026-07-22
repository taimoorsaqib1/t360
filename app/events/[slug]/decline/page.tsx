import { Suspense } from "react";
import { DeclineForm } from "@/components/events/DeclineForm";

export default async function EventDeclinePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={null}>
      <DeclineForm slug={slug} />
    </Suspense>
  );
}
