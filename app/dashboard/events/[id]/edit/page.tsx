import { EventWizard } from "@/components/dashboard/events/EventWizard";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EventWizard eventId={id} />;
}
