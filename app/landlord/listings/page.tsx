"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Plus, ArrowLeft, RefreshCw, Megaphone, GitBranch } from "lucide-react";
import { motion } from "framer-motion";
import Image from "next/image";

interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  address: string | null;
  city: string | null;
  area: string | null;
  images: string[];
  createdAt: string;
  updatedAt: string;
}

// Fonction pour raccourcir l'adresse
const shortenAddress = (address: string | null, city: string | null = null, area: string | null = null): string => {
  if (!address) return "";
  
  // Si on a city et area, utiliser ceux-ci pour un format plus court
  if (city) {
    const streetPart = address.split(",")[0].trim();
    if (area) {
      return `${streetPart}, ${area}, ${city}`;
    }
    return `${streetPart}, ${city}`;
  }
  
  // Sinon, parser l'adresse complète
  const parts = address.split(",");
  if (parts.length > 1) {
    // Prendre le numéro et le nom de la rue (première partie)
    const firstPart = parts[0].trim();
    // Chercher la ville dans les parties suivantes
    const cityPart = parts.find(part => 
      part.includes("Montréal") || 
      part.includes("Québec") || 
      part.includes("Nouvelle-Écosse") ||
      part.includes("Halifax")
    );
    if (cityPart) {
      const cityName = cityPart.trim().split(",")[0].trim();
      return `${firstPart}, ${cityName}`;
    }
    return firstPart;
  }
  
  // Si l'adresse est très longue, la tronquer
  if (address.length > 60) {
    return address.substring(0, 60) + "...";
  }
  
  return address;
};

export default function LandlordListingsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegeocoding, setIsRegeocoding] = useState(false);
  const [regeocodeResult, setRegeocodeResult] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "LANDLORD")) {
      router.push("/auth/signin");
    } else if (user && user.role === "LANDLORD") {
      fetchListings();
    }
  }, [user, authLoading, router]);

  const fetchListings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/landlord/listings", {
        cache: 'no-store',
      });
      
      if (!response.ok) {
        throw new Error("Erreur lors du chargement des annonces");
      }

      const data = await response.json();
      setListings(data.listings || []);
    } catch (err) {
      setError("Erreur lors du chargement des annonces");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegeocode = async () => {
    if (!confirm("Voulez-vous regéocoder toutes vos annonces ? Cela peut prendre quelques instants.")) {
      return;
    }

    setIsRegeocoding(true);
    setRegeocodeResult(null);
    setError(null);

    try {
      const response = await fetch("/api/listings/regeocode", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du regéocodage");
      }

      setRegeocodeResult(
        `Regéocodage terminé: ${data.success} succès, ${data.errors} erreurs sur ${data.total} annonces.`
      );

      // Rafraîchir la liste des listings
      fetchListings();
    } catch (err: any) {
      setError(err.message || "Erreur lors du regéocodage");
    } finally {
      setIsRegeocoding(false);
    }
  };

  const handleDelete = async (listingId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette annonce ?")) {
      return;
    }

    try {
      const response = await fetch(`/api/listings/${listingId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "Erreur lors de la suppression");
        return;
      }

      // Rafraîchir la liste
      fetchListings();
    } catch (err) {
      alert("Erreur lors de la suppression");
      console.error(err);
    }
  };

  if (authLoading || isLoading) {
    return (
      <>
        <main className="min-h-screen bg-white py-12">
          <div className="container mx-auto px-4">
            <div className="text-center text-neutral-600 font-light">Chargement...</div>
          </div>
        </main>
      </>
    );
  }

  if (!user || user.role !== "LANDLORD") {
    return null;
  }

  return (
    <>
      <main className="min-h-screen bg-white">
        <div className="max-w-7xl mx-auto px-6 py-12">
          {/* Header - Apple Style */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12"
          >
            <Link
              href="/landlord"
              className="inline-flex items-center gap-2 text-neutral-600 hover:text-neutral-900 mb-6 transition-colors text-sm font-light"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour au tableau de bord
            </Link>
            
            <div className="flex items-start justify-between mb-8">
              <div>
                <h1 className="text-5xl font-light text-neutral-900 mb-2">
                  Mes annonces
                </h1>
                <p className="text-xl text-neutral-600 font-light">
                  {listings.length} {listings.length === 1 ? "annonce" : "annonces"}
                </p>
              </div>
              
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  onClick={handleRegeocode}
                  disabled={isRegeocoding}
                  className="h-12 px-6 text-neutral-600 hover:text-neutral-900 font-light"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isRegeocoding ? 'animate-spin' : ''}`} />
                  {isRegeocoding ? 'Regéocodage...' : 'Mettre à jour les localisations'}
                </Button>
                <Link href="/landlord/pipeline">
                  <Button variant="outline" className="h-12 px-6 border-neutral-300 font-light">
                    <GitBranch className="h-4 w-4 mr-2" />
                    Pipeline
                  </Button>
                </Link>
                <Link href="/landlord/publish">
                  <Button variant="outline" className="h-12 px-6 border-neutral-300 font-light">
                    <Megaphone className="h-4 w-4 mr-2" />
                    Publier partout
                  </Button>
                </Link>
                <Link href="/landlord/listings/new">
                  <Button className="h-12 px-8 bg-neutral-900 hover:bg-neutral-800 text-white font-light">
                    <Plus className="h-4 w-4 mr-2" />
                    Créer une annonce
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Messages */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700"
            >
              {error}
            </motion.div>
          )}

          {regeocodeResult && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700"
            >
              {regeocodeResult}
            </motion.div>
          )}

          {/* Listings Grid - Apple Style */}
          {listings.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <p className="text-2xl font-light text-neutral-600 mb-6">
                Vous n'avez pas encore créé d'annonce.
              </p>
              <Link href="/landlord/listings/new">
                <Button className="h-12 px-8 bg-neutral-900 hover:bg-neutral-800 text-white font-light">
                  <Plus className="h-4 w-4 mr-2" />
                  Créer votre première annonce
                </Button>
              </Link>
            </motion.div>
          ) : (
            <div className="overflow-x-auto border border-[#E3E8EB] bg-white">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-[#E3E8EB] text-[#64717B]">
                  <tr>
                    <th className="px-4 py-2 font-medium">Logement</th>
                    <th className="px-4 py-2 font-medium">Adresse</th>
                    <th className="px-4 py-2 font-medium text-right">Loyer</th>
                    <th className="px-4 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((listing) => (
                    <tr key={listing.id} className="border-b border-[#E3E8EB] last:border-0">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {listing.images?.[0] ? (
                            <Image src={listing.images[0]} alt="" width={56} height={40} className="h-10 w-14 object-cover" />
                          ) : (
                            <span className="flex h-10 w-14 items-center justify-center bg-[#F0F3F4] text-[10px] text-[#8A969E]">Photo</span>
                          )}
                          <span className="font-medium text-[#17212B]">{listing.title}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#64717B]">{listing.address ? shortenAddress(listing.address, listing.city, listing.area) : listing.city}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{listing.price.toLocaleString("fr-CA")} $</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[#087A55]">
                          <Link href={`/landlord/listings/${listing.id}/edit`}>Modifier</Link>
                          <Link href={`/landlord/publish/${listing.id}`}>Publier</Link>
                          <Link href={`/landlord/listings/${listing.id}/slots`}>Créneaux</Link>
                          <button type="button" className="text-[#D64545]" onClick={() => handleDelete(listing.id)}>Retirer</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
