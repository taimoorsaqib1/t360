import React from "react";
import Image from "next/image";
import { CONTACT, LOGO_SRC } from "@/lib/site-data";
import { QuickLink } from "./QuickLink";
import { ContactLink } from "./ContactLink";

const TEL_HREF = `tel:${CONTACT.phoneIntl.replace(/[^+\d]/g, "")}`;
const MAIL_HREF = `mailto:${CONTACT.email}`;
const MAP_HREF = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(CONTACT.address)}`;

/* Footer quick links. href = built page; undefined = placeholder. */
const QUICK_LINKS: { label: string; href?: string }[] = [
  { label: "FAQs", href: "/faqs" },
  { label: "Accountability", href: "/accountability" },
  { label: "Distribution List", href: "/distribution-list" },
  { label: "Job Opportunities", href: "/job-opportunities" },
];

/* Footer — deep blue band wrapping a white rounded card. */
export function Footer() {
  const head: React.CSSProperties = {
    fontFamily: "var(--font-display)",
    fontWeight: 700,
    fontSize: 22,
    color: "var(--gray-900)",
    margin: "0 0 6px",
  };
  const rule: React.CSSProperties = {
    width: 84,
    height: 3,
    background: "var(--t360-blue)",
    borderRadius: 2,
    margin: "0 0 22px",
  };
  const link: React.CSSProperties = {
    fontFamily: "var(--font-body)",
    fontSize: 16,
    color: "var(--gray-700)",
    margin: "0 0 18px",
    display: "flex",
    gap: 8,
  };
  const social: React.CSSProperties = {
    width: 40,
    height: 40,
    borderRadius: "50%",
    background: "var(--t360-blue)",
    color: "#fff",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "background var(--dur-fast), transform var(--dur-fast)",
  };

  const year = new Date().getFullYear();

  return (
    <>
    <footer style={{ background: "var(--t360-blue)", padding: "40px 24px 56px" }}>
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          background: "#fff",
          borderRadius: "var(--radius-2xl)",
          padding: "48px 56px",
          display: "grid",
          gridTemplateColumns: "1.3fr 1fr 1.2fr",
          gap: 40,
        }}
      >
        <div>
          <Image
            src={LOGO_SRC}
            alt="T360nBeyond"
            width={80}
            height={80}
            style={{ marginBottom: 16 }}
          />
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 16,
              color: "var(--gray-700)",
              lineHeight: 1.6,
              maxWidth: 320,
            }}
          >
            A dynamic learning hub, championing the advancement of language
            professionals.
          </p>
          <p
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              color: "var(--gray-600)",
              textTransform: "uppercase",
              letterSpacing: ".06em",
              margin: "22px 0 12px",
            }}
          >
            Follow us on!
          </p>
          <div style={{ display: "flex", gap: 12 }}>
            <a href="#" aria-label="Facebook" className="footer-social" style={social}>
              <i className="fa-brands fa-facebook-f" />
            </a>
            <a href="#" aria-label="LinkedIn" className="footer-social" style={social}>
              <i className="fa-brands fa-linkedin-in" />
            </a>
            <a href="#" aria-label="Instagram" className="footer-social" style={social}>
              <i className="fa-brands fa-instagram" />
            </a>
          </div>
          <style>{`
            .footer-social:hover { background: var(--t360-orange) !important; transform: translateY(-2px); }
          `}</style>
        </div>
        <div>
          <h4 style={head}>Quick Links</h4>
          <div style={rule} />
          {QUICK_LINKS.map((l) => (
            <QuickLink key={l.label} label={l.label} href={l.href} baseStyle={link} />
          ))}
        </div>
        <div>
          <h4 style={head}>Get in touch!</h4>
          <div style={rule} />
          <ContactLink icon="fa-solid fa-phone" href={TEL_HREF} baseStyle={link}>
            {CONTACT.phoneIntl}
          </ContactLink>
          <ContactLink icon="fa-solid fa-envelope" href={MAIL_HREF} baseStyle={link}>
            {CONTACT.email}
          </ContactLink>
          <ContactLink icon="fa-solid fa-location-dot" href={MAP_HREF} external baseStyle={link}>
            {CONTACT.address}
          </ContactLink>
        </div>
      </div>
    </footer>

    {/* Global copyright bar — shows on every public page */}
    <div style={{ background: "var(--wash-gradient)", padding: "30px 24px 32px" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ height: 3, background: "var(--t360-blue)", borderRadius: 2, margin: "0 0 24px" }} />
        <p
          style={{
            textAlign: "center",
            fontFamily: "var(--font-body)",
            fontSize: 16,
            color: "var(--gray-600)",
            margin: 0,
          }}
        >
          Copyright © {year} T360nBeyond All Rights Reserved.
        </p>
      </div>
    </div>
    </>
  );
}
