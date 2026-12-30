"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export default function QuickActionsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "LANDLORD")) {
      router.push("/auth/signin");
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return <main className="min-h-screen py-16 text-center text-neutral-500">Chargement...</main>;
  }

  return (
    <main className="min-h-screen bg-neutral-50 py-16">
      <div className="mx-auto max-w-xl px-6 space-y-4">
        <h1 className="text-2xl font-medium text-neutral-900">Actions rapides</h1>
        <p className="text-sm text-neutral-600 font-light">
          Le bail officiel se crée sur la fiche du logement, en déposant le PDF du Tribunal
          administratif du logement. L’invitation du locataire se fait aussi depuis cette fiche.
        </p>
        <Link href="/landlord" className="btn-ink inline-flex">
          Voir mes logements
        </Link>
      </div>
    </main>
  );
}
