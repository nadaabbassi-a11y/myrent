"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { useAuth } from "@/hooks/useAuth";

type DossierView = {
  name: string;
  ready: boolean;
  sections: { title: string; rows: { label: string; value: string }[] }[];
  files: { name: string; url: string }[];
};

type ListingOption = { id: string; title: string; city: string };

export default function SharedDossierPage() {
  const params = useParams();
  const applicationId = params.applicationId as string;
  const { user } = useAuth();
  const [dossier, setDossier] = useState<DossierView | null>(null);
  const [missing, setMissing] = useState(false);
  const [listings, setListings] = useState<ListingOption[]>([]);
  const [listingId, setListingId] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/dossier/${applicationId}`)
      .then(async (res) => {
        if (!res.ok) {
          setMissing(true);
          return;
        }
        setDossier(await res.json());
      })
      .catch(() => setMissing(true));
  }, [applicationId]);

  useEffect(() => {
    if (user?.role !== "LANDLORD") return;
    fetch("/api/landlord/listings")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        const options = (data.listings || []).map((listing: ListingOption) => ({
          id: listing.id,
          title: listing.title,
          city: listing.city,
        }));
        setListings(options);
        if (options[0]) setListingId(options[0].id);
      })
      .catch(() => undefined);
  }, [user]);

  const receive = async () => {
    setSaving(true);
    setNotice(null);
    const res = await fetch(`/api/dossier/${applicationId}/receive`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setNotice(data.error || "Impossible d'ajouter ce dossier");
      return;
    }
    window.location.href = `/landlord/applications/${data.applicationId}`;
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-6 py-12 max-w-3xl space-y-6">
          <div>
            <p className="text-sm text-neutral-500 font-light">Dossier à partager</p>
            <h1 className="text-4xl md:text-5xl font-light text-neutral-900 tracking-tight mt-2">
              {dossier?.name || "Dossier locataire"}
            </h1>
            <p className="text-lg text-neutral-600 mt-2 font-light">
              Le même dossier, sans le recommencer pour chaque logement.
            </p>
          </div>

          {missing && (
            <div className="sheet p-8 text-neutral-600 font-light">Ce dossier n&apos;existe pas.</div>
          )}

          {dossier?.sections.map((section) => (
            <section key={section.title} className="sheet p-6 space-y-3">
              <h2 className="text-xl font-medium text-neutral-900">{section.title}</h2>
              {section.rows.map((row) => (
                <p key={`${section.title}-${row.label}`} className="text-sm font-light text-neutral-700">
                  <span className="text-neutral-500">{row.label} — </span>
                  {row.value}
                </p>
              ))}
            </section>
          ))}

          {dossier && dossier.files.length > 0 && (
            <section className="sheet p-6 space-y-3">
              <h2 className="text-xl font-medium text-neutral-900">Documents</h2>
              {dossier.files.map((file) => (
                <a
                  key={file.url}
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-sm font-light underline underline-offset-4"
                >
                  {file.name}
                </a>
              ))}
            </section>
          )}

          {dossier?.ready && user?.role === "LANDLORD" && (
            <section className="sheet p-6 space-y-3">
              <h2 className="text-xl font-medium text-neutral-900">Ajouter à un logement</h2>
              <p className="text-sm text-neutral-600 font-light">
                Le locataire n&apos;a pas à remplir un nouveau formulaire.
              </p>
              {listings.length === 0 ? (
                <p className="text-sm text-neutral-500 font-light">Ajoutez d&apos;abord un logement.</p>
              ) : (
                <>
                  <select
                    value={listingId}
                    onChange={(event) => setListingId(event.target.value)}
                    className="field w-full"
                  >
                    {listings.map((listing) => (
                      <option key={listing.id} value={listing.id}>
                        {listing.title} · {listing.city}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn-ink" onClick={receive} disabled={saving || !listingId}>
                    {saving ? "Ajout..." : "Recevoir ce dossier"}
                  </button>
                </>
              )}
              {notice && <p className="text-sm text-red-700">{notice}</p>}
            </section>
          )}

          {dossier?.ready && user?.role !== "LANDLORD" && (
            <section className="sheet p-6 space-y-3">
              <h2 className="text-xl font-medium text-neutral-900">Vous êtes propriétaire ?</h2>
              <p className="text-sm text-neutral-600 font-light">
                Connectez-vous pour ranger ce dossier sur un de vos logements.
              </p>
              <Link href="/auth/signin" className="btn-ink">
                Connexion propriétaire
              </Link>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
