import { RegisterFlow } from "@/components/events/RegisterFlow";

export default async function EventRegisterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <RegisterFlow slug={slug} />;
}
