import type { Metadata } from "next";
import { ResourcesOverview } from "./ResourcesOverview";

export const metadata: Metadata = {
  title: "Resources, T360nBeyond",
  description:
    "A curated hub for language professionals, covering the associations, conferences, and certifications that matter most to your interpreting career.",
};

export default function ResourcesPage() {
  return <ResourcesOverview />;
}
