import type { Metadata } from "next";
import { Montserrat, Open_Sans } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/site/SiteChrome";
import { AuthProvider } from "@/lib/auth-context";

/* Display / headings. Substitute for the site's bold geometric headers.
   Exposed as --font-montserrat, consumed by the --font-display token. */
const montserrat = Montserrat({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-montserrat",
  display: "swap",
});

/* Body / UI. Humanist, highly legible. Exposed as --font-open-sans,
   consumed by the --font-body token. */
const openSans = Open_Sans({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "T360nBeyond, Your Lifelong Language Learning Partner",
  description:
    "Industry-recognized training and Continuing Education Units (CEUs) for interpreters and translators, through live sessions and on-demand courses.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${montserrat.variable} ${openSans.variable}`}>
      <head>
        {/* Icon system — Font Awesome 6 (substitute for the site's icon set). */}
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
        />
      </head>
      {/* suppressHydrationWarning: some browser extensions (e.g. ColorZilla,
          which adds cz-shortcut-listen) inject attributes onto <body> before
          React hydrates. This ignores those extension-only attribute diffs. */}
      <body suppressHydrationWarning>
        <AuthProvider>
          <SiteChrome>{children}</SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
