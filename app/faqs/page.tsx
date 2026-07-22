import type { Metadata } from "next";
import { FAQS } from "./faqsData";
import { FaqsView } from "./FaqsView";

export const metadata: Metadata = {
  title: "FAQs, T360nBeyond",
  description:
    "Answers to common questions about T360nBeyond courses, CEUs, certifications, refunds, and how our interpreter training works.",
};

export default function FaqsPage() {
  // FAQPage structured data for search engines (rich results).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <FaqsView />
    </>
  );
}
