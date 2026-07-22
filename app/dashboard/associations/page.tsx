"use client";

import { CrudManager } from "@/components/dashboard/CrudManager";
import {
  listAssociationsAll,
  createAssociation,
  updateAssociation,
  deleteAssociation,
  trashAssociation,
  restoreAssociation,
} from "@/lib/db";

export default function DashboardAssociationsPage() {
  return (
    <CrudManager
      title="T&I Associations"
      description="These show up in the accordion on the Resources → Associations page. Each name links to the website you set."
      titleKey="name"
      groupBy="group"
      subtitle={(a) => a.url || "No link set"}
      empty={{ name: "", url: "", group: "US Based T&I Associations" }}
      fields={[
        { key: "name", label: "Name (link text)", required: true, placeholder: "American Translators Association (ATA)" },
        { key: "url", label: "Website URL", placeholder: "atanet.org" },
        { key: "group", label: "Group", type: "combobox", required: true,
          help: "Pick an existing group or type a new one to create it.",
          placeholder: "Start typing or choose a group…",
          options: [
            { value: "US Based T&I Associations", label: "US Based T&I Associations" },
            { value: "International T&I Associations", label: "International T&I Associations" },
            { value: "T&I Related Organizations", label: "T&I Related Organizations" },
          ] },
      ]}
      list={listAssociationsAll}
      create={createAssociation}
      update={updateAssociation}
      remove={deleteAssociation}
      recycleBin={{ trash: trashAssociation, restore: restoreAssociation }}
    />
  );
}
