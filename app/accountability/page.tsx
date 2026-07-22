import type { Metadata } from "next";
import { AccountabilityView } from "./AccountabilityView";

export const metadata: Metadata = {
  title: "Accountability, T360nBeyond",
  description:
    "At T360nBeyond, accountability means learning from your feedback. Share your experience and help shape our courses, our community, and our growth.",
};

export default function AccountabilityPage() {
  return <AccountabilityView />;
}
