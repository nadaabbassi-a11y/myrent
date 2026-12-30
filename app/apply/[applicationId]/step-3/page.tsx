"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function Step3RedirectPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = params.applicationId as string;

  useEffect(() => {
    router.replace(`/apply/${applicationId}/step-4`);
  }, [applicationId, router]);

  return (
    <p className="text-center text-neutral-500 font-light">Chargement...</p>
  );
}
