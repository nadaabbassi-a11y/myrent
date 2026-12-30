"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LeaseSetupRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/tenant#bail");
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center text-neutral-500 font-light">
      Le bail officiel est le PDF du TAL déposé par le propriétaire…
    </main>
  );
}
