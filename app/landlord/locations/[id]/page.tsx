"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { markClass } from "@/lib/location-pipeline";
import { OfficialLeaseNotice } from "@/components/official-lease";
import { VerificationPayment } from "@/components/verification-payment";
import { ServiceRequests } from "@/components/service-requests";

type LocationDetail = {
  id: string;
  title: string;
  address: string | null;
  city: string;
  rent: number;
  deposit: number;
  verificationFee?: { amount: number; payer: "landlord" | "tenant"; paid: boolean };
  pipeline: { current: string; steps: { key: string; label: string; state: string }[] };
  invitations: { email: string; token: string }[];
  application: {
    id: string;
    status: string;
    tenant: { name: string | null; email: string };
    steps: { stepKey: string; isComplete: boolean }[];
    creditCheck: {
      status: string;
      bureau: string | null;
      score: number | null;
      resultSummary: string | null;
      notes: string | null;
    } | null;
    lease: {
      id: string;
      status: string;
      pdfUrl?: string | null;
      monthlyRent: number;
      payments: { id: string; amount: number; type: string; status: string; dueDate: string | null; paidAt: string | null }[];
    } | null;
    messages: { id: string; content: string; createdAt: string; sender: { name: string | null; role: string } }[];
  } | null;
  visits: { id: string; status: string; preferredDate: string | null; preferredTime: string | null }[];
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
  wifi: { included?: boolean; amount?: number | null; note?: string } | null;
  rentPay: { interac?: string; note?: string } | null;
  rentDebit: { amount?: number; nextDate?: string } | null;
  insurance: { provider?: string; policy?: string } | null;
};

const INQUIRY_OPTIONS = [
  ["CREDIT", "Crédit"],
  ["EMPLOYMENT", "Emploi"],
  ["RENTAL", "Ancien propriétaire"],
  ["TAL", "Tribunal"],
  ["CRIMINAL", "Dossier criminel"],
] as const;

function currentMonthRent(payments: { id: string; type: string; status: string; dueDate: string | null }[]) {
  const now = new Date();
  return payments.find((payment) => {
    if (payment.type !== "rent" || !payment.dueDate) return false;
    const due = new Date(payment.dueDate);
    return due.getFullYear() === now.getFullYear() && due.getMonth() === now.getMonth();
  });
}

function landlordRentLabel(payment?: { status: string }) {
  if (!payment) return "Le locataire n’a pas encore signalé le loyer de ce mois.";
  if (payment.status === "paid") return "Loyer de ce mois reçu.";
  if (payment.status === "processing") return "Prélèvement envoyé. Le dépôt arrive sous quelques jours, pour le montant entier.";
  if (payment.status === "sent") return "Le locataire dit avoir envoyé le loyer.";
  return "Loyer de ce mois pas encore confirmé.";
}

function readNotes(notes: string | null) {
  if (!notes) return { checks: [] as string[], note: "" };
  try {
    const parsed = JSON.parse(notes);
    if (parsed && Array.isArray(parsed.checks)) {
      return { checks: parsed.checks as string[], note: String(parsed.note || "") };
    }
  } catch {
    return { checks: [] as string[], note: notes };
  }
  return { checks: [] as string[], note: notes };
}

