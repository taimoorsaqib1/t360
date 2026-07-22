"use client";

import { CrudManager } from "@/components/dashboard/CrudManager";
import {
  listConferencesAll,
  createConference,
  updateConference,
  deleteConference,
  trashConference,
  restoreConference,
} from "@/lib/db";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function DashboardConferencesPage() {
  return (
    <CrudManager
      title="Conferences"
      description="These appear on the Resources → Conferences page, grouped by year and filtered by month."
      titleKey="title"
      groupBy="year"
      subGroupBy="month"
      subGroupOrder={MONTHS}
      filters={[
        { key: "year", label: "Year" },
        { key: "month", label: "Month", order: MONTHS },
      ]}
      subtitle={(c) => [c.month, c.association, [c.location, c.stateCountry].filter(Boolean).join(", ")].filter(Boolean).join("  ·  ")}
      empty={{ year: "2026", month: "March", title: "", association: "", dateFrom: "", dayOfWeek: "", duration: "", location: "", stateCountry: "", link: "" }}
      fields={[
        { key: "title", label: "Conference title", required: true, placeholder: "ATA Annual Conference 2026" },
        { key: "year", label: "Year", type: "combobox", required: true, placeholder: "2026", help: "Pick an existing year or type a new one (e.g. 2027).", options: [
          { value: "2026", label: "2026" },
          { value: "2027", label: "2027" },
        ] },
        { key: "month", label: "Month", type: "select", options: MONTHS.map((m) => ({ value: m, label: m })) },
        { key: "association", label: "Association", placeholder: "ATA" },
        { key: "dateFrom", label: "Date", placeholder: "10/28/2026 to 10/31/2026" },
        { key: "dayOfWeek", label: "Day of the week", placeholder: "Wednesday to Saturday" },
        { key: "duration", label: "Duration", placeholder: "4 Days" },
        { key: "location", label: "Location (city)", placeholder: "Boston" },
        { key: "stateCountry", label: "State / Country", placeholder: "MA" },
        { key: "link", label: "Read-more link (optional)", placeholder: "https://… event page" },
      ]}
      list={listConferencesAll}
      create={createConference}
      update={updateConference}
      remove={deleteConference}
      recycleBin={{ trash: trashConference, restore: restoreConference }}
    />
  );
}
