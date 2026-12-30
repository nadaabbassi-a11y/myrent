"use client";

import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { siteCopy, type SiteLang } from "@/components/marketing/copy";
import { useLanguageContext } from "@/contexts/LanguageContext";

export default function FAQPage() {
  const { language } = useLanguageContext();
  const lang: SiteLang = language === "en" ? "en" : "fr";
  const c = siteCopy[lang];

  return (
    <>
      <Navbar />
      <main className="prose-page min-h-screen bg-[#F7F4EE]">
        <div className="mx-auto max-w-3xl px-6 py-16">
          <Link href="/" className="text-base text-[#64717B]">{lang === "en" ? "Back home" : "Retour à l'accueil"}</Link>
          <h1 className="mt-4 font-editorial text-4xl font-medium leading-tight sm:text-5xl">{c.faqTitle}</h1>
          <div className="mt-10">
            {c.faqs.map((item) => (
              <details key={item.q} className="border-b border-[#E3E8EB] py-5">
                <summary className="cursor-pointer text-lg">{item.q}</summary>
                <p className="mt-3 text-lg leading-relaxed text-[#3d474f]">{item.a}</p>
              </details>
            ))}
          </div>
          <Link href="/contact" className="btn-ink mt-10">
            {lang === "en" ? "Contact us" : "Écrire à l'équipe"}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
