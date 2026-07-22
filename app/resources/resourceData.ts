/* Content for the resource sections. Associations (accordion of links) and
   Conferences (month-filtered cards) have their own dedicated views;
   Certifications uses the shared card view (<ResourceSectionView />). */

export type ResourceSectionKey = "certifications";

export interface DetailRow {
  label: string;
  value: string;
}
export interface ResourceItem {
  name: string;
  url?: string;
  description: string;
  details: DetailRow[];
}
export interface ResourceGroup {
  groupTitle: string;
  items: ResourceItem[];
}
export interface SectionContent {
  navLabel: string;
  headline: string;
  intro: string;
  groups: ResourceGroup[];
}

/* ── Associations (accordion of grouped links) ─────────────────── */

export interface AssocLink {
  name: string;
  url?: string;
}
export interface AssocGroup {
  title: string;
  items: AssocLink[];
}

export const ASSOCIATIONS_INTRO: string[] = [
  "Our professional associations play a crucial role in advancing standards, advocacy, and community support, particularly in fields like language access, interpreting and translation.",
  "Joining these associations offers networking opportunities, access to industry-specific resources, professional development, and the chance to contribute to the betterment of the profession. They also provide a platform for members to share best practices, receive training and certification, and advocate for policies that improve equity and access.",
  "The value of volunteering within our association goes beyond professional growth, it's about giving back to the community, strengthening advocacy efforts, and shaping the future of the field. Volunteers support mentorship programs, policy initiatives, and educational outreach, ensuring that both professionals and the communities they serve benefit from improved language access and inclusion.",
  "For interpreters and translators, being involved in associations and volunteer efforts isn't just a career move, it's a commitment to equity, inclusion, and justice. Whether through training new interpreters or translators, advocating for better policies, or offering pro bono services to marginalized communities, your contributions help ensure that language is never a barrier to education, healthcare, legal protection, and beyond.",
];

export const ASSOCIATIONS_NOTE =
  "Below is a curated list of these remarkable organizations, each contributing to the growth and success of our shared community. To learn about their missions, upcoming events, and to connect with like-minded professionals, simply click on the association's name.";

export const ASSOCIATION_GROUPS: AssocGroup[] = [
  {
    title: "US Based T&I Associations",
    items: [
      { name: "American Translators Association (ATA)", url: "atanet.org" },
      { name: "National Association of Judiciary Interpreters and Translators (NAJIT)", url: "najit.org" },
      { name: "National Council on Interpreting in Health Care (NCIHC)", url: "ncihc.org" },
      { name: "Certification Commission for Healthcare Interpreters (CCHI)", url: "cchicertification.org" },
      { name: "National Board of Certification for Medical Interpreters (NBCMI)", url: "certifiedmedicalinterpreters.org" },
      { name: "Registry of Interpreters for the Deaf (RID)", url: "rid.org" },
    ],
  },
  {
    title: "International T&I Associations",
    items: [
      { name: "International Medical Interpreters Association (IMIA)", url: "imiaweb.org" },
      { name: "International Association of Conference Interpreters (AIIC)", url: "aiic.org" },
      { name: "International Federation of Translators (FIT)", url: "fit-ift.org" },
      { name: "World Association of Sign Language Interpreters (WASLI)", url: "wasli.org" },
    ],
  },
  {
    title: "T&I Related Organizations",
    items: [
      { name: "American Alliance of Professional Translators and Interpreters (AAPTI)" },
      { name: "CoPTIC" },
      { name: "Critical Link International", url: "criticallink.org" },
      { name: "DiversityRx", url: "diversityrx.org" },
      { name: "HealthReach" },
    ],
  },
];

/* ── Conferences (month-filtered schedule) ─────────────────────── */

export interface Conference {
  month: string; // calendar month name, used for the filter tabs
  title: string;
  association: string;
  dateFrom: string;
  dayOfWeek: string;
  duration: string;
  location: string;
  stateCountry: string;
}

export const CONFERENCES_INTRO: string[] = [
  "Stay ahead of the curve with this year's must-attend conferences in language access, interpretation, and education. These events bring together experts, innovators, and advocates to explore the latest trends, breakthroughs, and best practices in the field.",
  "Conferences provide a unique platform to engage with leading presenters, exhibitors, and fellow professionals while expanding your knowledge through specialized courses, panel discussions, and hands-on workshops. Whether you're looking to discover new strategies, spark meaningful conversations, or compare best practices, these events offer an invaluable opportunity to learn, network, and grow. Mark your calendar and get ready to be inspired!",
];

export const CONFERENCE_YEAR = "2026";

