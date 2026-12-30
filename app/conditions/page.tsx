"use client";

import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { useLanguageContext } from "@/contexts/LanguageContext";

export default function ConditionsPage() {
  const { language } = useLanguageContext();
  const en = language === "en";

  return (
    <>
      <Navbar />
      <main className="prose-page min-h-screen bg-[#F7F4EE]">
        <div className="mx-auto max-w-3xl px-6 py-12">
          <h1 className="text-[28px] font-semibold text-[#17212B]">{en ? "Terms" : "Conditions"}</h1>
          <div className="mt-8 space-y-4 text-[#17212B]">
            <p className="sheet p-6">
              {en
                ? "Creating a MyRent account is free. An active official lease, with the TAL PDF stored, is billed at the price shown on the pricing section."
                : "Créer un compte MyRent est gratuit. Un bail officiel actif, avec le PDF du TAL enregistré, est facturé au tarif indiqué dans la section Tarifs."}
            </p>
            <p className="sheet p-6">
              {en
                ? "Rent is paid to the landlord at the lease amount, by Interac or by automatic bank debit included in the paid plan. MyRent does not keep a cut of the rent."
                : "Le loyer est payé au propriétaire au montant du bail, par Interac ou par prélèvement bancaire automatique inclus dans le forfait. MyRent ne garde aucune part du loyer."}
            </p>
            <p className="sheet p-6">
              <Link href="/confidentialite" className="font-medium text-[#087A55]">
                {en ? "Privacy policy" : "Politique de confidentialité"}
              </Link>
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
