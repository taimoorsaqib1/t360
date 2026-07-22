import type { Metadata } from "next";
import { BlogList } from "./BlogList";

export const metadata: Metadata = {
  title: "Blog, T360nBeyond",
  description:
    "Perspectives, news, and practical guidance for interpreters and translators from the T360nBeyond team.",
};

export default function BlogPage() {
  return <BlogList />;
}
