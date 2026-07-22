import type { Metadata } from "next";
import { ResourceSectionView } from "../ResourceSectionView";

export const metadata: Metadata = {
  title: "Certifications, T360nBeyond",
  description:
    "A guide to the certifications and CEU renewal requirements across medical, legal, and sign language interpreting in the United States.",
};

export default function CertificationsPage() {
  return <ResourceSectionView section="certifications" />;
}
