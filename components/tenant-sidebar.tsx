"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { FileText, Home, MessageSquare, User, Wallet, Wrench } from "lucide-react";

const ITEMS = [
  { href: "/tenant", label: "Accueil", icon: Home, exact: true },
  { href: "/tenant/applications", label: "Documents", icon: FileText },
  { href: "/tenant/payments", label: "Paiements", icon: Wallet },
  { href: "/tenant#entretien", label: "Entretien", icon: Wrench },
  { href: "/tenant/messages", label: "Messages", icon: MessageSquare },
  { href: "/tenant/profile", label: "Profil", icon: User },
] as const;

export function TenantSidebar() {
  const pathname = usePathname();
  const { signOut } = useAuth();

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-[250px] flex-col bg-[#102B36] text-white">
      <Link href="/tenant" className="flex items-center gap-2 px-5 h-16">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#087A55]">
          <Home className="h-4 w-4" aria-hidden />
        </span>
        <span className="text-base font-semibold tracking-tight">MyRent</span>
      </Link>
      <nav className="flex-1 px-3 py-2 space-y-1" aria-label="Navigation locataire">
        {ITEMS.map((item) => {
          const active = item.href.includes("#")
            ? false
            : "exact" in item
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 h-11 text-sm ${active ? "bg-[#087A55] text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="px-3 pb-4">
        <button type="button" onClick={() => signOut()} className="flex h-11 w-full items-center px-3 text-sm text-white/80 hover:text-white">
          Se déconnecter
        </button>
      </div>
    </aside>
  );
}
