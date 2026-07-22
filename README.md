# T360nBeyond — Web

A production implementation of the **T360nBeyond** marketing site and design
system, built from the Claude Design handoff bundle in [`../project`](../project).

T360nBeyond is a continuing-education platform for language professionals
(interpreters & translators), delivering industry-recognized training and CEUs
through live and on-demand courses.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **next/font** self-hosting **Montserrat** (display) + **Open Sans** (body)
- Design tokens as plain CSS custom properties (`app/styles/tokens/`)
- **Font Awesome 6** for iconography (via CDN `<link>` in the root layout)

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (all pages prerender to static)
npm run start    # serve the production build
```

## Routes

| Path       | Page      | Notes                                                        |
| ---------- | --------- | ------------------------------------------------------------ |
| `/`        | Home      | Hero, mission + stat, "what makes us different", CTA band    |
| `/about`   | About Us  | Page header, 9-up values grid, founder bio                   |
| `/courses` | Courses   | Catalog header, domain filter chips, live-filtered grid      |

Shared chrome (utility bar, sticky nav, footer) lives in `app/layout.tsx` via
`components/site/SiteChrome`, so it persists across client-side navigations.

The design's nav also lists **Resources**, **Insights**, and **Contact Us**.
Those screens were not part of the handoff, so the items render but are inert
(see `lib/site-data.ts`).

## Project layout

```
app/
  layout.tsx            root layout: fonts, Font Awesome, site chrome, metadata
  page.tsx              Home
  about/page.tsx        About Us
  courses/page.tsx      Courses (client — domain filter state)
  globals.css           imports tokens + base resets
  styles/tokens/        colors.css · typography.css · spacing.css
components/
  core/                 Button · Badge · Tag · Avatar
  forms/                Input · Select
  content/              Card · ValueCard · StatCard · CourseCard
  media/                AssetSlot (marked image placeholders)
  site/                 UtilityBar · NavBar · Portrait · Footer · SiteChrome
  index.ts              public barrel — import from "@/components"
lib/
  site-data.ts          nav, values, course catalog, contact details
  section-styles.ts     shared typographic/layout primitives
public/assets/logos/    t360-logo.png
```

Components are faithful TypeScript ports of the prototype primitives. Each
references the design tokens via CSS custom properties (no CSS-in-JS library).
Interactive primitives (`Button`, `Tag`, `Card`, `CourseCard`, `Input`,
`Select`, `ValueCard`, `NavBar`) are Client Components; static ones
(`Badge`, `StatCard`, `UtilityBar`, `Footer`, `Portrait`, `AssetSlot`) render
on the server.

## Asset slots (real imagery pending)

Per the implementation brief, real photography is represented by **clearly
marked slots** so they're easy to find and swap:

- `components/media/AssetSlot.tsx` — on-brand gradient block with a dashed
  outline and an "Image slot — <label>" caption. Pass a real `src` (URL or
  import) and the marker disappears, the photo fills the frame.
- `components/site/Portrait.tsx` — the brand blue-disc / orange-arc hero device.
  Pass `src` for a real cropped portrait.

Current slots: hero/founder portrait (Home + About), mission "interpreter at
work", "mentorship moment", "cohort/classroom", and the founder portrait.
Course-card covers use an on-brand gradient and accept a real `cover` prop.

### Substitutions to replace with real brand assets

- **Fonts** — Montserrat + Open Sans are best-match substitutes for the site's
  webfonts. Swap by changing the `next/font` imports in `app/layout.tsx` (or use
  `next/font/local` with the real files); the `--font-montserrat` /
  `--font-open-sans` variables feed the `--font-display` / `--font-body` tokens.
- **Icons** — Font Awesome 6 stands in for the site's icon set.
- **Logo** — `public/assets/logos/t360-logo.png` is the real brand emblem from
  the handoff.
