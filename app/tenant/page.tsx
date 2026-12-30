"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { OfficialLeaseNotice } from "@/components/official-lease";
import { ServiceRequests } from "@/components/service-requests";

function currentRent(payments: { type: string; status: string; dueDate?: string | null }[]) {
  const now = new Date();
  return payments.find((payment) => {
    if (payment.type !== "rent" || !payment.dueDate) return false;
    const due = new Date(payment.dueDate);
    return due.getFullYear() === now.getFullYear() && due.getMonth() === now.getMonth();
  });
}

function frDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-CA", { day: "numeric", month: "short", year: "numeric" });
}

function rentStatusLabel(payment?: { status: string }) {
  if (!payment) return "Pas encore envoyé ce mois-ci.";
  if (payment.status === "paid") return "Reçu par le propriétaire.";
  if (payment.status === "processing") return "Prélèvement envoyé à la banque.";
  if (payment.status === "sent") return "Envoyé. En attente de confirmation.";
  return "Pas encore envoyé ce mois-ci.";
}

const STEP_NUMBERS: Record<string, number> = {
  identity: 1,
  address: 2,
  status: 3,
  income: 4,
  occupants: 5,
  references: 6,
  documents: 7,
  consents: 8,
};

type TenantLocation = {
  id: string;
  applicationId: string;
  title: string;
  address: string | null;
  city: string;
  rent: number;
  image: string | null;
  status: string;
  firstIncompleteStep: string;
  pipeline: { steps: { key: string; label: string; state: string }[] };
  creditCheck: { status: string } | null;
  lease: { id: string; status: string; pdfUrl?: string | null; startDate?: string; endDate?: string } | null;
  payments: { id: string; amount: number; type: string; status: string; dueDate?: string | null }[];
  messages: { id: string; content: string; sender: { name: string | null; role: string } }[];
  visits: { id: string; preferredDate: string | null; preferredTime: string | null; status: string }[];
  services: {
    id: string;
    title?: string;
    details?: string;
    status?: string;
    photos?: string[];
    comments?: { id: string; role: string; body: string; createdAt: string }[];
  }[];
  renewals: { id: string; newRent?: number; effectiveDate?: string; message?: string }[];
  notices: { id: string; text?: string }[];
  rentPay: { interac?: string; note?: string } | null;
  rentDebit: { amount?: number; nextDate?: string } | null;
  wifi: { included?: boolean; amount?: number | null; note?: string } | null;
  insurance: { provider?: string; policy?: string; note?: string } | null;
};

