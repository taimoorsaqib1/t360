import { redirect } from "next/navigation";

// The old "Distribution List" section now lives inside Contacts as a permanent
// "Distribution List" contact list. Redirect any old links there.
export default function DashboardSubscribersPage() {
  redirect("/dashboard/contacts");
}
