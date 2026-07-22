import type { Metadata } from "next";
import { AssociationsView } from "../AssociationsView";

export const metadata: Metadata = {
  title: "T&I Associations, T360nBeyond",
  description:
    "A curated list of US-based, international, and related translator & interpreter associations that set standards, advocate for practitioners, and build community.",
};

export default function AssociationsPage() {
  return <AssociationsView />;
}
