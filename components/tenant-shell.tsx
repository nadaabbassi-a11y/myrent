"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { TenantSidebar } from "@/components/tenant-sidebar";

export function TenantShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen bg-[#F7F8F7] lg:pl-[250px]">
      <TenantSidebar />
      <div className="lg:hidden border-b border-[#E3E8EB] bg-white">
        <div className="flex h-14 items-center px-4">
          <span className="flex h-7 w-7 items-center justify-center bg-[#087A55] text-sm font-semibold text-white">M</span>
          <span className="ml-2 font-medium text-[#17212B]">MyRent</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 text-sm" aria-label="Navigation locataire">
          {[
            ["/tenant", "Accueil"],
            ["/tenant/applications", "Documents"],
            ["/tenant/payments", "Paiements"],
            ["/tenant/messages", "Messages"],
            ["/tenant/profile", "Profil"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className={pathname === href ? "shrink-0 bg-[#087A55] px-3 py-1.5 text-white" : "shrink-0 px-3 py-1.5 text-[#17212B]"}>
              {label}
            </Link>
          ))}
          <button type="button" onClick={() => signOut()} className="shrink-0 px-3 py-1.5 text-[#17212B]">Se déconnecter</button>
        </nav>
      </div>
      <div className="app-frame">{children}</div>
    </div>
  );
}
