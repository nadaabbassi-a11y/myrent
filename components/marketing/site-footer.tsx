"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";
import { siteCopy, type SiteLang } from "@/components/marketing/copy";
import { useLanguageContext } from "@/contexts/LanguageContext";

export function SiteFooter() {
  const { language } = useLanguageContext();
  const c = siteCopy[language === "en" ? "en" : "fr"] as (typeof siteCopy)[SiteLang];
  const year = new Date().getFullYear();

  const columns = [
    [c.footerAbout, "/about"],
    [c.navFeatures, "/#fonctionnement"],
    [c.footerOwner, "/#proprietaire"],
    [c.footerTenant, "/#locataire"],
    [c.footerPricing, "/#tarifs"],
    [c.navFaq, "/#faq"],
    [c.footerContact, "/contact"],
    [c.footerHelp, "/faq"],
    [c.footerPrivacy, "/confidentialite"],
    [c.footerTerms, "/conditions"],
  ] as const;

  return (
    <footer className="bg-[#17212B] text-white">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <Logo size="sm" className="text-white" />
        <p className="mt-3 max-w-sm text-sm text-white/70">{c.footerPlace}</p>
        <div className="mt-8 grid grid-cols-2 gap-3 text-sm text-white/70 sm:grid-cols-3">
          {columns.map(([label, href]) => (
            <Link key={href} href={href} className="hover:text-white">{label}</Link>
          ))}
        </div>
        <p className="mt-10 text-xs text-white/50">© {year} MyRent.</p>
      </div>
    </footer>
  );
}
