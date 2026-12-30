"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

const TENANT = [
  ["/tenant", "Accueil"],
  ["/tenant/applications", "Documents"],
  ["/tenant/payments", "Paiements"],
  ["/tenant/messages", "Entretien"],
  ["/tenant/profile", "Profil"],
] as const;

const LANDLORD = [
  ["/landlord", "Accueil"],
  ["/landlord/listings", "Logements"],
  ["/landlord/applications", "Candidats"],
  ["/landlord/messages", "Messages"],
] as const;

export function AppTabs() {
  const { user } = useAuth();
  const pathname = usePathname();
  if (!user) return null;
  const tabs = user.role === "LANDLORD" ? LANDLORD : user.role === "TENANT" ? TENANT : [];
  if (tabs.length === 0) return null;

  return (
    <>
      <div className="h-16 md:hidden" />
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#e6ebf1] bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className={`grid ${tabs.length === 5 ? "grid-cols-5" : "grid-cols-4"}`}>
          {tabs.map(([href, label]) => {
            const path = href.split("#")[0];
            const active = href.includes("#dossier")
              ? pathname.startsWith("/apply")
              : path === "/tenant" || path === "/landlord"
                ? pathname === path
                : pathname === path || pathname.startsWith(`${path}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={`flex h-14 items-center justify-center text-xs ${active ? "text-[#087A55] font-medium" : "text-[#8A969E]"}`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
