import { redirect } from "next/navigation";

/* /courses has no content of its own — the catalog is split into
   /courses/live and /courses/on-demand. Default visitors to Live. */
export default function CoursesPage() {
  redirect("/courses/live");
}
