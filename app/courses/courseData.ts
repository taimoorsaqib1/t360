/* Content for the two course formats, each rendered on its own page
   (/courses/live and /courses/on-demand) by <CourseFormatView />. */

export type CourseFormatKey = "live" | "ondemand";

export interface Category {
  icon: string;
  title: string;
  copy: string;
}
export interface Step {
  title: string;
  copy: string;
}
/* A single course/session shown as a card in the catalog grid. */
export interface CatalogCourse {
  name: string; // short title shown large on the cover, e.g. "Sight Component"
  tag?: string; // cover subtitle, e.g. "Language Neutral"
  title: string; // full title shown under the cover
  meta: string; // line under the title (session date, or self-paced note)
  badge?: string; // small chip on the cover (date, "Bundle", CEUs…)
  instructor?: string; // shown with an avatar on the cover
  image?: string; // banner image URL (from the dashboard); replaces the gradient cover
  highlight?: boolean; // emphasized styling (e.g. the bundle card)
  link?: string; // external URL the card opens (from the dashboard)
  eventSlug?: string; // when set, Register opens this event's landing page (internal)
}
export interface FormatContent {
  introHeadline: string;
  introCopy: string;
  catalogHeadline: string;
  catalog: CatalogCourse[];
  whyHeadline: string;
  bullets: string[];
  categoriesHeadline: string;
  categories: Category[];
  stepsHeadline: string;
  steps: Step[];
}

