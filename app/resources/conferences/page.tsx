import type { Metadata } from "next";
import { ConferencesView } from "../ConferencesView";

export const metadata: Metadata = {
  title: "Conferences, T360nBeyond",
  description:
    "Upcoming interpreting and translation conferences for 2026. Browse by month for dates, locations, and details on each must-attend event.",
};

export default function ConferencesPage() {
  return <ConferencesView />;
}
