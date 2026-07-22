import type { Metadata } from "next";
import { CourseFormatView } from "../CourseFormatView";

export const metadata: Metadata = {
  title: "On-Demand Courses, T360nBeyond",
  description:
    "Expert-led interpreter training on your schedule. Self-paced modules on any device, with automatic CEU documentation upon completion.",
};

export default function OnDemandCoursesPage() {
  return <CourseFormatView format="ondemand" />;
}
