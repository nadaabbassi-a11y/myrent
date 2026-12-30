"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useLanguageContext } from "@/contexts/LanguageContext";
import { format } from "date-fns";

interface Application {
  id: string;
  status: string;
  createdAt: string;
  listing: {
    id: string;
    title: string;
    price: number;
    city: string;
    area: string | null;
  };
  lease: {
    id: string;
  } | null;
}

export default function ApplicationsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { t } = useLanguageContext();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [applications, setApplications] = useState<Application[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth/signin");
    } else if (user && user.role !== "TENANT") {
      router.push("/landlord");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || user.role !== "TENANT") return;

    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await fetch("/api/tenant/applications", { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || t("applications.noApplications"));
        }
        setApplications(data.applications || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("applications.noApplications"));
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [user, t]);

  const statusLabel = (status: string) => {
    const key = `applications.status.${status}`;
    const label = t(key);
    return label === key ? status : label;
  };

  if (authLoading || isLoading) {
    return (
      <>
        <main className="min-h-screen bg-neutral-50 py-16 text-center text-neutral-500">
          {t("common.loading")}
        </main>
      </>
    );
  }

  if (!user || user.role !== "TENANT") return null;

  return (
    <>
      <main className="min-h-screen bg-neutral-50">
        <div className="container mx-auto px-6 py-12 max-w-3xl space-y-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-light text-neutral-900 tracking-tight">
              {t("applications.title")}
            </h1>
            <p className="text-lg text-neutral-600 mt-2 font-light">Le dossier. Ensuite le bail.</p>
          </div>

          {error && (
            <div className="sheet p-6 text-sm text-red-700">{error}</div>
          )}

          {!error && applications.length === 0 && (
            <div className="sheet p-8 space-y-4">
              <h2 className="text-xl font-medium text-neutral-900">{t("applications.noApplications")}</h2>
              <p className="text-neutral-600 font-light">{t("applications.noApplicationsDesc")}</p>
              <Link href="/tenant" className="btn-ink">
                Ma location
              </Link>
            </div>
          )}

          {applications.map((application) => (
            <article key={application.id} className="sheet p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-medium text-neutral-900">{application.listing.title}</h2>
                  <p className="text-sm text-neutral-500 mt-1">
                    {application.listing.city}
                    {application.listing.area ? `, ${application.listing.area}` : ""} ·{" "}
                    {application.listing.price.toLocaleString("fr-CA")} $ / mois
                  </p>
                </div>
                <span className="text-xs uppercase tracking-wide text-neutral-500">
                  {statusLabel(application.status)}
                </span>
              </div>
              {application.createdAt && (
                <p className="text-sm text-neutral-500 font-light">
                  {t("applications.appliedOn")}{" "}
                  {format(new Date(application.createdAt), "d MMM yyyy")}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Link href="/tenant" className="btn-ink">
                  Ma location
                </Link>
                {application.status === "ACCEPTED" && application.lease && (
                  <Link href="/tenant#bail" className="btn-line">
                    Ouvrir le bail
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
