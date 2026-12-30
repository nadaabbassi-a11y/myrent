"use client";

import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

function DebitForm({
  clientSecret,
  onDone,
}: {
  clientSecret: string;
  onDone: (message: string, paymentIntentId: string) => void;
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
    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: { return_url: window.location.href },
    });
    setPaying(false);
    if (result.error) {
      setError(result.error.message || "Prélèvement refusé");
      return;
    }
    const status = result.paymentIntent?.status;
    if (!result.paymentIntent) return;
    onDone(
      status === "succeeded" ? "Loyer prélevé." : "Prélèvement envoyé à la banque. Le dépôt suit sous quelques jours.",
      result.paymentIntent.id
    );
  };

  return (
    <form onSubmit={pay} className="space-y-3">
      <PaymentElement />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button className="btn-ink" disabled={paying || !stripe}>
        {paying ? "Envoi…" : "Autoriser le prélèvement"}
      </button>
    </form>
  );
}

export function RentDebitForm({
  clientSecret,
  onDone,
}: {
  clientSecret: string;
  onDone: (message: string, paymentIntentId: string) => void;
}) {
  if (!stripePromise) return null;
  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <DebitForm clientSecret={clientSecret} onDone={onDone} />
    </Elements>
  );
}
