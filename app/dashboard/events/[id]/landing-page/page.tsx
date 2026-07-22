import { LandingBuilder } from "@/components/events/landing/LandingBuilder";

export default async function EventLandingPageBuilder({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LandingBuilder eventId={id} />;
}
