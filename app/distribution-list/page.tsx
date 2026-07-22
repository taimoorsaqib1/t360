import type { Metadata } from "next";
import { DistributionListView } from "./DistributionListView";

export const metadata: Metadata = {
  title: "Distribution List, T360nBeyond",
  description:
    "Sign up for T360nBeyond training announcements. Be the first to know about upcoming trainings, resources, and professional development opportunities.",
};

export default function DistributionListPage() {
  return <DistributionListView />;
}