export default function TenantHomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [locations, setLocations] = useState<TenantLocation[]>([]);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareLink, setShareLink] = useState("");
  const [insurer, setInsurer] = useState("");
  const [policy, setPolicy] = useState("");
  const [debitReady, setDebitReady] = useState(false);
  const [bank, setBank] = useState({ bankName: "", institution: "", transit: "", account: "", postal: "", consent: false });

  useEffect(() => {
    if (!isLoading && !user) router.push("/auth/signin");
    if (user && user.role !== "TENANT") router.push("/landlord");
  }, [user, isLoading, router]);

  const load = async () => {
    const res = await fetch("/api/tenant/locations");
    if (res.ok) {
      const data = await res.json();
      setLocations(data.locations || []);
    }
  };

  useEffect(() => {
    if (user?.role === "TENANT") load();
  }, [user]);

  useEffect(() => {
    if (!locations[0]) return;
    setShareLink(`${window.location.origin}/dossier/${locations[0].applicationId}`);
    fetch(`/api/locations/${locations[0].id}/rent-debit`).then(async (res) => {
      if (!res.ok) return;
      const data = await res.json();
      setDebitReady(Boolean(data.ready));
    });
  }, [locations]);

  const sendMessage = async (locationId: string, e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/locations/${locationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice(data.error);
      return;
    }
    setMessage("");
    load();
  };

  if (isLoading) {
    return (
      <main className="py-16 text-center text-[#64717B]">Chargement...</main>
    );
  }

  const location = locations[0];

  const rent = location ? currentRent(location.payments) : undefined;
  const doneSteps = location ? location.pipeline.steps.filter((step) => step.state === "done").length : 0;
  const needsDossier = Boolean(location && location.status !== "SUBMITTED" && location.status !== "ACCEPTED" && !location.lease?.pdfUrl);
  const dueLabel = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString("fr-CA", { day: "numeric", month: "long" });

  return (
    <>
      <main>
        <div className="px-4 sm:px-6 py-6 lg:px-8 max-w-6xl space-y-4">
          <div>
            <h1 className="text-[28px] font-semibold text-[#17212B]">
              {user?.name ? `Bonjour, ${user.name.split(" ")[0]}` : "Bonjour"}
            </h1>
            <p className="mt-1 text-sm text-[#64717B]">Voici un aperçu de votre location.</p>
          </div>

          {!location && (
            <div className="sheet p-8 text-neutral-600 font-light">
              Rien pour le moment. Attendez l’invitation du propriétaire.
            </div>
          )}

          {location && (
            <div className="grid lg:grid-cols-[1.6fr_0.7fr] gap-3 items-start">
              <div className="space-y-3">
                <article className="sheet p-4 flex gap-4 items-center">
                  {location.image ? (
                    <img src={location.image} alt="" className="h-20 w-28 rounded-lg object-cover bg-[#F0F3F4]" />
                  ) : (
                    <span className="flex h-20 w-28 shrink-0 items-center justify-center rounded-lg bg-[#F0F3F4] text-xs text-[#8A969E]">Photo</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold text-[#17212B] truncate">{location.address || location.title}</h2>
                    <p className="text-sm text-[#64717B]">{location.city}</p>
                    <p className="mt-1 text-sm font-medium text-[#17212B]">{location.rent} $ / mois</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E7F6EF] px-3 py-1 text-xs text-[#16815D]">
                    {location.lease?.pdfUrl ? "Location en cours" : "Dossier en cours"}
                  </span>
                </article>

                <article className="sheet px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-[#64717B]">Prochain loyer</p>
                    <p className="text-[28px] leading-none font-semibold tabular-nums text-[#17212B]">{location.lease?.pdfUrl ? `${location.rent} $` : "—"}</p>
                    <p className="mt-1 text-sm text-[#64717B]">
                      {location.lease?.pdfUrl ? `Échéance le ${dueLabel}` : "Le montant apparaît quand le bail officiel est déposé."}
                    </p>
                  </div>
                  {location.lease?.pdfUrl ? (
                    <Link href="/tenant/payments" className="btn-ink">Voir les paiements</Link>
                  ) : needsDossier ? (
                    <Link href={`/apply/${location.applicationId}/step-${STEP_NUMBERS[location.firstIncompleteStep] || 1}`} className="btn-ink">Continuer le dossier</Link>
                  ) : (
                    <Link href="#bail" className="btn-line">Voir le bail</Link>
                  )}
                </article>

                <section className="sheet p-5">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-base font-semibold text-[#17212B]">Parcours de location</h2>
                    <p className="text-sm text-[#64717B]">{doneSteps} sur {location.pipeline.steps.length} étapes</p>
                  </div>
                  <ol className="relative grid grid-cols-5">
                    <span className="absolute left-[10%] right-[10%] top-3 h-0.5 bg-[#E3E8EB]" />
                    <span
                      className="absolute left-[10%] top-3 h-0.5 bg-[#087A55]"
                      style={{ width: `${Math.max(0, Math.round((doneSteps / Math.max(location.pipeline.steps.length - 1, 1)) * 80))}%` }}
                    />
                    {location.pipeline.steps.map((step) => (
                      <li key={step.key} className="relative z-10 text-center">
                        <span className={`mx-auto mb-2 flex h-6 w-6 items-center justify-center rounded-full text-xs ${step.state === "done" ? "bg-[#087A55] text-white" : step.state === "current" ? "bg-white border-2 border-[#087A55]" : "bg-[#E3E8EB]"}`}>
                          {step.state === "done" ? "✓" : ""}
                        </span>
                        <p className="text-xs text-[#17212B]">
                          {step.key === "credit" ? "Vérification" : step.key === "suivi" ? "Emménagement" : step.label}
                        </p>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-5 rounded-lg bg-[#F0F3F4] px-4 py-3">
                    <p className="text-sm font-medium text-[#17212B]">
                      {location.lease?.pdfUrl
                        ? "Bail en place"
                        : location.pipeline.steps.find((step) => step.state === "current")?.key === "credit" || location.status === "SUBMITTED"
                          ? "Vérification en cours"
                          : "Étape à compléter"}
                    </p>
                    <p className="text-sm text-[#64717B]">
                      {location.lease?.pdfUrl
                        ? rentStatusLabel(rent)
                        : location.status === "SUBMITTED" || location.pipeline.steps.find((step) => step.state === "current")?.key === "credit"
                          ? "Votre dossier est en cours de vérification. Aucune action n’est requise pour le moment."
                          : "Il reste une étape de votre côté."}
                    </p>
                  </div>
                </section>

                {location.payments.filter((payment) => payment.type === "rent").length > 0 && (
                  <section className="sheet p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-base font-semibold text-[#17212B]">Paiements récents</h2>
                      <Link href="/tenant/payments" className="text-sm text-[#087A55]">Voir tout</Link>
                    </div>
                    <ul className="divide-y divide-[#E3E8EB]">
                      {location.payments.filter((payment) => payment.type === "rent").slice(0, 3).map((payment) => (
                        <li key={payment.id} className="flex items-center justify-between py-2 text-sm">
                          <span className="text-[#64717B]">{frDate(payment.dueDate)} · Loyer</span>
                          <span className="tabular-nums text-[#17212B]">{payment.amount} $</span>
                          <span className="text-xs text-[#16815D]">{payment.status === "paid" ? "Payé" : payment.status === "sent" ? "Envoyé" : "À recevoir"}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>

              <aside className="space-y-3">
                <section className="sheet p-4">
                  <h2 className="text-base font-semibold text-[#17212B] mb-3">Informations de la location</h2>
                  <dl className="space-y-3 text-sm">
                    <div className="flex justify-between gap-3"><dt className="text-[#64717B]">Début du bail</dt><dd className="text-[#17212B]">{location.lease?.pdfUrl ? frDate(location.lease.startDate) : "—"}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-[#64717B]">Fin du bail</dt><dd className="text-[#17212B]">{location.lease?.pdfUrl ? frDate(location.lease.endDate) : "—"}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-[#64717B]">Loyer</dt><dd className="text-[#17212B]">{location.rent} $</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-[#64717B]">Adresse</dt><dd className="text-right text-[#17212B]">{location.address || location.title}</dd></div>
                  </dl>
                </section>
                <section className="sheet p-4">
                  <h2 className="text-base font-semibold text-[#17212B]">Besoin d’aide ?</h2>
                  <p className="mt-1 text-sm text-[#64717B]">Une question sur le loyer, le dossier ou l’entretien.</p>
                  <Link href="/tenant/messages" className="btn-line mt-3 w-full">Communiquer avec le propriétaire</Link>
                </section>
                {location.lease?.pdfUrl && (
                  <Link href="#bail" className="sheet p-4 block text-sm">
                    <span className="font-semibold text-[#17212B]">Bail déposé</span>
                    <span className="mt-1 block text-[#64717B]">Le PDF officiel est dans le suivi.</span>
                  </Link>
                )}
              </aside>
            </div>
            )}

            {location && (
            <>

              <section id="dossier" className="sheet p-6 space-y-3">
                <h2 className="text-xl font-medium text-neutral-900">1. Remplir le dossier</h2>
                <p className="text-sm text-neutral-600 font-light">
                  Identité, revenus, références, documents.
                </p>
                <Link
                  href={`/apply/${location.applicationId}/step-${STEP_NUMBERS[location.firstIncompleteStep] || 1}`}
                  className="btn-ink"
                >
                  {location.status === "DRAFT" ? "Continuer le dossier" : "Revoir le dossier"}
                </Link>
              </section>

              <section className="sheet p-6 space-y-3">
                <h2 className="text-xl font-medium text-neutral-900">Envoyer le même dossier</h2>
                <p className="text-sm text-neutral-600 font-light">
                  Collez ce lien à un autre propriétaire, sur Kijiji, Messenger ou par courriel.
                  Le numéro d&apos;assurance sociale n&apos;est pas dans le lien.
                </p>
                <div className="flex gap-2">
                  <input readOnly value={shareLink} className="field flex-1" />
                  <button
                    type="button"
                    className="btn-line"
                    onClick={async () => {
                      if (!shareLink) return;
                      await navigator.clipboard.writeText(shareLink);
                      setCopied(true);
                    }}
                  >
                    {copied ? "Copié" : "Copier"}
                  </button>
                </div>
              </section>

              <section className="sheet p-6 space-y-2">
                <h2 className="text-xl font-medium text-neutral-900">2. Enquête de crédit</h2>
                <p className="text-sm text-neutral-600 font-light">
                  Le consentement est à la dernière étape. Statut :{" "}
                  <em>{location.creditCheck?.status || "en attente"}</em>.
                </p>
              </section>

              <section id="bail" className="sheet p-6 space-y-3">
                <h2 className="text-xl font-medium text-neutral-900">3. Signer le bail</h2>
                <OfficialLeaseNotice pdfUrl={location.lease?.pdfUrl} />
              </section>

              {location.lease?.pdfUrl && (
                <section id="suivi" className="sheet p-6 space-y-4">
                  <h2 className="text-xl font-medium text-neutral-900">Suivi</h2>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-neutral-900">Loyer · {location.rent} $</p>
                    <p className="text-sm text-neutral-600 font-light">
                      Vous le payez directement au propriétaire, pour le montant entier. MyRent ne prend rien dessus.
                    </p>
                    <p className="text-sm text-neutral-600 font-light">
                      {location.rentPay?.interac
                        ? `Interac : ${location.rentPay.interac}`
                        : "Le propriétaire n’a pas encore indiqué où envoyer le loyer."}
                      {location.rentPay?.note ? ` · ${location.rentPay.note}` : ""}
                    </p>
                    <p className="text-sm text-neutral-900">
                      {rentStatusLabel(currentRent(location.payments))}
                    </p>
                    {currentRent(location.payments)?.status !== "paid" && currentRent(location.payments)?.status !== "processing" && (
                      <button
                        type="button"
                        className="btn-ink"
                        onClick={async () => {
                          const res = await fetch(`/api/locations/${location.id}/rent`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "sent" }),
                          });
                          const data = await res.json();
                          setNotice(res.ok ? "Loyer marqué comme envoyé. Le propriétaire confirme la réception." : data.error);
                          if (res.ok) load();
                        }}
                      >
                        J’ai envoyé le loyer
                      </button>
                    )}
                    {location.rentDebit ? (
                      <p className="text-sm text-neutral-600 font-light">
                        Prélèvement autorisé pour {location.rentDebit.amount || location.rent} $, sans frais en plus.
                        {location.rentDebit.nextDate ? ` Prochain passage : ${location.rentDebit.nextDate}.` : ""}
                      </p>
                    ) : debitReady ? (
                      <form
                        className="space-y-2"
                        onSubmit={async (event) => {
                          event.preventDefault();
                          const res = await fetch(`/api/locations/${location.id}/rent-debit`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(bank),
                          });
                          const data = await res.json();
                          setNotice(res.ok ? `Prélèvement autorisé. Prochain passage : ${data.nextDate}.` : data.error);
                          if (res.ok) {
                            setBank({ bankName: "", institution: "", transit: "", account: "", postal: "", consent: false });
                            load();
                          }
                        }}
                      >
                        <p className="text-sm text-neutral-600 font-light">
                          Ou autorise le prélèvement du loyer exact, {location.rent} $, sans frais en plus. Les mois suivants partent seuls.
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          <input required value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })} placeholder="Banque" className="field" />
                          <input required inputMode="numeric" value={bank.institution} onChange={(e) => setBank({ ...bank, institution: e.target.value })} placeholder="Institution (3 chiffres)" className="field" />
                          <input required inputMode="numeric" value={bank.transit} onChange={(e) => setBank({ ...bank, transit: e.target.value })} placeholder="Transit (5 chiffres)" className="field" />
                          <input required inputMode="numeric" value={bank.account} onChange={(e) => setBank({ ...bank, account: e.target.value })} placeholder="Compte" className="field" />
                          <input required value={bank.postal} onChange={(e) => setBank({ ...bank, postal: e.target.value })} placeholder="Code postal" className="field" />
                        </div>
                        <label className="flex items-start gap-2 text-sm font-light text-neutral-700">
                          <input type="checkbox" checked={bank.consent} onChange={(e) => setBank({ ...bank, consent: e.target.checked })} />
                          J’autorise le prélèvement du loyer de {location.rent} $ chaque mois. Aucun frais n’est ajouté.
                        </label>
                        <button className="btn-line">Autoriser le prélèvement</button>
                      </form>
                    ) : (
                      <p className="text-sm text-neutral-600 font-light">
                        Le prélèvement du montant exact s’ouvrira ici dès que le compte est relié. Rien à payer avant le premier loyer.
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-neutral-900">Wifi</p>
                    <p className="text-sm text-neutral-600 font-light">
                      {location.wifi
                        ? `${location.wifi.included ? "Inclus" : "En supplément"}${location.wifi.amount ? ` · ${location.wifi.amount} $` : ""}${location.wifi.note ? ` · ${location.wifi.note}` : ""}`
                        : "Le propriétaire n’a pas encore ajouté le wifi."}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-neutral-900">Assurance</p>
                    {location.insurance && (
                      <p className="text-sm text-neutral-600 font-light">
                        {location.insurance.provider}
                        {location.insurance.policy ? ` · ${location.insurance.policy}` : ""}
                      </p>
                    )}
                    <form
                      className="flex flex-col sm:flex-row gap-2"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const res = await fetch(`/api/locations/${location.id}/followup`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ kind: "insurance", provider: insurer, policy }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setNotice(data.error);
                          return;
                        }
                        setInsurer("");
                        setPolicy("");
                        load();
                      }}
                    >
                      <input required value={insurer} onChange={(e) => setInsurer(e.target.value)} placeholder="Assureur" className="field" />
                      <input value={policy} onChange={(e) => setPolicy(e.target.value)} placeholder="Numéro de police" className="field" />
                      <button className="btn-line">Enregistrer</button>
                    </form>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-neutral-900">Messages du propriétaire</p>
                    {(location.notices || []).length === 0 && (
                      <p className="text-sm text-neutral-500 font-light">Aucun message important.</p>
                    )}
                    {(location.notices || []).map((item) => (
                      <p key={item.id} className="text-sm text-neutral-800">{item.text}</p>
                    ))}
                  </div>
                </section>
              )}

              <section className="sheet p-6 space-y-3">
                <h2 className="text-xl font-medium text-neutral-900">4. Paiements</h2>
                {location.payments.length === 0 && (
                  <p className="text-sm text-neutral-500">Aucun paiement pour l’instant.</p>
                )}
                <ul className="text-sm space-y-2">
                  {location.payments.map((p) => (
                    <li key={p.id} className="flex justify-between border-b border-neutral-200 pb-2">
                      <span>{p.type} · {p.amount}$</span>
                      <span>{p.status === "paid" ? "Payé" : "À payer"}</span>
                    </li>
                  ))}
                </ul>
                {location.payments.some((p) => p.status !== "paid") && (
                  <Link href="/tenant/payments" className="underline text-sm">
                    Voir les paiements
                  </Link>
                )}
              </section>

              {(location.visits || []).length > 0 && (
                <section className="sheet p-6 space-y-2">
                  <h2 className="text-xl font-medium text-neutral-900">Visite proposée</h2>
                  {location.visits.map((visit) => (
                    <p key={visit.id} className="text-sm text-neutral-600 font-light">
                      {visit.preferredDate ? new Date(visit.preferredDate).toLocaleDateString("fr-CA") : "Date à confirmer"}
                      {visit.preferredTime ? ` à ${visit.preferredTime}` : ""}
                    </p>
                  ))}
                </section>
              )}

              {(location.renewals || []).length > 0 && (
                <section className="sheet p-6 space-y-2">
                  <h2 className="text-xl font-medium text-neutral-900">Avis de renouvellement</h2>
                  {location.renewals.map((item) => (
                    <p key={item.id} className="text-sm text-neutral-600 font-light">
                      Nouveau loyer de {item.newRent}$ à partir du {item.effectiveDate}.
                      {item.message ? ` ${item.message}` : ""}
                    </p>
                  ))}
                </section>
              )}

              <section id="entretien" className="sheet p-6 space-y-3">
                <h2 className="text-xl font-medium text-neutral-900">Demandes d’entretien</h2>
                <ServiceRequests
                  listingId={location.id}
                  items={location.services || []}
                  canToggleStatus={false}
                  onChanged={load}
                />
              </section>

              <section className="sheet p-6 space-y-3">
                <h2 className="text-xl font-medium text-neutral-900">Messages privés</h2>
                {notice && <p className="text-sm text-red-700">{notice}</p>}
                <div className="space-y-2">
                  {location.messages.map((m) => (
                    <p key={m.id} className="text-sm border-l-2 border-neutral-200 pl-3">
                      <span className="text-neutral-500">{m.sender.name || m.sender.role} — </span>
                      {m.content}
                    </p>
                  ))}
                </div>
                <form onSubmit={(e) => sendMessage(location.id, e)} className="flex gap-2">
                  <input
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Écrire au propriétaire"
                    className="field flex-1"
                  />
                  <button className="btn-line">Envoyer</button>
                </form>
              </section>
            </>
          )}
        </div>
      </main>
    </>
  );
}
