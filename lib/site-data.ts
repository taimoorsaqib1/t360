/* Shared content for the T360nBeyond marketing site. */

export interface NavSubItem {
  label: string;
  href: string;
}

export interface NavItem {
  label: string;
  href?: string; // undefined = present in the design but not yet built
  caret?: boolean;
  submenu?: NavSubItem[];
}

/* Top-level navigation. Home / Courses / About Us are implemented; the
   remaining items appear in the design but are not yet built out. */
export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Courses",
    href: "/courses",
    caret: true,
    submenu: [
      { label: "Live Courses", href: "/courses/live" },
      { label: "On Demand", href: "/courses/on-demand" },
    ],
  },
  { label: "About Us", href: "/about" },
  {
    label: "Resources",
    href: "/resources",
    caret: true,
    submenu: [
      { label: "T&I Associations", href: "/resources/associations" },
      { label: "Conferences", href: "/resources/conferences" },
      { label: "Certifications", href: "/resources/certifications" },
    ],
  },
  { label: "Insights", href: "/insights" },
  { label: "Blog", href: "/blog" },
  { label: "Contact Us", href: "/contact" },
];

export interface Value {
  title: string;
  description: string;
}

export const VALUES: Value[] = [
  { title: "Integrity", description: "Transparency, honesty, and ethics underline all we do." },
  { title: "Continuous Learning", description: "As practicing professionals, we champion the dynamic, ever-evolving nature of learning." },
  { title: "Quality", description: "Our success is gauged by the performance and professionalism of our learners and trainers." },
  { title: "Inclusivity", description: "We celebrate the incredible diversity in language and culture, fostering an environment where all can thrive." },
  { title: "Empowerment", description: "We equip language professionals with the tools and support needed for success." },
  { title: "Collaboration", description: "By fostering collaboration, we ensure the growth of our profession and the communities we serve." },
  { title: "Accountability", description: "We view mistakes as growth opportunities, holding ourselves accountable." },
  { title: "Adaptability", description: "We are eager changemakers, embracing the inevitability of change." },
  { title: "Professionalism", description: "We uphold the highest standards of professionalism in our work and interactions." },
];

export type CourseDomain =
  | "Medical"
  | "Legal"
  | "Community"
  | "Education"
  | "Business";

export interface Course {
  title: string;
  domain: CourseDomain;
  format: "Live" | "On-demand";
  ceus: number;
  duration: string;
  price: string;
}

export const COURSE_DOMAINS = [
  "All Courses",
  "Medical",
  "Legal",
  "Community",
  "Education",
  "Business",
] as const;

export const COURSES: Course[] = [
  { title: "Medical Interpreting, Ethics & Standards", domain: "Medical", format: "Live", ceus: 3, duration: "4h", price: "$129" },
  { title: "Legal Terminology for Court Interpreters", domain: "Legal", format: "On-demand", ceus: 2, duration: "3h", price: "$89" },
  { title: "Trauma-Informed Community Interpreting", domain: "Community", format: "Live", ceus: 2, duration: "2.5h", price: "$79" },
  { title: "Educational Settings & IEP Meetings", domain: "Education", format: "On-demand", ceus: 1.5, duration: "2h", price: "$59" },
  { title: "Consecutive Note-Taking Mastery", domain: "Medical", format: "On-demand", ceus: 2, duration: "3h", price: "$95" },
  { title: "Business & Conference Interpreting", domain: "Business", format: "Live", ceus: 3, duration: "4h", price: "$139" },
];

export const CONTACT = {
  phone: "(720) 291-6819",
  phoneIntl: "+1 720-291-6819",
  email: "info@t360nbeyond.com",
  hours: "Mon to Fri, 9:00 AM to 5:00 PM MT",
  address: "1355 S Colorado Boulevard, Suite C-901, Denver, CO 80222",
  website: "t360nbeyond.com",
};

export const LOGO_SRC = "/assets/logos/t360-logo.png";
