/* FAQ content for /faqs. Used both for the on-page accordion and the
   FAQPage JSON-LD structured data. Replace/expand freely. */

export interface Faq {
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  {
    q: "How do I know which courses qualify for my specific certification renewal?",
    a: "CEU eligibility varies by certifying body. We recommend checking directly with your certification organization, CCHI, NBCMI, RID, or your state court, for the most current requirements. Our team is also happy to help you match T360nBeyond courses to your specific renewal needs. Just reach out and we will walk you through it.",
  },
  {
    q: "Are your courses available to interpreters outside of Colorado?",
    a: "Absolutely. T360nBeyond courses are fully online. Both our live sessions and on-demand library are accessible to language professionals anywhere in the United States and beyond. All you need is a reliable internet connection.",
  },
  {
    q: "How quickly will I receive my CEU certificate after completing a course?",
    a: "For on-demand courses, your certificate of completion is generated automatically upon successful course completion. For live sessions, certificates are issued within one to two business days following the session.",
  },
  {
    q: "What is your refund policy?",
    a: "We want you to feel confident in every investment you make with T360nBeyond. If you are not satisfied with a course, please contact our team within the applicable satisfaction period and we will work with you to make it right. Full refund policy details are available at checkout and on our website.",
  },
  {
    q: "Why isn't being bilingual enough to work as an interpreter?",
    a: "Being bilingual is a crucial first step, but professional training in translation or interpreting is what truly sets you apart in the industry. Understanding cultural nuances, industry jargon, and mastering the art of conveying meaning across languages are skills that training provides.",
  },
  {
    q: "Which certification should I pursue?",
    a: "It depends on your domain and where you work. Healthcare interpreters typically pursue CoreCHI or CHI (CCHI) or CMI (NBCMI); court interpreters pursue federal or state court certification; sign language interpreters pursue the NIC (RID). See our Resources page for formats and CEU renewal requirements side by side.",
  },
  {
    q: "I'm interested in partnering with T360nBeyond. Who should I contact?",
    a: "We welcome partnership and collaboration inquiries from professional associations, language access programs, healthcare systems, and interpreter training institutions. Please use our contact form and select Partnership & Collaboration as your subject, and our team will be in touch promptly.",
  },
  {
    q: "Can I suggest a topic for the podcast or submit an article for Insights?",
    a: "We love hearing from the community. Use our contact form and select Podcast & Insights as your subject, or visit our Insights page for submission guidelines.",
  },
  {
    q: "I'm not sure which course is right for me. Can someone help?",
    a: "That is exactly what we are here for. Send us a message with a little background on your specialization, your current certifications, and your professional goals, and our team will help you find the right path forward.",
  },
];
