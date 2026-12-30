"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthLayout } from "@/components/marketing/auth-layout";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Réinitialisation impossible");
        return;
      }
      router.push("/auth/signin?registered=true");
    } catch {
      setError("Réinitialisation impossible");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout backLabel="Retour à la connexion" backHref="/auth/signin">
        <h1 className="text-4xl font-light text-neutral-900 tracking-tight">Lien invalide</h1>
        <p className="mt-4 text-neutral-500 font-light">
          Demandez un nouveau lien depuis la page{" "}
          <Link href="/auth/forgot-password" className="text-neutral-900 underline">
            mot de passe oublié
          </Link>
          .
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout backLabel="Retour à la connexion" backHref="/auth/signin">
      <h1 className="text-4xl font-light text-neutral-900 tracking-tight">Nouveau mot de passe</h1>
      <p className="text-neutral-500 text-lg font-light mt-2 mb-10">Choisissez un mot de passe d’au moins 6 caractères.</p>
      {error && <p className="mb-6 text-sm font-light text-red-700">{error}</p>}
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="password" className="block text-sm font-light text-neutral-600 mb-2">
            Nouveau mot de passe
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-12 px-0 bg-transparent border-0 border-b border-neutral-300 focus:outline-none focus:border-neutral-900"
          />
        </div>
        <div>
          <label htmlFor="confirm" className="block text-sm font-light text-neutral-600 mb-2">
            Confirmer
          </label>
          <input
            id="confirm"
            type="password"
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full h-12 px-0 bg-transparent border-0 border-b border-neutral-300 focus:outline-none focus:border-neutral-900"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-ink w-full disabled:opacity-50">
          {loading ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-neutral-400">Chargement…</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
