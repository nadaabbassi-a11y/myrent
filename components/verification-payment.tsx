"use client";

import { useState } from "react";

export function VerificationPayment({
  payPath,
  amount,
  paid,
  payer,
  collect,
  onPaid,
}: {
  payPath: string;
  amount: number;
  paid: boolean;
  payer: "landlord" | "tenant";
  collect: boolean;
  onPaid: () => void;
}) {
  const landlordPays = payer === "landlord";
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const pay = async () => {
    setPaying(true);
    setError(null);
    try {
      const prepared = await fetch(payPath, { method: "POST" });
      const data = await prepared.json();
      if (!prepared.ok) throw new Error(data.error || "Impossible de préparer le paiement");
      if (data.paid) {
        onPaid();
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      throw new Error("Page de paiement introuvable");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Paiement impossible");
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="p-6 border border-neutral-200 rounded-2xl bg-neutral-50/50 space-y-3">
      <p className="text-base font-light text-neutral-900">Dépôt pour frais de vérification</p>
      <p className="text-sm text-neutral-500 font-light">
        {landlordPays
          ? "Le propriétaire a choisi de payer ce dépôt."
          : "Le propriétaire a choisi que le candidat paie ce dépôt sur MyRent. Il n’est pas remboursé si le candidat refuse de signer le bail après l’acceptation de sa demande."}
      </p>
      {amount <= 0 ? (
        <p className="text-sm text-neutral-600 font-light">Aucun montant demandé pour ce logement.</p>
      ) : paid ? (
        <p className="text-sm text-neutral-900">Payé · {amount} $</p>
      ) : !collect ? (
        <p className="text-sm text-neutral-600 font-light">Rien à payer de votre côté.</p>
      ) : (
        <div className="space-y-2">
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button type="button" className="btn-ink" disabled={paying} onClick={pay}>
            {paying ? "Ouverture..." : `Payer ${amount} $`}
          </button>
        </div>
      )}
    </div>
  );
}
