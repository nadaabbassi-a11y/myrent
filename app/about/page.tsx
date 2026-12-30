"use client";

import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { useLanguageContext } from "@/contexts/LanguageContext";

export default function AboutPage() {
  const { language } = useLanguageContext();
  const en = language === "en";

  return (
    <>
      <Navbar />
      <main className="prose-page min-h-screen bg-[#F7F4EE]">
        <div className="mx-auto max-w-3xl px-6 py-12">
          <Link href="/" className="text-sm text-[#64717B]">{en ? "Back home" : "Retour à l'accueil"}</Link>
          <h1 className="mt-3 text-[28px] font-semibold text-[#17212B]">
            {en ? "About MyRent" : "À propos de MyRent"}
          </h1>
          <div className="mt-8 space-y-4">
            <p className="sheet p-6">
              {en
                ? "MyRent is a tenancy workspace for Quebec. A landlord adds a unit, invites a tenant, keeps the TAL lease, and follows rent, maintenance and messages."
                : "MyRent est un espace de location pour le Québec. Un propriétaire ajoute un logement, invite un locataire, conserve le bail du TAL, et suit les loyers, l'entretien et les messages."}
            </p>
            <p className="sheet p-6">
              {en
                ? "Accounts are free. Units, contacts and applications cost nothing until an official lease is in force. Then the monthly price is per active lease: $3 up to 5, $2.75 up to 25, and $2.50 from 26. Automatic rent debit is included. A credit check costs $15. The exact rent goes to the landlord."
                : "Les comptes sont gratuits. Logements, contacts et candidatures ne coûtent rien tant qu’aucun bail officiel n’est en vigueur. Ensuite, le prix mensuel est par bail actif : 3 $ jusqu’à 5, 2,75 $ jusqu’à 25, et 2,50 $ à partir de 26. Le prélèvement automatique est inclus. Une enquête de crédit coûte 15 $. Le montant exact du loyer va au propriétaire."}
            </p>
            <p className="sheet p-6">
              <Link href="/contact" className="font-medium text-[#087A55]">{en ? "Contact the team" : "Écrire à l'équipe"}</Link>
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