export default function LandlordLocationPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const id = params.id as string;
  const [location, setLocation] = useState<LocationDetail | null>(null);
  const [email, setEmail] = useState("");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [credit, setCredit] = useState({
    status: "CLEAR",
    bureau: "Equifax",
    score: "",
    resultSummary: "",
    notes: "",
  });
  const [paymentAmount, setPaymentAmount] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [checks, setChecks] = useState<string[]>(["CREDIT"]);
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("");
  const [renewal, setRenewal] = useState({ newRent: "", effectiveDate: "", message: "" });
  const [leaseUploading, setLeaseUploading] = useState(false);
  const [verificationFee, setVerificationFee] = useState("");
  const [feePayer, setFeePayer] = useState<"landlord" | "tenant">("tenant");
  const [adLink, setAdLink] = useState("");
  const [wifiIncluded, setWifiIncluded] = useState(true);
  const [wifiAmount, setWifiAmount] = useState("");
  const [wifiNote, setWifiNote] = useState("");
  const [importantMessage, setImportantMessage] = useState("");
  const [rentInterac, setRentInterac] = useState("");
  const [rentNote, setRentNote] = useState("");

  const load = async () => {
    const res = await fetch(`/api/landlord/locations/${id}`);
    if (res.ok) {
      const data = await res.json();
      setLocation(data.location);
      if (data.location.verificationFee?.amount) {
        setVerificationFee(String(data.location.verificationFee.amount));
        setFeePayer(data.location.verificationFee.payer === "landlord" ? "landlord" : "tenant");
      }
      if (data.location.application?.creditCheck) {
        const c = data.location.application.creditCheck;
        const parsed = readNotes(c.notes);
        if (parsed.checks.length) setChecks(parsed.checks);
        setCredit({
          status: ["CLEAR", "CONCERN", "FAILED", "IN_REVIEW"].includes(c.status) ? c.status : "CLEAR",
          bureau: c.bureau || "Equifax",
          score: c.score ? String(c.score) : "",
          resultSummary: c.resultSummary || "",
          notes: parsed.note,
        });
      }
    }
  };

  useEffect(() => {
    if (!isLoading && !user) router.push("/auth/signin");
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user?.role === "LANDLORD") load();
  }, [user, id]);

  useEffect(() => {
    if (user?.role !== "LANDLORD") return;
    const params = new URLSearchParams(window.location.search);
    const fee = params.get("fee");
    const sessionId = params.get("session_id");
    if (fee === "cancel") {
      setNotice("Paiement annulé. Rien n’a été enregistré.");
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }
    if (!sessionId) return;
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/landlord/fees/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) {
        setNotice(data.error || "Le paiement n’a pas pu être confirmé.");
        return;
      }
      if (fee === "credit") {
        const raw = sessionStorage.getItem("myrent-credit-draft");
        sessionStorage.removeItem("myrent-credit-draft");
        if (raw) {
          const draft = JSON.parse(raw) as {
            applicationId: string;
            status: string;
            bureau: string;
            score: string;
            resultSummary: string;
            notes: string;
            checks: string[];
          };
          const saved = await fetch(`/api/applications/${draft.applicationId}/credit-check`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: draft.status,
              bureau: draft.bureau,
              score: draft.score ? Number(draft.score) : undefined,
              resultSummary: draft.resultSummary,
              notes: JSON.stringify({ checks: draft.checks, note: draft.notes }),
            }),
          });
          const savedData = await saved.json();
          setNotice(saved.ok ? "Paiement reçu. Enquête enregistrée." : savedData.error);
        } else {
          setNotice("Paiement de 15 $ reçu. Vous pouvez enregistrer l’enquête.");
        }
      } else if (fee === "verification") {
        setNotice("Paiement reçu. Frais de vérification réglés.");
      } else {
        setNotice(data.leaseReady ? "Paiement reçu. Bail enregistré." : "Paiement reçu.");
      }
      window.history.replaceState({}, "", window.location.pathname);
      load();
    })();
    return () => {
      cancelled = true;
    };
  }, [user, id]);

  useEffect(() => {
    setAdLink(`${window.location.origin}/postuler/${id}`);
  }, [id]);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/landlord/locations/${id}/invite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice(data.error || "Invitation impossible");
      return;
    }
    const fullInviteUrl = data.inviteUrl
      ? `${window.location.origin}${data.inviteUrl}`
      : null;
    if (fullInviteUrl) setInviteUrl(fullInviteUrl);
    if (data.emailSent) {
      setNotice("Courriel envoyé. La personne a reçu les infos du logement et le lien pour postuler.");
    } else {
      setNotice(data.emailError || "Le courriel n'a pas pu être envoyé.");
    }
    setEmail("");
    load();
  };

  const saveCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location?.application) return;
    const res = await fetch(`/api/applications/${location.application.id}/credit-check`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: credit.status,
        bureau: credit.bureau,
        score: credit.score ? Number(credit.score) : undefined,
        resultSummary: credit.resultSummary,
        notes: JSON.stringify({ checks, note: credit.notes }),
      }),
    });
    const data = await res.json();
    if (res.status === 402 && data.url) {
      sessionStorage.setItem(
        "myrent-credit-draft",
        JSON.stringify({
          applicationId: location.application.id,
          status: credit.status,
          bureau: credit.bureau,
          score: credit.score,
          resultSummary: credit.resultSummary,
          notes: credit.notes,
          checks,
        })
      );
      window.location.href = data.url;
      return;
    }
    setNotice(res.ok ? "Enquête de crédit enregistrée." : data.error);
    if (res.ok) load();
  };

  const recordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/landlord/locations/${id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(paymentAmount), type: "rent", markPaid: true }),
    });
    const data = await res.json();
    setNotice(res.ok ? "Paiement enregistré." : data.error);
    if (res.ok) {
      setPaymentAmount("");
      load();
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/locations/${id}/messages`, {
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

  if (isLoading || !location) {
    return (
      <main className="min-h-screen bg-neutral-50 py-16 text-center text-neutral-500">Chargement...</main>
    );
  }

  const app = location.application;
  const completedSteps = app?.steps.filter((s) => s.isComplete).length ?? 0;

  return (
    <main className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-6 py-12 max-w-3xl space-y-6">
          <Link href="/landlord" className="text-sm text-neutral-500 hover:text-neutral-900">
            ← Mes locations
          </Link>
          <div>
            <h1 className="text-3xl font-light text-neutral-900 tracking-tight">{location.title}</h1>
            <p className="text-neutral-600 mt-1 font-light">
              {location.address}, {location.city} · {location.rent}$ / mois
            </p>
          </div>

          <div>
            {location.pipeline.steps.map((step) => (
              <span key={step.key} className={markClass(step.state)}>
                {step.label}
              </span>
            ))}
          </div>

          {notice && <p className="text-sm sheet px-4 py-3">{notice}</p>}

          <section className="sheet p-6 space-y-4">
            <h2 className="text-xl font-medium text-neutral-900">1. Locataire et dossier</h2>
            {app ? (
              <div className="space-y-3">
                <p className="text-sm text-neutral-600">
                  {app.tenant.name || app.tenant.email} · dossier {app.status.toLowerCase()} · {completedSteps}/{app.steps.length || 8} étapes
                </p>
                <Link href={`/landlord/applications/${app.id}`} className="btn-ink">
                  Voir le dossier
                </Link>
              </div>
            ) : (
              <form onSubmit={invite} className="flex flex-col sm:flex-row gap-2">
                <input
                  required
                  type="email"
                  placeholder="Email du locataire"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field flex-1"
                />
                <button className="btn-ink">Inviter</button>
              </form>
            )}
            {inviteUrl && (
              <div className="space-y-2">
                <p className="text-sm text-neutral-600 break-all">{inviteUrl}</p>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(inviteUrl)}
                  className="text-sm underline text-neutral-900"
                >
                  Copier le lien
                </button>
              </div>
            )}
            {location.invitations[0] && !inviteUrl && (
              <div className="space-y-2">
                <p className="text-sm text-neutral-600 break-all">
                  {typeof window !== "undefined" ? window.location.origin : ""}/invite/{location.invitations[0].token}
                </p>
              </div>
            )}
          </section>

          <section className="sheet p-6 space-y-3">
            <h2 className="text-xl font-medium text-neutral-900">Lien pour les annonces</h2>
            <p className="text-sm text-neutral-600 font-light">
              Collez-le sur Kijiji, Facebook ou LesPAC. Les candidatures arrivent ici.
            </p>
            <div className="flex gap-2">
              <input readOnly value={adLink} className="field flex-1" />
              <button
                type="button"
                className="btn-line"
                onClick={() => adLink && navigator.clipboard.writeText(adLink)}
              >
                Copier
              </button>
            </div>
          </section>

          <section className="sheet p-6 space-y-4">
            <h2 className="text-xl font-medium text-neutral-900">Visite</h2>
            {(location.visits || []).map((visit) => (
              <p key={visit.id} className="text-sm text-neutral-600">
                {visit.preferredDate ? new Date(visit.preferredDate).toLocaleDateString("fr-CA") : "Date à confirmer"}
                {visit.preferredTime ? ` · ${visit.preferredTime}` : ""} · {visit.status}
              </p>
            ))}
            {app ? (
              <form
                className="flex flex-col sm:flex-row gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch(`/api/landlord/locations/${id}/visits`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ date: visitDate, time: visitTime }),
                  });
                  const data = await res.json();
                  setNotice(res.ok ? "Visite proposée." : data.error);
                  if (res.ok) {
                    setVisitDate("");
                    setVisitTime("");
                    load();
                  }
                }}
              >
                <input required type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="field" />
                <input type="time" value={visitTime} onChange={(e) => setVisitTime(e.target.value)} className="field" />
                <button className="btn-ink">Proposer</button>
              </form>
            ) : (
              <p className="text-sm text-neutral-500">Invitez d&apos;abord un locataire.</p>
            )}
          </section>

          <section className="sheet p-6 space-y-4">
            <h2 className="text-xl font-medium text-neutral-900">2. Enquête</h2>
            <p className="text-sm text-neutral-600">
              Choisissez les vérifications, puis notez le résultat. Le rapport du bureau de crédit se saisit ici.
            </p>
            <form
              className="space-y-3"
              onSubmit={async (event) => {
                event.preventDefault();
                const res = await fetch(`/api/landlord/locations/${id}/verification-fee`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ amount: Number(verificationFee), payer: feePayer }),
                });
                const data = await res.json();
                setNotice(res.ok ? "Frais de vérification enregistrés." : data.error);
                if (res.ok) load();
              }}
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  required
                  type="number"
                  min="1"
                  max="500"
                  step="1"
                  value={verificationFee}
                  onChange={(event) => setVerificationFee(event.target.value)}
                  placeholder="Frais de vérification ($)"
                  className="field"
                />
                <button className="btn-line">Enregistrer</button>
              </div>
              <div className="flex flex-wrap gap-4 text-sm font-light">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="fee-payer"
                    checked={feePayer === "landlord"}
                    onChange={() => setFeePayer("landlord")}
                  />
                  Je paie
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="fee-payer"
                    checked={feePayer === "tenant"}
                    onChange={() => setFeePayer("tenant")}
                  />
                  Le candidat paie
                </label>
              </div>
            </form>
            <p className="text-sm text-neutral-500 font-light">
              {feePayer === "landlord"
                ? "Vous payez ce dépôt sur MyRent."
                : "Le candidat paie ce dépôt sur MyRent avant d’envoyer son dossier."}
            </p>
            {location?.verificationFee && location.verificationFee.payer === "landlord" && location.application && (
              <VerificationPayment
                payPath={`/api/landlord/locations/${id}/verification-payment`}
                amount={location.verificationFee.amount}
                paid={location.verificationFee.paid}
                payer="landlord"
                collect
                onPaid={load}
              />
            )}
            <div className="flex flex-wrap gap-3">
              {INQUIRY_OPTIONS.map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 text-sm font-light">
                  <input
                    type="checkbox"
                    checked={checks.includes(value)}
                    onChange={() =>
                      setChecks((current) =>
                        current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
                      )
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
            {app ? (
              <form onSubmit={saveCredit} className="grid sm:grid-cols-2 gap-3">
                <select
                  value={credit.status}
                  onChange={(e) => setCredit({ ...credit, status: e.target.value })}
                  className="field"
                >
                  <option value="IN_REVIEW">En cours</option>
                  <option value="CLEAR">Dossier clair</option>
                  <option value="CONCERN">Réserves</option>
                  <option value="FAILED">Refusé</option>
                </select>
                <input
                  placeholder="Bureau (Equifax, TransUnion…)"
                  value={credit.bureau}
                  onChange={(e) => setCredit({ ...credit, bureau: e.target.value })}
                  className="field"
                />
                <input
                  type="number"
                  placeholder="Cote (optionnel)"
                  value={credit.score}
                  onChange={(e) => setCredit({ ...credit, score: e.target.value })}
                  className="field"
                />
                <input
                  placeholder="Résumé"
                  value={credit.resultSummary}
                  onChange={(e) => setCredit({ ...credit, resultSummary: e.target.value })}
                  className="field"
                />
                <textarea
                  placeholder="Notes internes"
                  value={credit.notes}
                  onChange={(e) => setCredit({ ...credit, notes: e.target.value })}
                  className="field sm:col-span-2 h-auto min-h-[80px] py-2"
                />
                <p className="text-sm text-neutral-600 sm:col-span-2">Chaque enquête de crédit coûte 15 $.</p>
                <button className="btn-ink">Enregistrer l’enquête</button>
              </form>
            ) : (
              <p className="text-sm text-neutral-500">Invitez d’abord.</p>
            )}
          </section>

          <section id="bail" className="sheet p-6 space-y-3">
            <h2 className="text-xl font-medium text-neutral-900">3. Bail</h2>
            <p className="text-sm text-neutral-600 font-light">
              Déposez le PDF du TAL. Le forfait mensuel suit ensuite le nombre de baux actifs (3 $ à 2,50 $).
            </p>
            {app ? (
              <OfficialLeaseNotice
                pdfUrl={app.lease?.pdfUrl}
                uploading={leaseUploading}
                onFile={async (file) => {
                  setLeaseUploading(true);
                  const body = new FormData();
                  body.append("file", file);
                  const res = await fetch(`/api/landlord/locations/${id}/official-lease`, {
                    method: "POST",
                    body,
                  });
                  const data = await res.json();
                  setLeaseUploading(false);
                  setNotice(res.ok ? "Bail officiel enregistré." : data.error);
                  if (res.ok) load();
                }}
              />
            ) : (
              <p className="text-sm text-neutral-500">Le bail vient après le dossier.</p>
            )}
          </section>

          {app?.lease?.pdfUrl && (
            <section className="sheet p-6 space-y-4">
              <h2 className="text-xl font-medium text-neutral-900">Suivi</h2>
              <form
                className="space-y-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const res = await fetch(`/api/locations/${id}/followup`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ kind: "rent", interac: rentInterac, note: rentNote }),
                  });
                  const data = await res.json();
                  setNotice(res.ok ? "Consigne de loyer enregistrée." : data.error);
                  if (res.ok) load();
                }}
              >
                <p className="text-sm font-medium text-neutral-900">Loyer</p>
                <p className="text-sm text-neutral-600 font-light">
                  Le locataire vous paie {app?.lease?.monthlyRent} $ en entier — Interac ci-dessous, ou prélèvement automatique inclus dans le forfait. MyRent ne prend pas de commission.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input value={rentInterac} onChange={(e) => setRentInterac(e.target.value)} placeholder="Courriel Interac" className="field" />
                  <input value={rentNote} onChange={(e) => setRentNote(e.target.value)} placeholder="Consigne" className="field" />
                  <button className="btn-line">Enregistrer</button>
                </div>
                <p className="text-sm text-neutral-600 font-light">
                  {location.rentPay?.interac ? `Affiché au locataire : ${location.rentPay.interac}` : "Aucune consigne affichée."}
                  {location.rentPay?.note ? ` · ${location.rentPay.note}` : ""}
                </p>
              </form>
              <form
                className="space-y-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const month = currentMonthRent(app?.lease?.payments || []);
                  const res = await fetch(`/api/landlord/locations/${id}/payments`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(
                      month
                        ? { amount: app?.lease?.monthlyRent, type: "rent", markPaid: true, paymentId: month.id }
                        : { amount: app?.lease?.monthlyRent, type: "rent", markPaid: true }
                    ),
                  });
                  const data = await res.json();
                  setNotice(res.ok ? "Loyer reçu, montant entier." : data.error);
                  if (res.ok) load();
                }}
              >
                {location.rentDebit && (
                  <p className="text-sm text-neutral-600 font-light">
                    Prélèvement autorisé : {location.rentDebit.amount || app?.lease?.monthlyRent} $ arrivent au complet.
                    {location.rentDebit.nextDate ? ` Prochain passage : ${location.rentDebit.nextDate}.` : ""}
                  </p>
                )}
                <p className="text-sm text-neutral-900">{landlordRentLabel(currentMonthRent(app?.lease?.payments || []))}</p>
                {currentMonthRent(app?.lease?.payments || [])?.status !== "paid" && (
                  <button className="btn-ink">Loyer reçu</button>
                )}
              </form>
              <form
                className="space-y-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const res = await fetch(`/api/locations/${id}/followup`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      kind: "wifi",
                      included: wifiIncluded,
                      amount: wifiAmount ? Number(wifiAmount) : null,
                      note: wifiNote,
                    }),
                  });
                  const data = await res.json();
                  setNotice(res.ok ? "Wifi enregistré." : data.error);
                  if (res.ok) load();
                }}
              >
                <p className="text-sm font-medium text-neutral-900">Wifi</p>
                <label className="flex items-center gap-2 text-sm font-light">
                  <input type="checkbox" checked={wifiIncluded} onChange={(e) => setWifiIncluded(e.target.checked)} />
                  Inclus
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input type="number" min="0" value={wifiAmount} onChange={(e) => setWifiAmount(e.target.value)} placeholder="Montant mensuel" className="field" />
                  <input value={wifiNote} onChange={(e) => setWifiNote(e.target.value)} placeholder="Détail" className="field" />
                  <button className="btn-line">Enregistrer</button>
                </div>
              </form>
              <form
                className="space-y-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const res = await fetch(`/api/locations/${id}/followup`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ kind: "notice", text: importantMessage }),
                  });
                  const data = await res.json();
                  setNotice(res.ok ? "Message publié." : data.error);
                  if (res.ok) {
                    setImportantMessage("");
                    load();
                  }
                }}
              >
                <p className="text-sm font-medium text-neutral-900">Message important</p>
                <div className="flex gap-2">
                  <input required value={importantMessage} onChange={(e) => setImportantMessage(e.target.value)} placeholder="Visible par le locataire" className="field flex-1" />
                  <button className="btn-line">Publier</button>
                </div>
              </form>
              <div>
                <p className="text-sm font-medium text-neutral-900">Assurance</p>
                <p className="text-sm text-neutral-600 font-light">
                  {location.insurance
                    ? `${location.insurance.provider || ""}${location.insurance.policy ? ` · ${location.insurance.policy}` : ""}`
                    : "Le locataire n’a pas encore indiqué son assurance."}
                </p>
              </div>
            </section>
          )}

          <section className="sheet p-6 space-y-4">
            <h2 className="text-xl font-medium text-neutral-900">4. Paiements</h2>
            {app?.lease ? (
              <>
                <ul className="text-sm space-y-2">
                  {(app.lease.payments || []).map((p) => (
                    <li key={p.id} className="flex justify-between border-b border-neutral-200 pb-2">
                      <span>
                        {p.type} · {p.amount}$
                      </span>
                      <span className={p.status === "paid" ? "text-emerald-700" : "text-neutral-600"}>
                        {p.status === "paid" ? "Reçu" : p.status === "sent" ? "Envoyé" : "En attente"}
                      </span>
                    </li>
                  ))}
                  {app.lease.payments.length === 0 && <li className="text-neutral-500">Aucun paiement pour l’instant.</li>}
                </ul>
                <form onSubmit={recordPayment} className="flex gap-2">
                  <input
                    required
                    type="number"
                    min="1"
                    placeholder="Montant"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="field flex-1"
                  />
                  <button className="btn-ink">Marquer payé</button>
                </form>
              </>
            ) : (
              <p className="text-sm text-neutral-500">Les paiements viennent après le bail.</p>
            )}
          </section>

          <section className="sheet p-6 space-y-4">
            <h2 className="text-xl font-medium text-neutral-900">Messages privés</h2>
            <div className="space-y-2 max-h-56 overflow-auto">
              {(app?.messages || []).length === 0 && <p className="text-sm text-neutral-500">Aucun message.</p>}
              {(app?.messages || []).map((m) => (
                <p key={m.id} className="text-sm border-l-2 border-neutral-200 pl-3">
                  <span className="text-neutral-500">{m.sender.name || m.sender.role} — </span>
                  {m.content}
                </p>
              ))}
            </div>
            <form onSubmit={sendMessage} className="flex gap-2">
              <input
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Écrire au locataire"
                className="field flex-1"
              />
              <button className="btn-line">Envoyer</button>
            </form>
          </section>

          <section className="sheet p-6 space-y-4">
            <h2 className="text-xl font-medium text-neutral-900">Avis de renouvellement</h2>
            <p className="text-sm text-neutral-600 font-light">
              Le locataire le voit dans sa location, avec la date d&apos;envoi.
            </p>
            {(location.renewals || []).map((item) => (
              <p key={item.id} className="text-sm text-neutral-700">
                {item.newRent}$ à partir du {item.effectiveDate}
                {item.message ? ` — ${item.message}` : ""}
              </p>
            ))}
            <form
              className="grid sm:grid-cols-2 gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch(`/api/landlord/locations/${id}/renewal`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(renewal),
                });
                const data = await res.json();
                setNotice(res.ok ? "Avis envoyé au locataire." : data.error);
                if (res.ok) {
                  setRenewal({ newRent: "", effectiveDate: "", message: "" });
                  load();
                }
              }}
            >
              <input
                required
                type="number"
                min="1"
                placeholder="Nouveau loyer"
                value={renewal.newRent}
                onChange={(e) => setRenewal({ ...renewal, newRent: e.target.value })}
                className="field"
              />
              <input
                required
                type="date"
                value={renewal.effectiveDate}
                onChange={(e) => setRenewal({ ...renewal, effectiveDate: e.target.value })}
                className="field"
              />
              <input
                placeholder="Message"
                value={renewal.message}
                onChange={(e) => setRenewal({ ...renewal, message: e.target.value })}
                className="field sm:col-span-2"
              />
              <button className="btn-ink">Envoyer l&apos;avis</button>
            </form>
          </section>

          <section id="entretien" className="sheet p-6 space-y-4">
            <h2 className="text-xl font-medium text-neutral-900">Demandes d’entretien</h2>
            <ServiceRequests
              listingId={id}
              items={location.services || []}
              canToggleStatus
              onChanged={load}
            />
          </section>
        </div>
      </main>
  );
}
