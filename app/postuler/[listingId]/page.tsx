"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { useAuth } from "@/hooks/useAuth";

type ListingCard = {
  id: string;
  title: string;
  address: string | null;
  city: string;
  price: number;
  bedrooms: number;
};

export default function ApplyFromListingPage() {
  const params = useParams();
  const listingId = params.listingId as string;
  const { user, isLoading } = useAuth();
  const [listing, setListing] = useState<ListingCard | null>(null);
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/listings/${listingId}/apply`)
      .then(async (res) => {
        if (!res.ok) {
          setMissing(true);
          return;
        }
        const data = await res.json();
        setListing(data.listing);
      })
      .catch(() => setMissing(true));
  }, [listingId]);

  const start = async () => {
    setSaving(true);
    setNotice(null);
    const res = await fetch(`/api/listings/${listingId}/apply`, { method: "POST" });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setNotice(data.error || "Impossible de commencer");
      return;
    }
    window.location.href = `/apply/${data.applicationId}/step-1`;
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-6 py-12 max-w-3xl space-y-6">
          <p className="text-sm text-neutral-500 font-light">Candidature</p>
          <h1 className="text-4xl font-light tracking-tight text-neutral-900">
            {listing?.title || "Logement"}
          </h1>
          {listing && (
            <p className="text-lg text-neutral-600 font-light">
              {listing.address}, {listing.city} · {listing.price}$ / mois
            </p>
          )}
          {missing && <p className="sheet p-6 text-neutral-600 font-light">Ce logement n&apos;est pas disponible.</p>}
          {listing && !isLoading && user?.role === "TENANT" && (
            <section className="sheet p-6 space-y-3">
              <p className="text-sm text-neutral-600 font-light">
                Vous remplissez le dossier une fois. S&apos;il existe déjà, on le reprend.
              </p>
              <button type="button" className="btn-ink" onClick={start} disabled={saving}>
                {saving ? "Ouverture..." : "Remplir le dossier"}
              </button>
              {notice && <p className="text-sm text-red-700">{notice}</p>}
            </section>
          )}
          {listing && !isLoading && user?.role !== "TENANT" && (
            <section className="sheet p-6 space-y-3">
              <p className="text-sm text-neutral-600 font-light">
                Connectez-vous comme locataire pour envoyer votre dossier.
              </p>
              <Link href={`/auth/signin?next=/postuler/${listingId}`} className="btn-ink">
                Connexion
              </Link>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
