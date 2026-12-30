"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthLayout } from "@/components/marketing/auth-layout";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Envoi impossible");
        return;
      }
      setMessage(data.message);
    } catch {
      setError("Envoi impossible");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout backLabel="Retour à la connexion" backHref="/auth/signin">
      <h1 className="text-4xl font-light text-neutral-900 tracking-tight">Mot de passe oublié</h1>
      <p className="text-neutral-500 text-lg font-light mt-2 mb-10">
        Entrez votre courriel. Si un compte existe, vous recevrez un lien pour en choisir un nouveau.
      </p>
      {message && <p className="mb-6 text-sm font-light text-neutral-700">{message}</p>}
      {error && <p className="mb-6 text-sm font-light text-red-700">{error}</p>}
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="email" className="block text-sm font-light text-neutral-600 mb-2">
            Courriel
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-12 px-0 bg-transparent border-0 border-b border-neutral-300 text-neutral-900 focus:outline-none focus:border-neutral-900"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-ink w-full disabled:opacity-50">
          {loading ? "Envoi…" : "Envoyer le lien"}
        </button>
      </form>
      <p className="mt-8 text-sm font-light text-neutral-500">
        <Link href="/auth/signin" className="text-neutral-900 hover:underline">
          Retour à la connexion
        </Link>
      </p>
    </AuthLayout>
  );
}
