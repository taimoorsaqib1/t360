"use client";

import { CrudManager } from "@/components/dashboard/CrudManager";
import { listCoursesAll, createCourse, updateCourse, deleteCourse, trashCourse, restoreCourse } from "@/lib/db";
import { listEvents } from "@/lib/events";

// Active events, as options for a course's "Linked event" picker.
async function loadEventOptions() {
  const events = await listEvents().catch(() => []);
  return [
    { value: "", label: "None (use the link above)" },
    ...events.filter((e) => e.status === "active").map((e) => ({ value: e.slug, label: e.title || "Untitled Event" })),
  ];
}

export default function DashboardCoursesPage() {
  return (
    <CrudManager
      title="Courses"
      description="These appear in the Courses tab on the site. Clicking a course card opens the link you set here."
      titleKey="title"
      segments={{ key: "format", options: [{ value: "live", label: "Live" }, { value: "ondemand", label: "On-Demand" }] }}
      subtitle={(c) => (c.hidden ? "Hidden · pending review" : c.meta || "No detail line")}
      empty={{ name: "", title: "", format: "live", tag: "", meta: "", badge: "", instructor: "", image: "", link: "", eventSlug: "", highlight: false, hidden: false, order: 0 }}
      fields={[
        { key: "title", label: "Full title", required: true, placeholder: "Sight Component for Legal Certification Exam Prep" },
        { key: "name", label: "Card title (short)", required: true, placeholder: "Sight Component" },
        { key: "format", label: "Format", type: "select", options: [
          { value: "live", label: "Live" },
          { value: "ondemand", label: "On-Demand" },
        ] },
        { key: "tag", label: "Tag", placeholder: "Language Neutral" },
        { key: "meta", label: "Detail line", placeholder: "Virtual Session, Thu, Aug 18th, 2026" },
        { key: "badge", label: "Badge", placeholder: "Aug 18  /  3 CEUs  /  Bundle" },
        { key: "instructor", label: "Instructor (optional)", placeholder: "Carola Lehmacher" },
        { key: "image", label: "Banner image", type: "image", folder: "courses", help: "Shown on the course card. Upload a file or paste an image URL." },
        { key: "link", label: "Link (opens on click)", placeholder: "https://… registration or detail page" },
        { key: "eventSlug", label: "Linked event", type: "asyncselect", loadOptions: loadEventOptions, help: "When set, the card's Register button opens this event's landing page instead of the link above." },
        { key: "highlight", label: "Highlight (bundle styling)", type: "checkbox" },
        { key: "hidden", label: "Hidden (not shown on the site until you publish)", type: "checkbox" },
        { key: "order", label: "Sort order", type: "number" },
      ]}
      allowDuplicate
      list={listCoursesAll}
      create={createCourse}
      update={updateCourse}
      remove={deleteCourse}
      recycleBin={{ trash: trashCourse, restore: restoreCourse }}
    />
  );
}