export const COURSE_FORMATS: Record<CourseFormatKey, FormatContent> = {
  live: {
    introHeadline: "Real-Time Learning With Instructors Who Know Your World.",
    introCopy:
      "Our live sessions are designed for interpreters who want more than content delivery, they want meaningful engagement. Work through complex, real-world scenarios alongside expert instructors who have navigated the same professional challenges you face. Leave each session with practical skills, renewed confidence, and CEUs you can submit with certainty.",
    catalogHeadline: "Upcoming Live Sessions",
    catalog: [
      {
        name: "Sight Component",
        tag: "Language Neutral",
        title: "Sight Component for Legal Certification Exam Prep",
        meta: "Virtual Session, Thu, Aug 18th, 2026",
        badge: "Aug 18",
        instructor: "Carola Lehmacher",
      },
      {
        name: "Simultaneous Component",
        tag: "Language Neutral",
        title: "Simultaneous Component for Legal Certification Exam Prep",
        meta: "Virtual Session, Thu, Aug 20th, 2026",
        badge: "Aug 20",
        instructor: "Carola Lehmacher",
      },
      {
        name: "Consecutive Component",
        tag: "Language Neutral",
        title: "Consecutive Component for Legal Certification Exam Prep",
        meta: "Virtual Session, Tue, Aug 25th, 2026",
        badge: "Aug 25",
        instructor: "Carola Lehmacher",
      },
      {
        name: "Note-Taking Component",
        tag: "Language Neutral",
        title: "Note-Taking Component for Legal Certification Exam Prep",
        meta: "Virtual Session, Thu, Aug 27th, 2026",
        badge: "Aug 27",
        instructor: "Carola Lehmacher",
      },
      {
        name: "Legal Certification Exam Prep",
        tag: "Full Bundle · Save 25%",
        title: "Legal Certification Exam Prep | Bundle Registration",
        meta: "Virtual Sessions, Aug 18th through 27th, 2026",
        badge: "Bundle",
        instructor: "Carola Lehmacher",
        highlight: true,
      },
    ],
    whyHeadline: "What Makes Our Live Sessions Different",
    bullets: [
      "Expert instructors with real-world experience, not just academic knowledge, but practical mastery of medical, legal, and community interpreting",
      "Interactive scenarios that reflect the actual complexity of your assignments",
      "Peer connection with fellow professionals who understand the demands of your field",
      "Direct feedback from instructors who help you refine your skills in real time",
      "Industry-recognized CEUs, fully documented and ready for submission upon completion",
    ],
    categoriesHeadline: "Find the Training That Fits Your Focus",
    categories: [
      {
        icon: "fa-solid fa-stethoscope",
        title: "Medical Interpreting",
        copy: "Deepen your command of clinical terminology, patient communication strategies, and the ethical responsibilities of interpreting in healthcare settings.",
      },
      {
        icon: "fa-solid fa-scale-balanced",
        title: "Legal Interpreting",
        copy: "Strengthen your expertise in courtroom language, deposition procedures, legal ethics, and the professional standards that govern your role.",
      },
      {
        icon: "fa-solid fa-people-group",
        title: "Community Interpreting",
        copy: "Build the skills and cultural competency needed to serve your community with accuracy, advocacy, and professionalism in social service settings.",
      },
      {
        icon: "fa-solid fa-bolt",
        title: "Specialty Workshops",
        copy: "Focused, intensive sessions targeting specific skills, emerging trends, or advanced challenges in the interpreting profession.",
      },
    ],
    stepsHeadline: "Your Path From Enrollment to CEU Completion",
    steps: [
      { title: "Choose Your Course", copy: "Browse upcoming live sessions by domain, date, or CEU value." },
      { title: "Enroll With Confidence", copy: "Secure your spot in minutes. Confirmation with everything you need." },
      { title: "Join From Anywhere", copy: "Log in from any device with an internet connection." },
      { title: "Earn & Submit Your CEUs", copy: "Receive your certificate with full CEU documentation." },
    ],
  },
  ondemand: {
    introHeadline: "Expert-Led Training. On Your Schedule, At Your Pace.",
    introCopy:
      "Your professional life doesn't follow a fixed timetable, and your continuing education shouldn't have to either. Our on-demand library gives you access to the same quality instruction as our live sessions, available whenever you're ready to learn. Whether you have 30 minutes between assignments or a full afternoon to dedicate to development, your growth never has to wait.",
    catalogHeadline: "Browse the On-Demand Library",
    catalog: [
      {
        name: "Medical Ethics & Standards",
        tag: "Medical",
        title: "Medical Interpreting, Ethics & Standards",
        meta: "Self-paced · 4h · 3 CEUs",
        badge: "3 CEUs",
      },
      {
        name: "Legal Terminology",
        tag: "Legal",
        title: "Legal Terminology for Court Interpreters",
        meta: "Self-paced · 3h · 2 CEUs",
        badge: "2 CEUs",
      },
      {
        name: "Note-Taking Mastery",
        tag: "Skills",
        title: "Consecutive Note-Taking Mastery",
        meta: "Self-paced · 3h · 2 CEUs",
        badge: "2 CEUs",
      },
      {
        name: "Educational Settings",
        tag: "Education",
        title: "Educational Settings & IEP Meetings",
        meta: "Self-paced · 2h · 1.5 CEUs",
        badge: "1.5 CEUs",
      },
      {
        name: "Trauma-Informed Interpreting",
        tag: "Community",
        title: "Trauma-Informed Community Interpreting",
        meta: "Self-paced · 2.5h · 2 CEUs",
        badge: "2 CEUs",
      },
      {
        name: "CEU Value Bundle",
        tag: "Bundle · Save 20%",
        title: "Essential CEU Bundle for Certification Renewal",
        meta: "Self-paced · 6 courses · 12 CEUs",
        badge: "Bundle",
        highlight: true,
      },
    ],
    whyHeadline: "Learning That Adapts to Your Life",
    bullets: [
      "Available anytime, on any device, desktop, tablet, or mobile",
      "Self-paced modules that respect your time without sacrificing depth or rigor",
      "The same expert instruction that defines our live sessions, delivered on your terms",
      "Instant access from the moment you enroll",
      "Automatic CEU documentation generated upon successful course completion",
    ],
    categoriesHeadline: "Explore the Library",
    categories: [
      {
        icon: "fa-solid fa-stethoscope",
        title: "Medical Interpreting",
        copy: "Comprehensive modules covering clinical terminology, patient scenario practice, healthcare ethics, and communication strategies for complex medical settings.",
      },
      {
        icon: "fa-solid fa-scale-balanced",
        title: "Legal Interpreting",
        copy: "Self-paced courses on courtroom language, deposition skills, legal ethics, and the professional standards that define excellence in legal interpreting.",
      },
      {
        icon: "fa-solid fa-people-group",
        title: "Community Interpreting",
        copy: "Practical, in-depth modules on social service settings, culturally competent communication, and the advocacy role of the community interpreter.",
      },
      {
        icon: "fa-solid fa-box-open",
        title: "CEU Bundles",
        copy: "Strategically curated course bundles that help you fulfill your requirements and build genuine expertise, at a value that makes continued learning accessible.",
      },
    ],
    stepsHeadline: "Simple From Start to Certificate",
    steps: [
      { title: "Browse & Enroll", copy: "Find the course that aligns with your goals and enroll instantly." },
      { title: "Learn On Your Terms", copy: "Access from any device. Your progress is always saved." },
      { title: "Complete & Earn", copy: "Finish modules and assessment. Certificate generated automatically." },
      { title: "Apply & Keep Growing", copy: "Submit CEUs and return to keep building expertise." },
    ],
  },
};
