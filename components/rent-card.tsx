"use client";

import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { CardElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

function CardForm({
  listingId,
  clientSecret,
  amount,
  onPaid,
}: {
  listingId: string;
  clientSecret: string;
  amount: number;
  onPaid: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const pay = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    setPaying(true);
    setError(null);
    try {
      const card = elements.getElement(CardElement);
      if (!card) throw new Error("Carte introuvable");
      const result = await stripe.confirmCardPayment(clientSecret, { payment_method: { card } });
      if (result.error || !result.paymentIntent) {
        throw new Error(result.error?.message || "Paiement refusé");
      }
      const confirmed = await fetch(`/api/locations/${listingId}/rent`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentIntentId: result.paymentIntent.id }),
      });
      const data = await confirmed.json();
      if (!confirmed.ok) throw new Error(data.error || "Paiement non confirmé");
      onPaid();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Paiement impossible");
    } finally {
      setPaying(false);
    }
  };

  return (
    <form onSubmit={pay} className="space-y-3">
      <div className="rounded-xl border border-neutral-200 bg-white p-4">
        <CardElement options={{ hidePostalCode: true }} />
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button type="submit" className="btn-ink" disabled={!stripe || paying}>
        {paying ? "Paiement..." : `Payer ${amount} $`}
      </button>
    </form>
  );
}

export function RentCard({
  listingId,
  clientSecret,
  amount,
  onPaid,
}: {
  listingId: string;
  clientSecret: string;
  amount: number;
  onPaid: () => void;
}) {
  if (!stripePromise) return null;
  return (
    <Elements stripe={stripePromise}>
      <CardForm listingId={listingId} clientSecret={clientSecret} amount={amount} onPaid={onPaid} />
    </Elements>
  );
}
