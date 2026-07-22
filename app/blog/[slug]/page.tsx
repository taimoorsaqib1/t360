import { Suspense } from "react";
import { BlogPostView } from "../BlogPostView";

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={null}>
      <BlogPostView slug={slug} />
    </Suspense>
  );
}
