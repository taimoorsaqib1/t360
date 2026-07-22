import type { Metadata } from "next";
import { CourseFormatView } from "../CourseFormatView";

export const metadata: Metadata = {
  title: "Live Courses, T360nBeyond",
  description:
    "Real-time, instructor-led interpreter training. Interactive sessions, peer connection, and industry-recognized CEUs you can submit with confidence.",
};

export default function LiveCoursesPage() {
  return <CourseFormatView format="live" />;
}
