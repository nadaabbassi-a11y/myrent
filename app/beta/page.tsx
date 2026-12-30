"use client";

import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { useLanguageContext } from "@/contexts/LanguageContext";
import { ArrowRight, Mail, CheckCircle } from "lucide-react";

const OFFER_KEYS = ["offer1", "offer2", "offer3", "offer4"] as const;
const PROFILE_KEYS = ["profile1", "profile2", "profile3"] as const;
const INCLUDE_KEYS = [
  "includesSyndication",
  "includesApplications",
  "includesLease",
  "includesRent",
] as const;

export default function BetaPage() {
  const { t } = useLanguageContext();
  const founderEmail = "nadaabbassi.0012@gmail.com";
  const mailto = `mailto:${founderEmail}?subject=${encodeURIComponent(t("beta.emailSubject"))}`;

  return (
    <>
      <Navbar />
      <main className="prose-page min-h-screen bg-[#F7F4EE]">
        <div className="mx-auto max-w-3xl px-6 pt-12 pb-4">
          <p className="text-sm text-[#64717B]">{t("beta.badge")} · {t("beta.spotsLeft")}</p>
          <h1 className="mt-2 text-[28px] font-semibold text-[#17212B]">{t("beta.title")}</h1>
          <p className="mt-3 max-w-2xl text-[#64717B]">{t("beta.subtitle")}</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Link href="/auth/signup?role=LANDLORD" className="btn-ink gap-2">
              {t("beta.ctaSignup")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={mailto} className="btn-line gap-2">
              <Mail className="h-4 w-4" />
              {t("beta.ctaEmail")}
            </a>
          </div>
        </div>

        <section className="py-16 md:py-20 bg-stone-50">
          <div className="container mx-auto px-6 max-w-5xl grid md:grid-cols-2 gap-12">
            <div>
              <h2 className="text-xl font-medium text-neutral-900 mb-5">{t("beta.offerTitle")}</h2>
              <ul className="space-y-3">
                {OFFER_KEYS.map((key) => (
                  <li key={key} className="flex gap-2.5 text-neutral-600 text-sm">
                    <CheckCircle className="h-4 w-4 text-neutral-800 flex-shrink-0 mt-0.5" />
                    {t(`beta.${key}`)}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-xl font-medium text-neutral-900 mb-5">{t("beta.profileTitle")}</h2>
              <ul className="space-y-3">
                {PROFILE_KEYS.map((key) => (
                  <li key={key} className="flex gap-2.5 text-neutral-600 text-sm">
                    <CheckCircle className="h-4 w-4 text-neutral-400 flex-shrink-0 mt-0.5" />
                    {t(`beta.${key}`)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="py-14 border-t border-neutral-100">
          <div className="container mx-auto px-6 max-w-4xl">
            <h2 className="text-lg font-medium text-neutral-900 mb-6 text-center">
              {t("beta.includesTitle")}
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {INCLUDE_KEYS.map((key) => (
                <div
                  key={key}
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-600"
                >
                  {t(`beta.${key}`)}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-14 text-center border-t border-neutral-100">
          <Link
            href="/auth/signup?role=LANDLORD"
            className="btn-ink gap-2"
          >
            {t("beta.ctaSignup")}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="mt-4 text-sm text-neutral-400">{founderEmail}</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
