"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { siteCopy, type SiteLang } from "@/components/marketing/copy";
import { useAuth } from "@/hooks/useAuth";
import { useLanguageContext } from "@/contexts/LanguageContext";
import { monthlyPriceForProperties } from "@/lib/pricing-tiers";

export function MarketingHome() {
  const { language } = useLanguageContext();
  const { user } = useAuth();
  const lang: SiteLang = language === "en" ? "en" : "fr";
  const c = siteCopy[lang];
  const ownerHref = user?.role === "LANDLORD" ? "/landlord" : "/auth/signup?role=LANDLORD";
  const tenantHref = user?.role === "TENANT" ? "/tenant" : "/auth/signup?role=TENANT";
  const fr = lang === "fr";
  const [who, setWho] = useState<"owner" | "tenant">("owner");
  const [properties, setProperties] = useState(6);
  const price = monthlyPriceForProperties(properties);
  const fill = (properties / 100) * 100;
  const fees = c.tiers.slice(3);
  const money = (cents: number) =>
    new Intl.NumberFormat(lang === "fr" ? "fr-CA" : "en-CA", {
      style: "currency",
      currency: "CAD",
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(cents / 100);

  useEffect(() => {
    const sync = () => {
      if (window.location.hash === "#locataire") setWho("tenant");
      if (window.location.hash === "#proprietaire") setWho("owner");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const choose = (next: "owner" | "tenant") => {
    setWho(next);
    history.replaceState(null, "", next === "owner" ? "#proprietaire" : "#locataire");
  };

  return (
    <>
      <Navbar />
      <main className="bg-[#F7F4EE] text-[#17212B]">
        <section className="bg-[#102B36] text-white">
          <div className="mx-auto grid max-w-[1180px] items-end gap-12 px-6 pb-16 pt-16 sm:px-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:px-8 lg:pb-0 lg:pt-20">
            <div className="lg:pb-20">
              <p className="text-base text-[#8dceb0]">{c.quebecBand}</p>
              <h1 className="stage-in mt-5 max-w-[14ch] text-[clamp(2.7rem,4.8vw,4.25rem)] font-medium leading-[1.04] tracking-[-0.035em]">
                {c.heroTitle}
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">{c.problemBody}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href={ownerHref} className="btn-ink">
                  {c.ownersCta}
                </Link>
                <a href="#locataire" className="btn-quiet">
                  {fr ? "Je suis locataire" : "I am a tenant"}
                </a>
              </div>
            </div>
            <figure className="overflow-hidden lg:rounded-t-2xl">
              <img src="/marketing/quebec-building.jpg" alt={c.altQuebec} width={1024} height={681} className="h-[320px] w-full object-cover sm:h-[420px] lg:h-[520px]" />
            </figure>
          </div>
        </section>

        <section id="fonctionnement" className="mx-auto max-w-[1180px] px-6 py-20 sm:px-10 lg:px-8 lg:py-28">
          <h2 className="max-w-[18ch] text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.12] tracking-[-0.03em]">
            {c.productTitle}
          </h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-[#E3E8EB] bg-[#E3E8EB] sm:grid-cols-3">
            {c.notes.map((note) => (
              <article key={note.title} className="bg-[#F7F4EE] p-7">
                <h3 className="text-2xl font-medium">{note.title}</h3>
                <p className="mt-3 text-lg leading-relaxed text-[#3d474f]">{note.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-[#E3E8EB] bg-white">
          <div id="proprietaire" />
          <div id="locataire" />
          <div className="mx-auto max-w-[1180px] px-6 pb-20 pt-16 sm:px-10 lg:px-8 lg:pb-28 lg:pt-20">
            <div className="flex justify-center">
              <div className="inline-flex rounded-[14px] border border-[#E3E8EB] bg-[#F7F4EE] p-1.5" role="tablist" aria-label={fr ? "Choisir un espace" : "Choose a space"}>
                <button type="button" role="tab" aria-selected={who === "owner"} onClick={() => choose("owner")} className={who === "owner" ? "h-12 rounded-[10px] bg-[#102B36] px-6 text-lg font-medium text-white" : "h-12 rounded-[10px] px-6 text-lg font-medium text-[#64717B]"}>
                  {c.previewOwner}
                </button>
                <button type="button" role="tab" aria-selected={who === "tenant"} onClick={() => choose("tenant")} className={who === "tenant" ? "h-12 rounded-[10px] bg-[#102B36] px-6 text-lg font-medium text-white" : "h-12 rounded-[10px] px-6 text-lg font-medium text-[#64717B]"}>
                  {c.previewTenant}
                </button>
              </div>
            </div>
            <div className="mt-12 grid items-start gap-14 lg:grid-cols-2">
              <div>
                <h2 className="max-w-[16ch] text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.12] tracking-[-0.03em]">
                  {who === "owner" ? c.ownersTitle : c.tenantsTitle}
                </h2>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#3d474f]">{who === "owner" ? c.ownersLead : c.tenantsLead}</p>
                <ol className="mt-10">
                  {(who === "owner" ? c.steps : c.tenantSteps).map((step, index) => (
                    <li key={step.title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-4 border-t border-[#E3E8EB] py-5">
                      <span className="text-lg font-medium text-[#087A55]">{index + 1}</span>
                      <div>
                        <h3 className="text-xl font-medium leading-snug">{step.title}</h3>
                        <p className="mt-1 text-lg leading-relaxed text-[#3d474f]">{step.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <Link href={who === "owner" ? ownerHref : tenantHref} className="btn-ink mt-8">
                  {who === "owner" ? c.ownersCta : c.tenantsCta}
                </Link>
              </div>
              <figure className="lg:sticky lg:top-8">
                {who === "owner" ? (
                  <>
                    <div className="overflow-hidden rounded-2xl border border-[#E3E8EB] bg-[#F7F8F7] shadow-[0_24px_60px_-36px_rgba(16,43,54,0.45)]">
                      <img src="/marketing/shots/owner.jpg" alt={c.demoTabs[0]} width={1440} height={900} className="max-h-[640px] w-full object-cover object-top" />
                    </div>
                    <figcaption className="mt-4 text-base leading-relaxed text-[#64717B]">{c.demoLead}</figcaption>
                  </>
                ) : (
                  <div className="overflow-hidden rounded-2xl">
                    <img src="/marketing/unit-interior.png" alt={c.altLiving} width={1024} height={682} className="h-[420px] w-full object-cover lg:h-[560px]" />
                  </div>
                )}
              </figure>
            </div>
          </div>
        </section>

        <section id="tarifs" className="border-t border-[#E3E8EB]">
          <div className="mx-auto max-w-[1180px] px-6 py-20 sm:px-10 lg:px-8 lg:py-28">
            <p className="text-base font-medium text-[#087A55]">{c.navPricing}</p>
            <h2 className="mt-3 max-w-[14ch] text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.12] tracking-[-0.03em]">
              {c.pricingTitle}
            </h2>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#3d474f]">{c.pricingFree}</p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {c.plans.map((plan, index) => {
                const free = index === 0;
                return (
                  <article
                    key={plan.name}
                    className={`flex flex-col rounded-[22px] border p-6 ${
                      free
                        ? "border-[#087A55]/25 bg-[#087A55]/[0.04]"
                        : "border-[#E3E8EB] bg-white"
                    }`}
                  >
                    <p className="text-sm font-medium uppercase tracking-[0.06em] text-[#087A55]">{plan.name}</p>
                    <p className="mt-5 text-[2.35rem] font-medium leading-none tracking-[-0.04em]">{plan.from}</p>
                    <p className="mt-2 text-sm text-[#64717B]">{plan.detail}</p>
                    <p className="mt-5 text-base font-medium text-[#17212B]">{plan.lead}</p>
                  </article>
                );
              })}
            </div>
            <div className="mt-8 overflow-x-auto rounded-[22px] border border-[#E3E8EB] bg-white">
              <table className="w-full min-w-[480px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E3E8EB] bg-[#F7F4EE]/80">
                    <th className="px-5 py-4 text-sm font-medium text-[#64717B]">{c.compareFeature}</th>
                    {c.comparePlans.map((plan) => (
                      <th key={plan.name} className="px-4 py-4 text-center">
                        <span className="block text-sm font-medium text-[#17212B]">{plan.name}</span>
                        <span className="mt-1 block text-xs font-normal text-[#64717B]">{plan.blurb}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {c.compareRows.map((row) => (
                    <tr key={row.label} className="border-b border-[#E3E8EB] last:border-b-0">
                      <td className="px-5 py-3.5 text-[15px] text-[#3d474f]">{row.label}</td>
                      {row.values.map((ok, i) => (
                        <td key={`${row.label}-${i}`} className="px-4 py-3.5 text-center">
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium ${
                              ok ? "bg-[#087A55]/12 text-[#087A55]" : "bg-[#F0EEE9] text-[#9AA3AA]"
                            }`}
                            aria-label={ok ? (fr ? "Inclus" : "Included") : (fr ? "Non inclus" : "Not included")}
                          >
                            {ok ? "✓" : "✕"}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-8 rounded-[28px] bg-[#102B36] px-7 py-8 text-white sm:px-10">
              <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <div>
                  <p className="text-base text-[#8dceb0]">{fr ? "Combien coûte MyRent ?" : "What does MyRent cost?"}</p>
                  <p className="mt-3 text-[clamp(3.2rem,6vw,4.8rem)] font-medium leading-none tracking-[-0.045em]">{money(price.totalCents)}</p>
                  <p className="mt-3 text-lg text-white/70">
                    {properties === 0
                      ? (fr ? "Sans bail actif, c'est complètement gratuit." : "With no active lease, it is completely free.")
                      : <>
                          {money(price.unitCents)} × {properties} {fr ? (properties > 1 ? "baux actifs" : "bail actif") : (properties > 1 ? "active leases" : "active lease")}
                          <span className="text-white/45"> {fr ? "/ mois" : "/ month"}</span>
                        </>}
                  </p>
                </div>
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="property-count" className="text-base text-white/70">{fr ? "Nombre de baux actifs" : "Number of active leases"}</label>
                    <p className="text-4xl font-medium text-[#8dceb0]">{properties}</p>
                  </div>
                  <input
                    id="property-count"
                    type="range"
                    min={0}
                    max={100}
                    value={properties}
                    onChange={(event) => setProperties(Number(event.target.value))}
                    className="price-range mt-4 w-full"
                    style={{ ["--fill" as string]: `${fill}%` }}
                  />
                  <div className="mt-2 flex justify-between text-base text-white/50">
                    <span>0</span>
                    <span>100</span>
                  </div>
                </div>
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {fees.map((fee) => (
                  <div key={fee.name} className="rounded-2xl bg-white/8 px-4 py-4">
                    <p className="text-base text-white/60">{fee.name}</p>
                    <p className="mt-1 text-2xl font-medium">{fee.price}</p>
                  </div>
                ))}
              </div>
            </div>
            <Link href={ownerHref} className="btn-ink mt-8">
              {c.pricingCta}
            </Link>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-[1180px] px-6 py-20 sm:px-10 lg:px-8 lg:py-28">
          <h2 className="max-w-[16ch] text-[clamp(2rem,3.6vw,3rem)] font-medium leading-[1.12] tracking-[-0.03em]">
            {c.faqTitle}
          </h2>
          <div className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {c.faqs.map((item) => (
              <article key={item.q}>
                <h3 className="text-xl font-medium leading-snug">{item.q}</h3>
                <p className="mt-3 text-lg leading-relaxed text-[#3d474f]">{item.a}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-[#102B36] text-white">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-8 px-6 py-24 sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:py-28">
            <div>
              <h2 className="max-w-[12ch] text-[clamp(2.4rem,5vw,4rem)] font-medium leading-[1.05] tracking-[-0.035em]">{c.finalTitle}</h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-white/75">{c.finalSub}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={ownerHref} className="btn-ink">{c.ownersCta}</Link>
              <Link href={tenantHref} className="btn-quiet">{c.tenantsCta}</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