export const CONFERENCES_SCHEDULE: Conference[] = [
  {
    month: "March",
    title: "CHIA Annual Conference 2026",
    association: "CHIA",
    dateFrom: "03/06/2026 to 03/07/2026",
    dayOfWeek: "Friday to Saturday",
    duration: "2 Days",
    location: "San Francisco",
    stateCountry: "CA",
  },
  {
    month: "March",
    title: "Vamos Juntos 2026",
    association: "Juntos",
    dateFrom: "03/13/2026 to 03/14/2026",
    dayOfWeek: "Friday",
    duration: "2 Days",
    location: "Buenos Aires",
    stateCountry: "Argentina",
  },
  {
    month: "March",
    title: "Riverside County Office of Education",
    association: "RCOE",
    dateFrom: "03/13/2026",
    dayOfWeek: "Friday",
    duration: "1 Day",
    location: "Riverside",
    stateCountry: "CA",
  },
  {
    month: "April",
    title: "ATISA Biennial Conference 2026",
    association: "ATISA",
    dateFrom: "04/16/2026 to 04/18/2026",
    dayOfWeek: "Thursday to Saturday",
    duration: "3 Days",
    location: "Chicago",
    stateCountry: "IL",
  },
  {
    month: "May",
    title: "NAJIT Annual Conference 2026",
    association: "NAJIT",
    dateFrom: "05/15/2026 to 05/17/2026",
    dayOfWeek: "Friday to Sunday",
    duration: "3 Days",
    location: "Phoenix",
    stateCountry: "AZ",
  },
  {
    month: "June",
    title: "NCIHC Annual Conference 2026",
    association: "NCIHC",
    dateFrom: "06/05/2026 to 06/06/2026",
    dayOfWeek: "Friday to Saturday",
    duration: "2 Days",
    location: "Chicago",
    stateCountry: "IL",
  },
  {
    month: "September",
    title: "CATI Annual Conference 2026",
    association: "CATI",
    dateFrom: "09/19/2026",
    dayOfWeek: "Saturday",
    duration: "1 Day",
    location: "Charlotte",
    stateCountry: "NC",
  },
  {
    month: "October",
    title: "ATA Annual Conference 2026",
    association: "ATA",
    dateFrom: "10/28/2026 to 10/31/2026",
    dayOfWeek: "Wednesday to Saturday",
    duration: "4 Days",
    location: "Boston",
    stateCountry: "MA",
  },
];

/* ── Certifications ────────────────────────────────────────────── */

const CERTIFICATIONS: ResourceGroup[] = [
  {
    groupTitle: "Medical / Healthcare Interpreting",
    items: [
      {
        name: "CoreCHI™ (CCHI)",
        description:
          "Entry-level, knowledge-based certification for healthcare interpreters. Validates foundational competency, an ideal starting point for professionals entering or formalizing their practice in medical settings.",
        details: [
          { label: "Format", value: "Computer-based written exam" },
          { label: "CEU renewal", value: "32 CEUs per 4-year cycle" },
          { label: "Languages", value: "Available for all language pairs" },
        ],
      },
      {
        name: "CHI™ (CCHI)",
        description:
          "Advanced performance-based certification for healthcare interpreters. Assesses both knowledge and oral interpreting skills, the highest standard of credentialing offered by CCHI.",
        details: [
          { label: "Format", value: "Written exam + oral performance exam" },
          { label: "CEU renewal", value: "32 CEUs per 4-year cycle" },
          { label: "Languages", value: "Spanish, Arabic, Mandarin, Cantonese" },
        ],
      },
      {
        name: "CMI (National Board of Certification for Medical Interpreters)",
        description:
          "Nationally recognized certification validating the knowledge and skills required for professional medical interpreting. Widely recognized by healthcare institutions and language access programs across the United States.",
        details: [
          { label: "Format", value: "Written exam + oral performance exam" },
          { label: "CEU renewal", value: "20 CEUs per 5-year cycle" },
        ],
      },
    ],
  },
  {
    groupTitle: "Legal / Court Interpreting",
    items: [
      {
        name: "Federal Court Interpreter Certification (Administrative Office of the U.S. Courts)",
        description:
          "The certification required to work as a certified interpreter in federal courts. This highly rigorous credential is considered the gold standard for legal interpreting in the United States.",
        details: [
          { label: "Format", value: "Written exam + oral performance exam (consecutive, simultaneous, sight translation)" },
          { label: "Languages", value: "Spanish, Navajo, and Haitian Creole" },
        ],
      },
      {
        name: "State Court Interpreter Certification",
        description:
          "Most states maintain their own court interpreter certification programs for proceedings at the state level. Requirements, exam formats, and renewal obligations vary significantly by state.",
        details: [],
      },
    ],
  },
  {
    groupTitle: "Sign Language Interpreting",
    items: [
      {
        name: "NIC, National Interpreter Certification (RID)",
        description:
          "The primary national credential for sign language interpreters. Validates knowledge and interpreting skill across a range of settings and is widely recognized by employers and contracting agencies nationwide.",
        details: [
          { label: "Format", value: "Knowledge exam + performance exam" },
          { label: "CEU renewal", value: "8.0 CEUs per 5-year cycle" },
          { label: "Levels", value: "NIC, NIC Advanced, NIC Master" },
        ],
      },
    ],
  },
];

export const RESOURCE_SECTIONS: Record<ResourceSectionKey, SectionContent> = {
  certifications: {
    navLabel: "Certifications",
    headline: "Your Credentials Are the Foundation of Your Professional Credibility.",
    intro:
      "In the interpreting profession, certification is more than a requirement. It is a statement of your commitment to excellence, your mastery of professional standards, and your dedication to the communities and individuals who depend on your skills.",
    groups: CERTIFICATIONS,
  },
};

/* Quick-reference table shown only on the Certifications page. */
export const CEU_TABLE: string[][] = [
  ["CoreCHI™", "CCHI", "32 CEUs", "4 years"],
  ["CHI™", "CCHI", "32 CEUs", "4 years"],
  ["CMI", "NBCMI", "20 CEUs", "5 years"],
  ["NIC", "RID", "8.0 CEUs", "5 years"],
  ["Federal Court", "AOUSC", "Varies", "Varies"],
  ["State Court", "State Bodies", "Varies by state", "Varies by state"],
];
