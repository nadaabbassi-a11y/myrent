import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/marketing/site-footer";

const SECTIONS = [
  {
    title: "Ce qui est gardé",
    text: "Le compte contient le nom, le courriel et un mot de passe chiffré, ou l’identifiant Google si la personne se connecte avec Google. Le dossier de location contient le prénom, le nom, la date de naissance, le téléphone, le courriel, l’adresse au Canada s’il y en a une, les revenus ou les garants (nom, emploi, lien, téléphone, revenu annuel), les occupants, les références et les documents déposés. Le numéro d’assurance sociale est facultatif. Les messages, les visites, les paiements et le bail liés à une candidature sont aussi conservés.",
  },
  {
    title: "Qui le voit",
    text: "Le locataire voit son dossier. Un propriétaire le voit seulement s’il a invité le locataire, si le locataire a postulé à son logement, ou s’il a ouvert le lien que le locataire lui a envoyé. Le numéro d’assurance sociale n’est pas dans ce lien. MyRent le voit pour faire fonctionner le service. L’adresse d’une invitation passe par Brevo, le service qui envoie les courriels. Aucun bureau de crédit ne reçoit ces renseignements tant qu’une enquête n’est pas lancée avec le consentement du locataire.",
  },
  {
    title: "Combien de temps",
    text: "Le compte et le dossier restent tant que le compte existe. Les supprimer dans Réglages efface le compte et les candidatures qui y sont rattachées. Le consentement à une enquête de crédit vaut 14 jours. Si un bail est signé, le consentement permettant de recouvrer des arriérés de loyer reste valide trois ans après la fin de ce bail.",
  },
  {
    title: "Écrire ou faire effacer",
    text: "Une demande d’accès, de correction ou d’effacement se fait à abbssnada@gmail.com, ou depuis Réglages pour supprimer le compte.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="prose-page min-h-screen bg-[#F7F4EE]">
        <div className="container mx-auto px-6 py-12 max-w-3xl">
          <p className="text-sm text-[#64717B]">6 novembre 2026</p>
          <h1 className="mt-3 text-[28px] font-semibold text-[#17212B]">
            Confidentialité
          </h1>
          <p className="mt-4 text-lg text-neutral-600 font-light">
            MyRent est un service de dossier de location au Québec, opéré par Nada Abbassi.
          </p>
          <div className="mt-10 space-y-6">
            {SECTIONS.map((section) => (
              <section key={section.title} className="sheet p-6 space-y-2">
                <h2 className="text-xl font-medium text-neutral-900">{section.title}</h2>
                <p className="text-sm text-neutral-600 font-light leading-relaxed">{section.text}</p>
              </section>
            ))}
          </div>
          <p className="mt-8 text-sm text-neutral-500 font-light">
            <Link href="/contact" className="underline underline-offset-4 text-neutral-900">
              Contact
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
