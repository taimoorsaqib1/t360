"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { UtilityBar } from "./UtilityBar";
import { NavBar } from "./NavBar";
import { Footer } from "./Footer";

/* Routes that render without the marketing chrome (their own layout). */
const BARE_PREFIXES = ["/dashboard", "/login", "/signup"];

/* Shared shell wrapping every marketing page: utility bar + sticky nav, the
   page, then the footer. Lives in the root layout so it persists across
   client-side navigations. The dashboard and auth routes render bare. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const bare = BARE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  if (bare) return <>{children}</>;

  return (
    <>
      <UtilityBar />
      <NavBar />
      <main>{children}</main>
      <Footer />
    </>
  );
}
