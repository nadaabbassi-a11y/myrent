"use client";

import { useState } from "react";
import { siteCopy, type SiteLang } from "@/components/marketing/copy";

const PHOTO = "/marketing/unit-kitchen.jpg";

export function DemoExplorer({ lang }: { lang: SiteLang }) {
  const c = siteCopy[lang];
  const fr = lang === "fr";
  const [tab, setTab] = useState(0);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-3" role="tablist">
        {c.demoTabs.map((label, index) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={tab === index}
            onClick={() => setTab(index)}
            className={`shrink-0 rounded-[10px] px-3 py-2 text-sm ${tab === index ? "bg-[#087A55] text-white" : "bg-white text-[#17212B] ring-1 ring-[#E3E8EB]"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#E3E8EB] bg-white" role="tabpanel">
        <div className="flex items-center justify-between border-b border-[#E3E8EB] px-4 py-3">
          <p className="text-sm font-medium">{c.demoTabs[tab]}</p>
          <p className="text-xs font-medium text-[#087A55]">{c.demoBadge}</p>
        </div>
        <div className="grid min-h-[280px] md:grid-cols-[180px_1fr]">
          <aside className="hidden bg-[#102B36] p-4 text-sm text-white/70 md:block">
            <p className="font-semibold text-white">MyRent</p>
            <p className="mt-4 text-white">{c.navHome}</p>
            <p className="mt-2">{c.navProperties}</p>
            <p className="mt-2">{c.navTenants}</p>
            <p className="mt-2">{c.navMoney}</p>
            <p className="mt-2">{c.navUpkeep}</p>
          </aside>
          <div className="p-5">
            {tab === 0 && <Dashboard fr={fr} />}
            {tab === 1 && <Unit fr={fr} />}
            {tab === 2 && <FileView fr={fr} />}
            {tab === 3 && <Tenant fr={fr} />}
            {tab === 4 && <Payments fr={fr} />}
            {tab === 5 && <Maintenance fr={fr} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-center justify-between border-b border-[#E3E8EB] py-3 text-sm">
      <span>{left}</span>
      <span className="text-[#64717B]">{right}</span>
    </div>
  );
}

function Dashboard({ fr }: { fr: boolean }) {
  return (
    <div>
      <p className="text-lg font-semibold">{fr ? "Trois logements d'exemple" : "Three example units"}</p>
      <Row left="100 rue Exemple" right={fr ? "Occupé · 1 200 $" : "Occupied · $1,200"} />
      <Row left="25 avenue Modèle" right={fr ? "Dossier en cours" : "File in progress"} />
      <Row left="8 rue Démo" right={fr ? "Libre" : "Vacant"} />
    </div>
  );
}

function Unit({ fr }: { fr: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
      <img src={PHOTO} alt="" className="h-32 w-full rounded-xl object-cover" />
      <div>
        <p className="text-lg font-semibold">100 rue Exemple</p>
        <p className="text-sm text-[#64717B]">{fr ? "Montréal · loyer du bail 1 200 $" : "Montreal · lease rent $1,200"}</p>
        <Row left={fr ? "Locataire exemple" : "Example tenant"} right={fr ? "Invité" : "Invited"} />
      </div>
    </div>
  );
}

function FileView({ fr }: { fr: boolean }) {
  return (
    <div>
      <p className="text-lg font-semibold">{fr ? "Dossier d'exemple" : "Example file"}</p>
      <Row left={fr ? "Identité et revenus" : "Identity and income"} right={fr ? "Reçu" : "Received"} />
      <Row left={fr ? "Références" : "References"} right={fr ? "Reçu" : "Received"} />
      <Row left={fr ? "Formulaire du TAL" : "TAL form"} right={fr ? "À déposer" : "To upload"} />
    </div>
  );
}

function Tenant({ fr }: { fr: boolean }) {
  return (
    <div>
      <p className="text-lg font-semibold">100 rue Exemple</p>
      <p className="mt-1 text-sm text-[#64717B]">{fr ? "Prochain loyer · montant du bail" : "Next rent · lease amount"}</p>
      <p className="mt-3 text-2xl font-semibold">1 200 $</p>
      <p className="mt-2 text-sm text-[#64717B]">{fr ? "Montant exact au propriétaire. Interac ou prélèvement." : "Exact amount to the landlord. Interac or auto-debit."}</p>
    </div>
  );
}

function Payments({ fr }: { fr: boolean }) {
  return (
    <div>
      <p className="text-lg font-semibold">{fr ? "Suivi d'exemple" : "Example tracking"}</p>
      <Row left={fr ? "Mars · 1 200 $" : "March · $1,200"} right={fr ? "Noté reçu" : "Marked received"} />
      <Row left={fr ? "Avril · 1 200 $" : "April · $1,200"} right={fr ? "Envoyé au propriétaire" : "Sent to the landlord"} />
    </div>
  );
}

function Maintenance({ fr }: { fr: boolean }) {
  return (
    <div>
      <p className="text-lg font-semibold">{fr ? "Demande d'exemple" : "Example request"}</p>
      <Row left={fr ? "Robinet de cuisine" : "Kitchen faucet"} right={fr ? "Ouverte" : "Open"} />
    </div>
  );
}
