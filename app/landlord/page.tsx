"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, HelpCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";

type LocationCard = {
  id: string;
  title: string;
  address: string | null;
  city: string;
  rent: number;
  image: string | null;
  tenant: { name: string | null; email: string } | null;
  leaseActive: boolean;
  expectedThisMonth: number;
  receivedThisMonth: number;
  applicationStatus: string | null;
  pipeline: {
    current: string;
    steps: { key: string; label: string; state: string }[];
  };
};

export default function LandlordHomePage() {
  const { user, isLoading, signOut } = useAuth();
  const { notifications } = useNotifications();
  const router = useRouter();
  const [locations, setLocations] = useState<LocationCard[]>([]);
  const [overview, setOverview] = useState<{
    pendingVisits: number;
    openRequests: number;
    recentPayments: { id: string; title: string; amount: number; status: string }[];
    months: { label: string; amount: number }[];
    requests: { id: string; title: string; detail: string; href: string }[];
  }>({ pendingVisits: 0, openRequests: 0, recentPayments: [], months: [], requests: [] });
  const [openForm, setOpenForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [billing, setBilling] = useState<{
    activeUnits: number;
    monthlyDollars: number | null;
    unitDollars?: number;
    subscribed: boolean;
    stripeReady: boolean;
  } | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingPaid, setBillingPaid] = useState(false);
  const [form, setForm] = useState({
    address: "",
    city: "",
    postalCode: "",
    rent: "",
    bedrooms: "2",
  });

  useEffect(() => {
    if (!isLoading && !user) router.push("/auth/signin");
    if (user && user.role !== "LANDLORD") router.push("/tenant");
  }, [user, isLoading, router]);

  const load = async () => {
    const res = await fetch("/api/landlord/locations");
    if (res.ok) {
      const data = await res.json();
      setLocations(data.locations || []);
      setOverview(data.overview || { pendingVisits: 0, openRequests: 0, recentPayments: [] });
    }
  };

  const loadBilling = async () => {
    const res = await fetch("/api/landlord/billing");
    if (res.ok) setBilling(await res.json());
  };

  useEffect(() => {
    if (user?.role === "LANDLORD") {
      load();
      loadBilling();
      const billingState = new URLSearchParams(window.location.search).get("billing");
      if (billingState === "cancel") setBillingError("Paiement annulé. L’abonnement n’est pas actif.");
      if (billingState === "ok") {
        setBillingError(null);
        setBillingPaid(true);
      }
    }
  }, [user]);

  const createLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/landlord/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: form.address,
          city: form.city,
          postalCode: form.postalCode || undefined,
          rent: Number(form.rent),
          bedrooms: Number(form.bedrooms),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible de créer le logement");
        return;
      }
      router.push(`/landlord/locations/${data.location.id}`);
    } catch {
      setError("Impossible de créer le logement");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !user) {
    return (
      <main className="min-h-screen bg-neutral-50 py-16 text-center text-neutral-500">Chargement...</main>
    );
  }

  const occupied = locations.filter((location) => location.tenant).length;
  const expected = locations.reduce((sum, location) => sum + location.expectedThisMonth, 0);
  const received = locations.reduce((sum, location) => sum + location.receivedThisMonth, 0);
  const outstanding = Math.max(0, expected - received);
  const month = new Date().toLocaleDateString("fr-CA", { month: "long" });
  const vacancy = locations.length ? Math.round(((locations.length - occupied) / locations.length) * 100) : 0;
  const months = overview.months.length
    ? overview.months
    : Array.from({ length: 6 }, (_, index) => {
        const date = new Date();
        date.setMonth(date.getMonth() - (5 - index));
        return { label: date.toLocaleDateString("fr-CA", { month: "short" }).replace(".", ""), amount: 0 };
      });
  const peak = Math.max(...months.map((item) => item.amount), 1);
  const previous = months.length > 1 ? months[months.length - 2].amount : 0;
  const trend = previous > 0 ? Math.round(((received - previous) / previous) * 100) : null;
  const newApplications = locations.filter((location) => location.applicationStatus === "SUBMITTED");
  const attention = [
    ...locations
      .filter((location) => location.leaseActive && location.receivedThisMonth < location.rent)
      .map((location) => ({
        id: `rent-${location.id}`,
        title: "Loyer pas encore reçu",
        detail: `${location.address || location.title} · ${location.rent - location.receivedThisMonth} $`,
        href: `/landlord/locations/${location.id}`,
        action: "Voir le paiement",
      })),
    ...overview.requests.map((request) => ({
      id: request.id,
      title: request.title,
      detail: request.detail,
      href: request.href,
      action: "Ouvrir",
    })),
    ...newApplications.map((location) => ({
      id: `app-${location.id}`,
      title: "Nouvelle candidature",
      detail: `${location.address || location.title}${location.tenant?.name ? ` · ${location.tenant.name}` : ""}`,
      href: "/landlord/applications",
      action: "Voir le dossier",
    })),
    ...(overview.pendingVisits > 0
      ? [{
          id: "visits",
          title: "Visite à confirmer",
          detail: `${overview.pendingVisits} demande${overview.pendingVisits > 1 ? "s" : ""} en attente`,
          href: "/landlord/visits",
          action: "Répondre",
        }]
      : []),
  ];
  const alerts = notifications.messages + notifications.visitRequests + notifications.applications;

  return (
    <main className="px-4 sm:px-6 py-6 lg:px-8">
        <div className="max-w-6xl">
          <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-[28px] leading-tight font-semibold text-[#17212B]">
                Bonjour{user.name ? `, ${user.name.split(" ")[0]}` : ""}
              </h1>
              <p className="mt-1 text-sm text-[#64717B]">Voici un aperçu de votre parc immobilier.</p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/landlord/messages" aria-label="Messages" className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E8EB] bg-white text-[#17212B]">
                <Bell className="h-4 w-4" />
                {alerts > 0 && <span className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full bg-[#D64545] px-1 text-[10px] leading-4 text-white">{alerts}</span>}
              </Link>
              <Link href="/confidentialite" aria-label="Aide" className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E8EB] bg-white text-[#17212B]">
                <HelpCircle className="h-4 w-4" />
              </Link>
              <button type="button" onClick={() => signOut()} className="flex h-10 items-center border border-[#E3E8EB] bg-white px-3 text-sm text-[#17212B]">
                Se déconnecter
              </button>
              <button onClick={() => setOpenForm((v) => !v)} className="btn-ink">
                {openForm ? "Fermer" : "+ Ajouter un logement"}
              </button>
            </div>
          </header>

          <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-4">
            <article className="sheet p-4">
              <p className="text-sm text-[#64717B]">Revenus ({month})</p>
              <p className="mt-2 text-[28px] font-semibold tabular-nums text-[#17212B]">{received} $</p>
              <p className="mt-1 text-xs text-[#64717B]">
                {trend === null ? `sur ${expected} $ prévus` : `${trend >= 0 ? "+" : ""}${trend} % vs le mois dernier`}
              </p>
            </article>
            <article className="sheet p-4">
              <p className="text-sm text-[#64717B]">Logements</p>
              <p className="mt-2 text-[28px] font-semibold tabular-nums text-[#17212B]">{locations.length}</p>
              <p className="mt-1 text-xs text-[#64717B]">{occupied} occupés{locations.length ? ` · ${vacancy} % libres` : ""}</p>
            </article>
            <article className="sheet p-4">
              <p className="text-sm text-[#64717B]">Loyers à recevoir</p>
              <p className="mt-2 text-[28px] font-semibold tabular-nums text-[#17212B]">{outstanding} $</p>
              <p className={`mt-1 text-xs ${outstanding > 0 ? "text-[#D64545]" : "text-[#16815D]"}`}>
                {outstanding > 0 ? `${locations.filter((location) => location.leaseActive && location.receivedThisMonth < location.rent).length} pas encore reçus` : "Rien en attente"}
              </p>
            </article>
            <article className="sheet p-4">
              <p className="text-sm text-[#64717B]">Demandes d’entretien</p>
              <p className="mt-2 text-[28px] font-semibold tabular-nums text-[#17212B]">{overview.openRequests}</p>
              <p className="mt-1 text-xs text-[#64717B]">{overview.openRequests ? "Encore ouvertes" : "Rien en attente"}</p>
            </article>
          </section>

          <div className="grid lg:grid-cols-[1.4fr_0.9fr] gap-3 mb-4">
            <section id="revenus" className="sheet p-5">
              <h2 className="text-base font-semibold text-[#17212B]">Revenus mensuels</h2>
              <p className="text-sm text-[#64717B] mb-4">Loyers marqués comme reçus, six derniers mois.</p>
              <div className="flex items-end gap-3 h-40">
                {months.map((item) => (
                  <div key={item.label} className="flex-1 flex flex-col items-center justify-end h-full">
                    <span className="text-[11px] text-[#64717B] mb-1 tabular-nums">{item.amount > 0 ? `${item.amount} $` : ""}</span>
                    <div
                      title={`${item.label} : ${item.amount} $`}
                      className="w-full rounded-md bg-[#087A55]"
                      style={{ height: `${Math.max(6, Math.round((item.amount / peak) * 100))}%`, opacity: item.amount ? 1 : 0.25 }}
                    />
                    <span className="mt-2 text-xs text-[#64717B] capitalize">{item.label}</span>
                  </div>
                ))}
              </div>
            </section>
            <section className="sheet p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-[#17212B]">À votre attention</h2>
                {attention.length > 0 && <span className="rounded-full bg-[#D64545] px-2 text-xs text-white">{attention.length}</span>}
              </div>
              {attention.length === 0 && <p className="text-sm text-[#64717B]">Rien à traiter pour le moment.</p>}
              <ul className="divide-y divide-[#E3E8EB]">
                {attention.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <Link href={item.href} className="flex items-center justify-between gap-3 py-3">
                      <span>
                        <span className="block text-sm font-medium text-[#17212B]">{item.title}</span>
                        <span className="block text-sm text-[#64717B]">{item.detail}</span>
                      </span>
                      <span className="text-sm text-[#087A55] shrink-0">{item.action}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="mb-10 space-y-3">
            <p className="text-sm text-neutral-600 font-light">
              {billing
                ? billing.activeUnits === 0
                  ? "Gratuit tant qu’aucun bail officiel n’est en vigueur. Vous pouvez ajouter des logements, inviter et suivre les candidatures sans payer."
                  : `${billing.activeUnits} ${billing.activeUnits > 1 ? "baux actifs" : "bail actif"} · ${billing.unitDollars ?? 0} $ chacun · ${billing.monthlyDollars ?? 0} $ / mois`
                : "Gratuit tant qu’aucun bail officiel n’est en vigueur."}
              {" "}Le formulaire du Tribunal reste à 3,44 $, payé sur son site.
            </p>
            {billing?.subscribed && (
              <p className="text-sm text-neutral-600 font-light">Abonnement actif.</p>
            )}
            {billingPaid && (
              <p className="text-sm text-neutral-600 font-light">Paiement reçu.</p>
            )}
            {billing && billing.activeUnits > 0 && !billing.subscribed && billing.stripeReady && (
              <button
                type="button"
                className="btn-ink"
                onClick={async () => {
                  setBillingError(null);
                  const res = await fetch("/api/landlord/billing", { method: "POST" });
                  const data = await res.json();
                  if (!res.ok) {
                    setBillingError(data.error || "Impossible d’ouvrir le paiement");
                    return;
                  }
                  if (data.url) window.location.href = data.url;
                  else loadBilling();
                }}
              >
                Payer l’abonnement
              </button>
            )}
            {billing && billing.activeUnits > 0 && !billing.stripeReady && (
              <p className="text-sm text-neutral-600 font-light">
                Le montant est calculé. Le prélèvement par carte n’est pas encore branché.
              </p>
            )}
            {billingError && <p className="text-sm text-red-700">{billingError}</p>}
          </section>

          <section className="mb-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[#17212B]">Vos propriétés</h2>
              <Link href="/landlord/listings" className="text-sm text-[#087A55]">Voir toutes</Link>
            </div>
            {locations.length === 0 && (
              <div className="sheet p-6">
                <p className="font-medium text-[#17212B]">Aucun logement pour l’instant</p>
                <p className="mt-1 text-sm text-[#64717B]">Ajoutez l’adresse et le loyer. L’invitation, le dossier et le bail suivent dans le même écran.</p>
              </div>
            )}
            {locations.length > 0 && (
              <div className="sheet overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E3E8EB] text-[#64717B]">
                    <tr>
                      <th className="px-4 py-2 font-medium">Adresse</th>
                      <th className="px-4 py-2 font-medium">Ville</th>
                      <th className="px-4 py-2 font-medium">Occupation</th>
                      <th className="px-4 py-2 font-medium text-right">Loyer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {locations.slice(0, 8).map((location) => (
                      <tr key={location.id} className="border-b border-[#E3E8EB] last:border-0">
                        <td className="px-4 py-3">
                          <Link href={`/landlord/locations/${location.id}`} className="font-medium text-[#17212B] hover:text-[#087A55]">
                            {location.address || location.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[#64717B]">{location.city}</td>
                        <td className="px-4 py-3">{location.tenant ? "Occupé" : "Libre"}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{location.rent} $</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {openForm && (
            <form onSubmit={createLocation} className="sheet p-5 mb-6 grid sm:grid-cols-2 gap-3">
              <label className="text-sm text-neutral-600">Adresse
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="field mt-1 w-full"
              />
              </label>
              <label className="text-sm text-neutral-600">Ville
              <input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="field mt-1 w-full"
              />
              </label>
              <label className="text-sm text-neutral-600">Code postal
              <input
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                className="field mt-1 w-full"
              />
              </label>
              <label className="text-sm text-neutral-600">Loyer mensuel
              <input
                required
                type="number"
                min="1"
                value={form.rent}
                onChange={(e) => setForm({ ...form, rent: e.target.value })}
                className="field mt-1 w-full"
              />
              </label>
              <label className="text-sm text-neutral-600">Grandeur
              <select
                value={form.bedrooms}
                onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                className="field mt-1 w-full"
              >
                <option value="0">Studio</option>
                <option value="1">1 1/2</option>
                <option value="2">2 1/2</option>
                <option value="3">3 1/2</option>
                <option value="4">4 1/2 +</option>
              </select>
              </label>
              <button type="submit" disabled={saving} className="btn-ink">
                {saving ? "Création..." : "Créer le logement"}
              </button>
              {error && <p className="sm:col-span-2 text-sm text-red-700">{error}</p>}
            </form>
          )}


        </div>
      </main>
  );
}
